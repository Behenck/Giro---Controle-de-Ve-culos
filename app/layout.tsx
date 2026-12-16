import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--inter' })

export const metadata: Metadata = {
  title: { default: 'Veículos', template: '%s · Veículos' },
  description: 'Controle de veículos',
  robots: { index: false, follow: false },
  appleWebApp: { title: 'Veículos', statusBarStyle: 'black' },
}
const temaClaro = async () => (await cookies()).get('tema')?.value === 'light'

export const generateViewport = async (): Promise<Viewport> => ({ themeColor: (await temaClaro()) ? '#f0efef' : '#1b1b1b', viewportFit: 'cover' })

export default async function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${(await temaClaro()) ? 'light' : ''}`}>
      <body>{children}</body>
    </html>
  )
}
