import { useLocation } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui'
import { S } from '@/lib/strings'
import { Dropzone } from './Dropzone'
import { HeroBeranda } from './HeroBeranda'
import { PulihkanData } from './PulihkanData'

export function Beranda() {
  // Pesan dari rute yang menolak akses (mis. /pengaturan tanpa data).
  const state = useLocation().state as { pesan?: unknown } | null
  const pesan = typeof state?.pesan === 'string' ? state.pesan : null
  return (
    <>
      {pesan && (
        <div role="alert" className="mx-auto mt-6 flex max-w-2xl items-start gap-3 rounded-md border border-warn bg-warn/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
          <p>{pesan}</p>
        </div>
      )}
      <section className="pt-10 text-center">
        <p className="mx-auto inline-flex items-center justify-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          <span
            aria-hidden
            className="inline-block size-2 rounded-full"
            style={{ backgroundColor: 'var(--hero-dot)', boxShadow: '0 0 0 4px var(--hero-dot-ring)' }}
          />
          {S.hero.eyebrow}
        </p>
        <h1
          className="mx-auto mt-4 max-w-2xl font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-[4.25rem]"
          style={{ color: 'var(--hero-title)' }}
        >
          {S.hero.titleLines[0]}
          <br />
          {S.hero.titleLines[1]}
          <br />
          <span style={{ color: 'var(--hero-accent)' }}>{S.hero.titleLines[2]}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">{S.hero.lead}</p>
      </section>
      <HeroBeranda />
      <section className="mx-auto mt-10 max-w-2xl" aria-label="Unggah data kandidat"><PulihkanData /><Dropzone /></section>
      <section className="mt-16" aria-labelledby="langkah">
        <h2 id="langkah" className="font-display text-3xl">{S.how.title}</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {S.how.items.map((it, i) => (
            <li key={it.t}><Card className="h-full"><p className="num text-sm text-muted">Langkah {i + 1}</p><h3 className="mt-1 text-lg font-semibold">{it.t}</h3><p className="mt-2 text-muted">{it.d}</p></Card></li>
          ))}
        </ol>
      </section>
      <section className="mt-16 max-w-2xl" aria-labelledby="metode">
        <h2 id="metode" className="font-display text-3xl">{S.method.title}</h2>
        <p className="mt-3 text-muted">{S.method.body}</p>
      </section>
    </>
  )
}
