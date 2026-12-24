import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/dm-sans/index.css'
import './globals.css'
import { AppProviders } from '@/providers/app-providers'
export const metadata: Metadata = {
  title: 'Sikad',
  description: 'Pasundo sa bahay papuntang Main Gate.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#faf9f5',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
