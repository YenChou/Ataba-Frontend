'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function RedirectHome({ seconds }: { seconds: number }) {
  const router = useRouter()
  const [left, setLeft] = useState(seconds)

  useEffect(() => {
    if (left <= 0) {
      router.replace('/')
      return
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(timer)
  }, [left, router])

  return (
    <p className="text-gray-500 text-sm">
      Redirecting to the home page in {left} second{left === 1 ? '' : 's'}…
    </p>
  )
}
