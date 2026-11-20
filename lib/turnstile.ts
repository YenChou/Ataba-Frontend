/**
 * Server-side verification of Cloudflare Turnstile tokens.
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 *
 * Env: TURNSTILE_SECRET_KEY. When unset, verification is skipped (local dev);
 * production must set it, otherwise the form is unprotected.
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export type TurnstileResult =
  | { ok: true; skipped?: boolean }
  | { ok: false; reason: string }

export async function verifyTurnstile(
  token: unknown,
  opts: { remoteIp?: string; expectedAction?: string } = {},
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) {
    console.warn('[turnstile] TURNSTILE_SECRET_KEY not set; skipping bot verification')
    return { ok: true, skipped: true }
  }
  if (typeof token !== 'string' || !token || token.length > 2048) {
    return { ok: false, reason: 'missing-token' }
  }

  const body = new URLSearchParams({ secret, response: token })
  if (opts.remoteIp) body.set('remoteip', opts.remoteIp)

  let data: { success: boolean; action?: string; 'error-codes'?: string[] }
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(8_000) })
    data = await res.json()
  } catch (err) {
    console.error('[turnstile] verification request failed', err)
    return { ok: false, reason: 'verify-unavailable' }
  }

  if (!data.success) return { ok: false, reason: (data['error-codes'] ?? []).join(',') || 'failed' }
  if (opts.expectedAction && data.action && data.action !== opts.expectedAction) {
    return { ok: false, reason: `unexpected-action:${data.action}` }
  }
  return { ok: true }
}
