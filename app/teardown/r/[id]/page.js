import { notFound } from 'next/navigation'
import Shell from '../../../../components/c2/Shell'
import Blocks from '../../../../components/teardown/Blocks'
import BookingLink from '../../../../components/BookingLink'
import s from '../../../../components/teardown/td.module.css'
import { BOOK_CALL_URL } from '../../../../components/site'
import { COPY } from '../../../../components/teardown/copy'
import { load } from '../../../../lib/teardown/limits'
import { bookHref } from '../../../../lib/bookHref'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Positioning teardown | Boundset', robots: { index: false, follow: false } }
// NOTE: results live in instance memory (no Redis per Bond), so a link can 404 on another instance or after a cold start.
export default async function Page({ params }) {
  const rec = load((await params).id)
  if (!rec) notFound()
  const notes = `${BOOK_CALL_URL}?notes=${encodeURIComponent(`Teardown: ${rec.host}`)}`
  const medium = `/teardown/r/${rec.id}`
  const walk = bookHref(notes, { src: 'teardown-result', medium })
  const again = bookHref(notes, { src: 'teardown-tool', medium })
  return (
    <Shell><div className={s.page}>
      <p className={s.title}>{rec.page.title}</p>{rec.page.h1 && <h1 className={s.pH1}>{rec.page.h1}</h1>}
      <Blocks r={rec.result} pageLines={rec.page.text.split('\n').map((l) => l.replace(/^H[1-3]: /, ''))} />
      <p className={s.invite}>
        <BookingLink href={walk} src="teardown-result" event="Book call">{COPY.bookWalk}</BookingLink>
      </p>
      <div className={s.after}><span /><BookingLink href={again} src="teardown-tool" event="Book call" className={s.btn}>{COPY.book}</BookingLink></div>
    </div></Shell>
  )
}
