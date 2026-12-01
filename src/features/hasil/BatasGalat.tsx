import { Component, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui'
import { S } from '@/lib/strings'

interface Props { children: ReactNode; pesan?: string }
interface State { galat: boolean }

/** Menangkap galat render/lazy-load satu bagian halaman agar sisanya tetap hidup. */
export class BatasGalat extends Component<Props, State> {
  state: State = { galat: false }
  static getDerivedStateFromError(): State { return { galat: true } }
  render() {
    if (!this.state.galat) return this.props.children
    return (
      <div role="alert" className="grid justify-items-start gap-3 rounded-lg border border-bad p-5">
        <p className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle className="size-5" aria-hidden />{this.props.pesan ?? S.hasil.galat}</p>
        <Button variant="secondary" onClick={() => this.setState({ galat: false })}>{S.hasil.galatCoba}</Button>
      </div>
    )
  }
}
