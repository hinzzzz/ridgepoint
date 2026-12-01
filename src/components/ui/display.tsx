import { useState, type HTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export const Card = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('rounded-lg border border-line bg-surface p-6 shadow-[var(--shadow)]', className)} {...p} />
)

const tones = { neutral: 'bg-line/50 text-fg', ok: 'bg-ok/15 text-ok', warn: 'bg-warn/15 text-warn', bad: 'bg-bad/15 text-bad' }
export const Badge = ({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>
)

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('h-4 rounded-md bg-[linear-gradient(90deg,var(--line),var(--surface),var(--line))] bg-[length:200%_100%] animate-[shimmer_1.6s_linear_infinite]', className)} />
)

export const EmptyState = ({ title, body, action }: { title: string; body: string; action?: ReactNode }) => (
  <div className="grid justify-items-center gap-3 rounded-lg border border-dashed border-line p-10 text-center">
    <h2 className="font-display text-2xl">{title}</h2>
    <p className="max-w-md text-muted">{body}</p>
    {action}
  </div>
)

export function Tabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id)
  return (
    <div>
      <div role="tablist" className="flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={t.id === active} aria-controls={`panel-${t.id}`}
            onClick={() => setActive(t.id)}
            className={cn('-mb-px h-11 border-b-2 px-4 text-sm font-semibold transition-colors', t.id === active ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg')}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== active} className="pt-4">{t.content}</div>
      ))}
    </div>
  )
}

export function Stepper({ steps, current, paths }: { steps: string[]; current: number; paths?: readonly string[] }) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Menu">
      {steps.map((s, i) => {
        const inner = (
          <>
            <span className={cn('grid size-6 place-items-center rounded-full border text-xs', i < current ? 'border-ok bg-ok text-bg' : i === current ? 'border-primary bg-primary text-on-primary' : 'border-line')}>
              {i < current ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span className="hidden sm:inline">{s}</span>
          </>
        )
        return (
          <li key={s} aria-current={i === current ? 'step' : undefined} className={cn('flex items-center gap-2', i === current ? 'font-semibold text-fg' : 'text-muted')}>
            {paths?.[i] ? (
              <Link to={paths[i]} className="flex items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:text-fg">
                {inner}
              </Link>
            ) : inner}
            {i < steps.length - 1 && <span aria-hidden className="h-px w-5 bg-line sm:w-8" />}
          </li>
        )
      })}
    </ol>
  )
}
