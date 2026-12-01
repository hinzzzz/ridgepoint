import { Monitor, Moon, Sun } from 'lucide-react'
import { useTema } from '@/lib/useTema'
import { S } from '@/lib/strings'

const IKON = { sistem: Monitor, terang: Sun, gelap: Moon } as const

/** Tombol siklus tema. Label menyebut tema aktif dan tema berikutnya; perubahan diumumkan lewat live region. */
export function TombolTema() {
  const { pilihan, ganti, gagalSimpan } = useTema()
  const T = S.tema
  const Ikon = IKON[pilihan]
  const berikut = pilihan === 'sistem' ? 'terang' : pilihan === 'terang' ? 'gelap' : 'sistem'
  return (
    <>
      <button type="button" onClick={ganti} aria-label={`${T.label}: ${T.nama[pilihan]}. ${T.gantiKe} ${T.nama[berikut]}`} title={`${T.label}: ${T.nama[pilihan]}`}
        className="grid size-11 place-items-center rounded-md border border-line bg-surface text-fg transition-colors duration-150 hover:border-accent">
        <Ikon className="size-5" aria-hidden />
      </button>
      <span className="sr-only" role="status">{`${T.label}: ${T.nama[pilihan]}${gagalSimpan ? `. ${T.gagalSimpan}` : ''}`}</span>
    </>
  )
}
