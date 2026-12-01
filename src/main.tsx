import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import '@/styles/index.css'
import { AppShell } from '@/components/layout/AppShell'
import { TidakDitemukan } from '@/components/layout/TidakDitemukan'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Beranda } from '@/features/beranda/Beranda'
import { Pengaturan } from '@/features/pengaturan/Pengaturan'
import { DataProvider } from '@/data/store'
import { HasilProvider } from '@/data/hasil'

// Pemecahan kode per rute: halaman Hasil baru diunduh saat dibuka.
const Hasil = lazy(() => import('@/features/hasil/HalamanHasil').then((m) => ({ default: m.Hasil })))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <DataProvider>
        <HasilProvider>
          <HashRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<Beranda />} />
                <Route path="pengaturan" element={<Pengaturan />} />
                <Route path="hasil" element={<Hasil />} />
                <Route path="*" element={<TidakDitemukan />} />
              </Route>
            </Routes>
          </HashRouter>
        </HasilProvider>
      </DataProvider>
    </ErrorBoundary>
  </StrictMode>,
)
