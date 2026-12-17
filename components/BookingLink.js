'use client'
import { usePathname } from 'next/navigation'
import TrackedLink from './TrackedLink'
import { bookHref } from '../lib/bookHref'

// Same events as the previous plain links. The href picks up the page slug at render.
export default function BookingLink({ base, src, event, children, ...rest }) {
  const href = bookHref(base, { src, medium: usePathname() || '/' })
  return (
    <TrackedLink href={href} event={event} props={src ? { src } : undefined} {...rest}>
      {children}
    </TrackedLink>
  )
}
