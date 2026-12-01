import { describe, expect, it } from 'vitest'
import { APP_NAME } from './config'
import { S } from './strings'

describe('config', () => {
  it('nama aplikasi terdefinisi', () => expect(APP_NAME.length).toBeGreaterThan(0))
  it('langkah wizard ada tiga', () => expect(S.steps).toHaveLength(3))
})
