import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  loading?: boolean
}
const variants = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'border border-line bg-surface text-fg hover:border-accent',
  ghost: 'text-fg hover:bg-line/40',
}
export function Button({ variant = 'primary', loading, disabled, className, children, ...p }: BtnProps) {
  return (
    <button
      {...p}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }
export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, id, className, ...p }, ref) => {
  const auto = useId()
  const i = id ?? auto
  return (
    <div className="grid gap-1.5">
      <label htmlFor={i} className="text-sm font-medium">{label}</label>
      <input
        ref={ref}
        id={i}
        aria-invalid={!!error}
        aria-describedby={error ? `${i}-err` : undefined}
        className={cn('h-11 rounded-md border bg-surface px-3 text-sm disabled:opacity-50', error ? 'border-bad' : 'border-control', className)}
        {...p}
      />
      {error && <p id={`${i}-err`} className="text-sm text-bad">{error}</p>}
    </div>
  )
})
Input.displayName = 'Input'

type SliderProps = { label: string; value: number; min?: number; max?: number; step?: number; suffix?: string; disabled?: boolean; describedBy?: string; onChange: (v: number) => void }
export function Slider({ label, value, min = 0, max = 100, step = 1, suffix = '', disabled, describedBy, onChange }: SliderProps) {
  const i = useId()
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between text-sm">
        <label htmlFor={i} className="font-medium">{label}</label>
        <output htmlFor={i} className="num text-muted">{value}{suffix}</output>
      </div>
      <input id={i} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-describedby={describedBy} onChange={(e) => onChange(Number(e.target.value))} className="h-6 w-full cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-50" />
    </div>
  )
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string }
export function Select({ label, id, className, children, ...p }: SelectProps) {
  const auto = useId()
  const i = id ?? auto
  return (
    <div className="grid gap-1.5">
      <label htmlFor={i} className="text-sm font-medium">{label}</label>
      <select id={i} className={cn('h-11 rounded-md border border-control bg-surface px-3 text-sm', className)} {...p}>{children}</select>
    </div>
  )
}

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }
export function Checkbox({ label, className, ...p }: CheckboxProps) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium', className)}>
      <input type="checkbox" className="size-5 accent-accent" {...p} />
      {label}
    </label>
  )
}
