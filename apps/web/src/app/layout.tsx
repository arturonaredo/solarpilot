import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'SolarPilot - Optimización Solar con IA',
  description: 'Gestión inteligente de baterías solares para España',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-gray-50 min-h-screen">
        {children}
      </body>
    </html>
  )
}
