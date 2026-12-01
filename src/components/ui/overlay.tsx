import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dlg-title" className="m-auto w-[min(32rem,92vw)] rounded-lg border border-line bg-surface p-6 text-fg shadow-[var(--shadow)] backdrop:bg-[#091d36]/60">
      <div className="mb-3 flex items-start justify-between gap-4">
        <h2 id="dlg-title" className="font-display text-2xl">{title}</h2>
        <button onClick={onClose} aria-label="Tutup" className="rounded-md p-2 hover:bg-line/40"><X className="size-4" /></button>
      </div>
      {children}
    </dialog>
  )
}

type Toast = { id: number; text: string; tone: 'ok' | 'bad' | 'neutral' }
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'neutral') => {
    const id = Date.now() + Math.random()
    setItems((x) => [...x, { id, text, tone }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 grid gap-2">
        {items.map((t) => (
          <div key={t.id} className={`rounded-md border bg-surface px-4 py-3 text-sm shadow-[var(--shadow)] ${t.tone === 'bad' ? 'border-bad' : t.tone === 'ok' ? 'border-ok' : 'border-line'}`}>{t.text}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
