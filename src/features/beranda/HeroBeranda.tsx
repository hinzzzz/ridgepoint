import { useState } from 'react'
import { KRITERIA } from '@/lib/kriteria'
import { S } from '@/lib/strings'

// Ilustrasi matriks skor konversi kandidat contoh (skala 1-5) untuk halaman beranda.
const BARIS_ILUSTRASI = [
  { kode: 'A1', nilai: [5, 5, 4, 4], peringkat: 1 },
  { kode: 'A2', nilai: [4, 4, 5, 3], peringkat: 2 },
  { kode: 'A4', nilai: [5, 3, 4, 2], peringkat: 3 },
  { kode: 'A3', nilai: [3, 5, 3, 5], peringkat: 4 },
  { kode: 'A5', nilai: [3, 4, 3, 4], peringkat: 5 },
] as const

export function HeroBeranda() {
  const [aktif, setAktif] = useState<number>(0)
  const kandidatAktif = S.hero.kandidat.find((k) => k.kode === BARIS_ILUSTRASI[aktif].kode) ?? S.hero.kandidat[0]

  return (
    <div className="mx-auto mt-10 max-w-4xl">
      <div className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm">
          <p className="font-semibold">{S.hero.skor} (contoh acuan 5 kandidat)</p>
          <p className="num text-muted">
            {kandidatAktif.kode} · {kandidatAktif.nama} · <span className="font-semibold text-fg">{kandidatAktif.status}</span>
          </p>
        </div>
        <svg
          viewBox="0 0 760 220"
          role="img"
          aria-label={S.hero.label}
          className="mt-4 w-full"
        >
          {KRITERIA.map((kr, ki) => (
            <text
              key={kr.kode}
              x={150 + ki * 135}
              y={18}
              fontSize="12"
              fontWeight="600"
              fill="var(--muted)"
            >
              {kr.kode} {kr.namaPendek} ({(kr.bobot * 100).toFixed(0)}%)
            </text>
          ))}
          <text x="688" y="18" fontSize="12" fontWeight="600" fill="var(--muted)">Peringkat</text>

          {BARIS_ILUSTRASI.map((b, ri) => {
            const y = 34 + ri * 36
            const terpilih = aktif === ri
            const cand = S.hero.kandidat.find((k) => k.kode === b.kode)
            return (
              <g
                key={b.kode}
                tabIndex={0}
                role="button"
                aria-label={`${b.kode} ${cand?.nama ?? ''}, ${S.hero.skor} ${cand?.skor ?? ''}, ${cand?.status ?? ''}`}
                onMouseEnter={() => setAktif(ri)}
                onFocus={() => setAktif(ri)}
                onClick={() => setAktif(ri)}
                className="cursor-pointer outline-none"
              >
                <rect
                  x="4"
                  y={y}
                  width="752"
                  height="30"
                  rx="6"
                  fill={terpilih ? 'var(--mist-100)' : 'transparent'}
                  stroke={terpilih ? 'var(--accent)' : 'transparent'}
                  strokeWidth="1"
                />
                <text x="14" y={y + 20} fontSize="13" fontWeight="700" fill="var(--fg)">
                  {b.kode}
                </text>
                <text x="46" y={y + 20} fontSize="13" fill="var(--muted)">
                  {cand?.nama}
                </text>
                {b.nilai.map((v, ki) => {
                  const x = 150 + ki * 135
                  const w = (v / 5) * 96
                  return (
                    <g key={ki}>
                      <rect x={x} y={y + 9} width="96" height="12" rx="4" fill="var(--line)" opacity="0.55" />
                      <rect
                        x={x}
                        y={y + 9}
                        width={w}
                        height="12"
                        rx="4"
                        fill={ri === 0 ? 'var(--ok)' : ki === 1 ? 'var(--sky-700)' : 'var(--accent)'}
                      />
                      <text x={x + 104} y={y + 19} fontSize="12" fontWeight="600" fill="var(--fg)">
                        {v}
                      </text>
                    </g>
                  )
                })}
                <text
                  x="706"
                  y={y + 20}
                  fontSize="12"
                  fontWeight="700"
                  fill={b.peringkat === 1 ? 'var(--ok)' : 'var(--muted)'}
                >
                  #{b.peringkat}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
