import { NextResponse } from 'next/server'
import { FieldValue } from '@google-cloud/firestore'
import { validateContact } from '@/lib/contact'
import { getDb, CONTACT_COLLECTION } from '@/lib/firestore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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

  try {
    // Success is only reported after the submission is durably stored.
    const ref = await getDb().collection(CONTACT_COLLECTION).add({
      ...result.data,
      createdAt: FieldValue.serverTimestamp(),
      ip: request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
      userAgent: request.headers.get('user-agent')?.slice(0, 500),
    })
    return NextResponse.json({ ok: true, id: ref.id })
  } catch (err) {
    console.error('[contact] failed to store submission', err)
    return NextResponse.json({ error: 'Could not save your message' }, { status: 500 })
  }
}
