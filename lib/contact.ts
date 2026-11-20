export type ContactInput = {
  name: string
  company: string
  email: string
  phone: string
  subject: string
  message: string
}

const LIMITS: Record<keyof ContactInput, { max: number; required: boolean }> = {
  name: { max: 100, required: true },
  company: { max: 200, required: true },
  email: { max: 254, required: true },
  phone: { max: 40, required: false },
  subject: { max: 200, required: true },
  message: { max: 5000, required: true },
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ValidationResult =
  | { ok: true; data: ContactInput }
  | { ok: false; errors: Partial<Record<keyof ContactInput, string>> }

/** Validates untrusted request input. Only the known fields are kept. */
export function validateContact(raw: unknown): ValidationResult {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const data = {} as ContactInput
  const errors: Partial<Record<keyof ContactInput, string>> = {}

  for (const key of Object.keys(LIMITS) as (keyof ContactInput)[]) {
    const value = typeof src[key] === 'string' ? (src[key] as string).trim() : ''
    const { max, required } = LIMITS[key]
    if (required && !value) errors[key] = 'This field is required'
    else if (value.length > max) errors[key] = `Must be ${max} characters or fewer`
    data[key] = value
  }

  if (data.email && !errors.email && !EMAIL_RE.test(data.email)) {
    errors.email = 'Please enter a valid email address'
  }
  // Single-line fields must not carry line breaks (they end up in email headers/subjects).
  for (const key of ['name', 'company', 'email', 'phone', 'subject'] as const) {
    if (/[\r\n]/.test(data[key])) errors[key] = 'Invalid characters'
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data }
}
