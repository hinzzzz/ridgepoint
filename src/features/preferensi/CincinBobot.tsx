import { VARIABEL, type Bobot, type Variabel } from '@/engine/types'
import { LABEL_VARIABEL, TOTAL_BOBOT, totalBobot } from './bobot'
import { S } from '@/lib/strings'

// Warna dari token; tiap segmen juga diberi label teks (tidak bergantung pada warna saja).
const WARNA: Record<Variabel, string> = {
  harga: 'var(--primary)',
  jarak: 'var(--sky-700)',
  jam: 'var(--sky)',
  popularitas: 'var(--slate-300)',
}

/** Batang bertumpuk SVG: lebar tiap segmen sebanding dengan bobot; total ditampilkan di atasnya. */
export function BatangBobot({ bobot }: { bobot: Bobot }) {
  const total = totalBobot(bobot)
  let x = 0
  return (
    <figure className="grid gap-2" aria-label={S.pref.bobot.grafik}>
      <figcaption className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{S.pref.bobot.total}</span>
        <span className={`num font-semibold ${total === TOTAL_BOBOT ? '' : 'text-bad'}`}>{total}</span>
      </figcaption>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-4 w-full overflow-hidden rounded-md" role="img"
        aria-label={VARIABEL.map((k) => `${LABEL_VARIABEL[k]} ${bobot[k]} persen`).join(', ')}>
        {VARIABEL.map((k) => {
          const w = (bobot[k] / TOTAL_BOBOT) * 100
          const el = <rect key={k} x={x} y={0} width={Math.max(0, w - 0.4)} height={10} style={{ fill: WARNA[k] }} />
          x += w
          return el
        })}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {VARIABEL.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: WARNA[k] }} />
            {LABEL_VARIABEL[k]} <span className="num font-semibold text-fg">{bobot[k]}%</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
