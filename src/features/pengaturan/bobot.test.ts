import { describe, expect, it } from 'vitest'
import { KODE_KRITERIA } from '@/engine'
import {
  BOBOT_MAKS,
  BOBOT_MIN,
  BOBOT_PERSEN_DEFAULT,
  bobotPersenValid,
  desimalKePersen,
  persenKeDesimal,
  totalBobotPersen,
  ubahBobotPersen,
} from './bobot'

describe('pengaturan bobot', () => {
  it('bobot default 25/35/25/15 valid dan total 100', () => {
    expect(BOBOT_PERSEN_DEFAULT).toEqual({ C1: 25, C2: 35, C3: 25, C4: 15 })
    expect(bobotPersenValid(BOBOT_PERSEN_DEFAULT)).toBe(true)
    expect(persenKeDesimal(BOBOT_PERSEN_DEFAULT)).toEqual({ C1: 0.25, C2: 0.35, C3: 0.25, C4: 0.15 })
  })

  it('total selalu 100 dan minimum 5% per kriteria untuk semua geseran', () => {
    for (const k of KODE_KRITERIA) {
      for (let v = -10; v <= 120; v++) {
        const b = ubahBobotPersen(BOBOT_PERSEN_DEFAULT, k, v)
        expect(totalBobotPersen(b)).toBe(100)
        for (const c of KODE_KRITERIA) {
          expect(Number.isInteger(b[c])).toBe(true)
          expect(b[c]).toBeGreaterThanOrEqual(BOBOT_MIN)
        }
        expect(b[k]).toBe(Math.min(BOBOT_MAKS, Math.max(BOBOT_MIN, v)))
      }
    }
  })

  it('desimalKePersen menjaga total 100', () => {
    const p = desimalKePersen({ C1: 0.2272, C2: 0.4231, C3: 0.2272, C4: 0.1225 })
    expect(totalBobotPersen(p)).toBe(100)
    expect(p).toEqual({ C1: 23, C2: 42, C3: 23, C4: 12 })
  })
})
