import { useCallback, useEffect, useState } from 'react'
import { bacaTema, berikutnya, simpanTema, terapkanTema, type PilihanTema } from './tema'

/** Pilihan tema + siklus ganti. `gagalSimpan` true bila penyimpanan diblokir (tema tetap berlaku sementara). */
export function useTema() {
  const [pilihan, setPilihan] = useState<PilihanTema>(() => bacaTema())
  const [gagalSimpan, setGagalSimpan] = useState(false)
  useEffect(() => { terapkanTema(pilihan) }, [pilihan])
  const ganti = useCallback(() => {
    const n = berikutnya(pilihan)
    setGagalSimpan(!simpanTema(n))
    setPilihan(n)
  }, [pilihan])
  return { pilihan, ganti, gagalSimpan }
}
