import ContactPage from './ContactPage'

// Rendered per request so the Turnstile site key is read from the runtime
// environment (Cloud Run) instead of being baked in at build time.
export const dynamic = 'force-dynamic'

export default function Page() {
  return <ContactPage turnstileSiteKey={process.env.TURNSTILE_SITE_KEY} />
}
