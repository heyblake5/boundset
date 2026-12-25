'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import TrackedLink from './TrackedLink'
import { bookHref, captureAndGetInboundParams, mergeInboundParams } from '../lib/bookHref'

// First paint keeps the static bookHref. After mount, inbound UTMs from this visit are merged in.
export default function BookingLink({ href: given, base, src, medium, event, children, ...rest }) {
  const path = usePathname() || '/'
  const staticHref = given || bookHref(base, { src, medium: medium || path })
  const [href, setHref] = useState(staticHref)
  useEffect(() => {
    setHref(mergeInboundParams(staticHref, captureAndGetInboundParams()))
  }, [staticHref])
  if (event) {
    return (
      <TrackedLink href={href} event={event} props={src ? { src } : undefined} {...rest}>
        {children}
      </TrackedLink>
    )
  }
  return <a href={href} {...rest}>{children}</a>
}
