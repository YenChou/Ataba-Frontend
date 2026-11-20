import { NextResponse } from 'next/server'
import { FieldValue } from '@google-cloud/firestore'
import { validateContact } from '@/lib/contact'
import { getDb, CONTACT_COLLECTION } from '@/lib/firestore'
import { sendMail, MailerNotConfiguredError, type MailMessage } from '@/lib/mailer'
import { buildNotificationEmail, buildConfirmationEmail } from '@/lib/contact-emails'
import { verifyTurnstile } from '@/lib/turnstile'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type MailStatus = { status: 'sent' | 'failed' | 'skipped'; error?: string; at: FieldValue }

async function deliver(message: MailMessage, label: string): Promise<MailStatus> {
  try {
    await sendMail(message)
    return { status: 'sent', at: FieldValue.serverTimestamp() }
  } catch (err) {
    const skipped = err instanceof MailerNotConfiguredError
    const error = err instanceof Error ? err.message : String(err)
    if (skipped) console.warn(`[contact] ${label} email skipped: ${error}`)
    else console.error(`[contact] ${label} email failed`, err)
    return { status: skipped ? 'skipped' : 'failed', error: error.slice(0, 500), at: FieldValue.serverTimestamp() }
  }
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const result = validateContact(body)
  if (!result.ok) {
    return NextResponse.json({ error: 'Validation failed', fields: result.errors }, { status: 400 })
  }
  const data = result.data
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()

  // 0. Reject bots before storing anything or sending mail to the submitted address.
  const human = await verifyTurnstile((body as Record<string, unknown>).turnstileToken, {
    remoteIp: ip,
    expectedAction: 'contact',
  })
  if (!human.ok) {
    console.warn(`[contact] turnstile rejected: ${human.reason}`)
    return NextResponse.json({ error: 'Verification failed' }, { status: 403 })
  }

  // 1. Store first. Success is only reported after the submission is durably saved.
  let id: string
  try {
    const ref = await getDb().collection(CONTACT_COLLECTION).add({
      ...data,
      createdAt: FieldValue.serverTimestamp(),
      ip,
      userAgent: request.headers.get('user-agent')?.slice(0, 500),
      botCheck: human.skipped ? 'skipped' : 'passed',
    })
    id = ref.id
  } catch (err) {
    console.error('[contact] failed to store submission', err)
    return NextResponse.json({ error: 'Could not save your message' }, { status: 500 })
  }

  // 2. Send emails before responding: Cloud Run throttles CPU once the response is sent.
  //    A mail failure doesn't fail the request (the inquiry is already saved) but is recorded.
  const notifyTo = process.env.MAIL_NOTIFY_TO
  const [notification, confirmation] = await Promise.all([
    notifyTo
      ? deliver(buildNotificationEmail(data, { id, to: notifyTo, submittedAt: new Date() }), 'notification')
      : Promise.resolve<MailStatus>({ status: 'skipped', error: 'MAIL_NOTIFY_TO not set', at: FieldValue.serverTimestamp() }),
    deliver(buildConfirmationEmail(data), 'confirmation'),
  ])

  try {
    await getDb().collection(CONTACT_COLLECTION).doc(id).update({ notification, confirmation })
  } catch (err) {
    console.error('[contact] failed to record email status', { id, notification, confirmation }, err)
  }

  return NextResponse.json({ ok: true, id })
}
