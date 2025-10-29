import Link from 'next/link'

export default function CTASection() {
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Custom Solutions Available
        </h2>
        <p className="text-lg text-gray-600 mb-6">
          Looking for something tailored?<br/> We provide OEM/ODM services to develop customized calculator solutions that meet your specific needs.
        </p>
        <div className="space-x-4">
          <Link
            href="/about"
            className="inline-block bg-[#a42c30] text-white px-6 py-3 rounded-md hover:bg-[#8a2528] transition-colors font-medium"
          >
            ATABA capacity
          </Link>
          <Link
            href="/contact"
            className="inline-block bg-white text-[#a42c30] px-6 py-3 rounded-md border border-[#a42c30] hover:bg-gray-50 transition-colors font-medium"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  )
}
