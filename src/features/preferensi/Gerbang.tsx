import { Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui'
import { useData } from '@/data/store'
import { S } from '@/lib/strings'

const FormPreferensi = lazy(() => import('./FormPreferensi').then((m) => ({ default: m.FormPreferensi })))

/** Rute /preferensi dijaga: tanpa data valid, kembali ke Beranda dengan pesan. */
export function Preferensi() {
  const { status, places } = useData()
  if (status !== 'siap' || places.length === 0) {
    return <Navigate to="/" replace state={{ pesan: S.pref.tanpaData }} />
  }
  return (
    <Suspense fallback={<div className="grid gap-4 pt-8" aria-busy="true"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-48 w-full" /><Skeleton className="h-48 w-full" /></div>}>
      <FormPreferensi />
    </Suspense>
  )
}
