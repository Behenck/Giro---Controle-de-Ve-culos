import type { MetadataRoute } from 'next'

export default (): MetadataRoute.Manifest => ({
  name: 'Giro · Controle de veículos',
  short_name: 'Giro',
  lang: 'pt-BR',
  start_url: '/',
  display: 'standalone',
  background_color: '#121110',
  theme_color: '#1C1A18',
  icons: [{ src: '/apple-icon.png', sizes: '512x512', type: 'image/png' }],
  shortcuts: [{ name: 'Novo abastecimento', url: '/abastecer' }],
})
