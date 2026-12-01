import { Link, useLocation } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import { S } from '@/lib/strings'

/** Rute tidak dikenal (HashRouter: alamat di balik tanda #). */
export function TidakDitemukan() {
  const { pathname } = useLocation()
  const T = S.nf
  return (
    <section className="mx-auto mt-16 grid max-w-xl justify-items-start gap-4" aria-labelledby="nf-judul">
      <p className="num text-sm text-muted">404</p>
      <h1 id="nf-judul" className="flex items-center gap-3 font-display text-4xl font-semibold tracking-tight"><FileQuestion className="size-8 text-accent" aria-hidden />{T.judul}</h1>
      <p className="text-muted">{T.isi} <code className="num break-all rounded bg-line/40 px-1.5 py-0.5 text-sm text-fg">{pathname}</code></p>
      <Link to="/" className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:opacity-90">{T.pulang}</Link>
    </section>
  )
}
