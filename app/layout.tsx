import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--inter' })
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--grotesk' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--mono', preload: false })

export const metadata: Metadata = {
  title: { default: 'Torque', template: '%s · Torque' },
  description: 'Controle de veículos',
  robots: { index: false, follow: false },
  appleWebApp: { title: 'Torque', statusBarStyle: 'black' },
}
export const viewport: Viewport = { themeColor: '#1C1A18', viewportFit: 'cover' }

export default async function Raiz({ children }: { children: ReactNode }) {
  const claro = (await cookies()).get('tema')?.value === 'light'
  return (
    <html lang="pt-BR" className={`${inter.variable} ${grotesk.variable} ${mono.variable} ${claro ? 'light' : ''}`}>
      <body>{children}</body>
    </html>
  )
}
