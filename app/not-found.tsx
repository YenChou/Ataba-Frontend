import type { Metadata } from 'next'
import Link from 'next/link'
import RedirectHome from './components/RedirectHome'

export const metadata: Metadata = {
  title: 'Page Not Found - Ataba',
  robots: { index: false },
}

// Shown for any unknown URL. The response keeps its 404 status (so search
// engines drop dead links); the browser is then sent to the home page.
export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-24 text-center">
      <p className="text-6xl font-bold text-[#a42c30] mb-4">404</p>
      <h1 className="text-3xl font-bold text-gray-900 mb-4">Page Not Found</h1>
      <p className="text-gray-600 mb-2">The page you are looking for does not exist or has been moved.</p>
      <RedirectHome seconds={5} />
      <Link
        href="/"
        className="inline-block mt-8 bg-[#a42c30] text-white px-6 py-3 rounded-lg hover:bg-[#8a2528] transition-colors"
      >
        Back to Home
      </Link>
    </div>
  )
}
