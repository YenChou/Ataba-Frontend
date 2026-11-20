import type { ContactInput } from '@/lib/contact'
import type { MailMessage } from '@/lib/mailer'

const BRAND_COLOR = '#a42c30'
const COMPANY_NAME = 'ATABA Company Limited'
const CONTACT_EMAIL = 'yichen_lin@atabahk.com'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function layout(content: string): string {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#222">
<div style="max-width:600px;margin:0 auto;background:#fff;border-top:4px solid ${BRAND_COLOR};padding:24px">${content}</div>
</body></html>`
}

/** Internal notification with the full submission. Reply goes straight to the customer. */
export function buildNotificationEmail(
  data: ContactInput,
  meta: { id: string; to: string; submittedAt: Date },
): MailMessage {
  const rows: [string, string][] = [
    ['Name', data.name],
    ['Company', data.company],
    ['Email', data.email],
    ['Phone', data.phone || '-'],
    ['Subject', data.subject],
  ]
  const table = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#666;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
    )
    .join('')

  return {
    to: meta.to,
    subject: `[Website Inquiry] ${data.subject}`,
    replyTo: { address: data.email, name: data.name },
    html: layout(`
<h2 style="margin:0 0 16px;font-size:18px">New inquiry from atabahk.com</h2>
<table style="border-collapse:collapse;font-size:14px">${table}</table>
<h3 style="margin:20px 0 8px;font-size:15px">Message</h3>
<div style="white-space:pre-wrap;font-size:14px;line-height:1.5;background:#fafafa;border:1px solid #eee;padding:12px">${escapeHtml(data.message)}</div>
<p style="margin:20px 0 0;font-size:12px;color:#888">Submitted ${meta.submittedAt.toISOString()} · Record ID ${escapeHtml(meta.id)}<br>Reply to this email to respond to the customer directly.</p>`),
  }
}

/** Looks like it carries a link — don't echo it back in a mail to an arbitrary address. */
function looksLikeLink(value: string): boolean {
  return /(https?:|www\.|\.[a-z]{2,}\/|[a-z0-9-]+\.(com|net|org|io|ru|cn|xyz|top|info)\b)/i.test(value)
}

/**
 * Acknowledgement to the person who filled in the form. Deliberately does not
 * include the submitted message, and only echoes the name when it is plain text,
 * so the form can't be used to relay arbitrary content to third parties.
 */
export function buildConfirmationEmail(data: ContactInput): MailMessage {
  const name = data.name.slice(0, 60)
  const greeting = name && !looksLikeLink(name) ? `Dear ${escapeHtml(name)},` : 'Dear Customer,'

  return {
    to: data.email,
    subject: "We've received your inquiry – ATABA",
    replyTo: { address: CONTACT_EMAIL },
    html: layout(`
<p style="font-size:14px;line-height:1.6;margin:0 0 12px">${greeting}</p>
<p style="font-size:14px;line-height:1.6;margin:0 0 12px">Thank you for contacting ATABA. We have received your inquiry and our team will get back to you within 1–2 business days.</p>
<p style="font-size:14px;line-height:1.6;margin:0 0 12px">If you need immediate assistance, please email <a href="mailto:${CONTACT_EMAIL}" style="color:${BRAND_COLOR}">${CONTACT_EMAIL}</a>.</p>
<p style="font-size:14px;line-height:1.6;margin:20px 0 0">Best regards,<br>${COMPANY_NAME}</p>`),
  }
}
