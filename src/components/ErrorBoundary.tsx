import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { S } from '@/lib/strings'

interface Props { children: ReactNode }
interface State { galat: Error | null }

/** Batas galat tingkat aplikasi: galat render/lazy-load tidak menghasilkan layar kosong. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { galat: null }
  static getDerivedStateFromError(galat: Error): State { return { galat } }
  componentDidCatch(galat: Error, info: ErrorInfo) { console.error('SPK Asisten Lab: galat tak tertangani', galat, info.componentStack) }
  render() {
    if (!this.state.galat) return this.props.children
    const T = S.galat
    return (
      <div role="alert" className="mx-auto mt-16 grid max-w-xl justify-items-start gap-4 rounded-lg border border-bad bg-surface p-6">
        <h1 className="flex items-center gap-2 font-display text-3xl"><AlertTriangle className="size-6 text-bad" aria-hidden />{T.judul}</h1>
        <p className="text-muted">{T.isi}</p>
        <p className="num break-all rounded-md bg-line/40 px-3 py-2 text-xs text-muted">{this.state.galat.message || String(this.state.galat)}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => this.setState({ galat: null })} className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:opacity-90">{T.coba}</button>
          <a href="./" className="inline-flex h-11 items-center rounded-md border border-line bg-surface px-5 text-sm font-semibold hover:border-accent">{T.muatUlang}</a>
        </div>
      </div>
    )
  }
}
