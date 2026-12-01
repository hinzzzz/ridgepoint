import { describe, expect, it } from 'vitest'
import { MATRIKS_AHP_DEFAULT, jalankanSpk } from '@/engine'
import { KANDIDAT_ACUAN } from '@/engine/testutil'
import { BOBOT_PERSEN_DEFAULT } from '../pengaturan/bobot'
import { bandingkanKonsensus, deteksiBedaUrutan, ujiSensitivitas } from './logika'

describe('logika hasil', () => {
  it('deteksiBedaUrutan mendeteksi perbedaan urutan metode fuzzy Sugeno vs klasik pada A1..A5', () => {
    const hasil = jalankanSpk(KANDIDAT_ACUAN, { kuotaLolos: 1 })
    const info = deteksiBedaUrutan(hasil)
    expect(info.samaSemua).toBe(false)
    expect(info.metodeBerbeda).toContain('sugeno')
  })

  it('ujiSensitivitas & bandingkanKonsensus berjalan deterministik dengan bobot valid', () => {
    const awal = jalankanSpk(KANDIDAT_ACUAN, { kuotaLolos: 1 })
    const sens = ujiSensitivitas(
      KANDIDAT_ACUAN,
      BOBOT_PERSEN_DEFAULT,
      MATRIKS_AHP_DEFAULT,
      1,
      awal.konsensus,
      10,
    )
    expect(sens.skenario.length).toBeGreaterThan(0)
    for (const s of sens.skenario) {
      expect(s.urutanKode).toHaveLength(5)
    }

    const map = bandingkanKonsensus(awal.konsensus, awal.konsensus)
    expect(map.get(KANDIDAT_ACUAN[0].id)?.selisih).toBe(0)
  })
})
