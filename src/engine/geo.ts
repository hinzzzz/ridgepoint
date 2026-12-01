import type { LatLng } from './types'

const RADIUS_BUMI_KM = 6371.0088

const rad = (d: number) => (d * Math.PI) / 180

/** Jarak lingkaran besar (Haversine) dalam km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * RADIUS_BUMI_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Koordinat valid: angka hingga, lat -90..90, lng -180..180. */
export function koordinatValid(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}
