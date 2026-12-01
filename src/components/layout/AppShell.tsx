import { Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Skeleton, Stepper, ToastProvider } from '@/components/ui'
import { APP_NAME } from '@/lib/config'
import { S } from '@/lib/strings'
import { TombolTema } from './TombolTema'

const STEP_BY_PATH: Record<string, number> = { '/': 0, '/pengaturan': 1, '/hasil': 2 }
const STEP_PATHS = ['/', '/pengaturan', '/hasil'] as const

const Memuat = () => (
  <div className="grid gap-4 pt-8" aria-busy="true" role="status" aria-label="Memuat halaman">
    <Skeleton className="h-10 w-2/3" /><Skeleton className="h-48 w-full" /><Skeleton className="h-32 w-full" />
  </div>
)

export function AppShell() {
  const { pathname } = useLocation()
  const utama = useRef<HTMLElement>(null)
  const pertama = useRef(true)
  const [tergulir, setTergulir] = useState(false)

  useEffect(() => {
    const cekScroll = () => setTergulir(window.scrollY > 0)
    cekScroll()
    window.addEventListener('scroll', cekScroll, { passive: true })
    return () => window.removeEventListener('scroll', cekScroll)
  }, [])

  // Pindah halaman di SPA: perbarui judul dan pindahkan fokus ke konten agar pembaca layar/keyboard tidak tertinggal di tautan lama.
  useEffect(() => {
    const nama = S.judulHalaman[pathname] ?? S.nf.judul
    document.title = `${nama} – ${APP_NAME}`
    if (pertama.current) { pertama.current = false; return }
    utama.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [pathname])

  // Tautan lewati-konten tidak boleh memakai href="#konten": HashRouter akan menganggapnya rute baru.
  const lewati = (e: MouseEvent) => {
    e.preventDefault()
    utama.current?.focus()
    utama.current?.scrollIntoView()
  }

  return (
    <ToastProvider>
      <a href="#/" onClick={lewati} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-surface focus:p-2">{S.nav.skip}</a>
      <header
        className={`no-cetak sticky top-0 z-50 border-b transition-all duration-200 ${
          tergulir ? 'border-line/60 bg-bg/80 backdrop-blur-md' : 'border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Link
            to="/"
            aria-label={APP_NAME}
            className="group inline-flex items-baseline font-display text-[1.65rem] font-bold leading-none tracking-[-0.025em] sm:text-[1.85rem]"
          >
            <span className="text-fg">Ridge</span>
            <span className="text-[var(--sky-700)] transition-colors duration-150 group-hover:text-accent">point</span>
            <span aria-hidden className="ml-1 inline-block size-1.5 rounded-full bg-accent" />
          </Link>
          <div className="flex items-center gap-3">
            <nav aria-label={S.nav.langkah}><Stepper steps={S.steps} current={STEP_BY_PATH[pathname] ?? -1} paths={STEP_PATHS} /></nav>
            <TombolTema />
          </div>
        </div>
      </header>
      <main id="konten" ref={utama} tabIndex={-1} className="mx-auto max-w-6xl px-5 pb-20 outline-none">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Memuat />}><Outlet /></Suspense>
        </ErrorBoundary>
      </main>
      <footer className="no-cetak mx-auto max-w-6xl border-t border-line px-5 py-6 text-sm text-muted">
        <p>{S.footer.privasi} · {S.footer.metode}</p>
      </footer>
    </ToastProvider>
  )
}
