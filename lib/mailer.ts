/**
 * Sends email through Microsoft 365 using the Microsoft Graph `sendMail` API
 * with app-only (client credentials) auth.
 *
 * Required env:
 *   M365_TENANT_ID, M365_CLIENT_ID, M365_CLIENT_SECRET  – Entra app registration (Mail.Send, application)
 *   MAIL_FROM                                          – mailbox the app may send as, e.g. noreply@atabahk.com
 */

const REQUEST_TIMEOUT_MS = 10_000

export type MailMessage = {
  to: string
  subject: string
  html: string
  replyTo?: { address: string; name?: string }
}

export class MailerNotConfiguredError extends Error {
  constructor(missing: string[]) {
    super(`Mailer not configured: missing ${missing.join(', ')}`)
    this.name = 'MailerNotConfiguredError'
  }
}

function getConfig() {
  const config = {
    tenantId: process.env.M365_TENANT_ID,
    clientId: process.env.M365_CLIENT_ID,
    clientSecret: process.env.M365_CLIENT_SECRET,
    from: process.env.MAIL_FROM,
  }
  const missing = Object.entries({
    M365_TENANT_ID: config.tenantId,
    M365_CLIENT_ID: config.clientId,
    M365_CLIENT_SECRET: config.clientSecret,
    MAIL_FROM: config.from,
  })
    .filter(([, v]) => !v)
    .map(([k]) => k)
  if (missing.length) throw new MailerNotConfiguredError(missing)
  return config as { tenantId: string; clientId: string; clientSecret: string; from: string }
}

let cachedToken: { value: string; expiresAt: number } | null = null

let pendingToken: Promise<string> | null = null

/** Returns a cached token; concurrent callers share one in-flight token request. */
function getAccessToken(cfg: ReturnType<typeof getConfig>): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return Promise.resolve(cachedToken.value)
  pendingToken ??= requestToken(cfg).finally(() => {
    pendingToken = null
  })
  return pendingToken
}

async function requestToken(cfg: ReturnType<typeof getConfig>): Promise<string> {
  const res = await fetch(
    `https://login.microsoftonline.com/${encodeURIComponent(cfg.tenantId)}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        scope: 'https://graph.microsoft.com/.default',
        grant_type: 'client_credentials',
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  )
  if (!res.ok) {
    throw new Error(`Token request failed (${res.status}): ${(await res.text()).slice(0, 300)}`)
  }
  const json = (await res.json()) as { access_token: string; expires_in: number }
  cachedToken = { value: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 }
  return json.access_token
}

export async function sendMail(message: MailMessage): Promise<void> {
  const cfg = getConfig()
  const token = await getAccessToken(cfg)

  const res = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.from)}/sendMail`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: message.subject,
          body: { contentType: 'HTML', content: message.html },
          toRecipients: [{ emailAddress: { address: message.to } }],
          ...(message.replyTo && {
            replyTo: [{ emailAddress: { address: message.replyTo.address, name: message.replyTo.name } }],
          }),
        },
        saveToSentItems: false,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  )
  // Graph returns 202 Accepted on success.
  if (!res.ok) {
    if (res.status === 401) cachedToken = null
    throw new Error(`sendMail failed (${res.status}): ${(await res.text()).slice(0, 300)}`)
  }
}
