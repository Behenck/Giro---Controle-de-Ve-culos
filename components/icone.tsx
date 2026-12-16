const D = {
  painel: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  gota: 'M12 3c3.5 4 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 8.5 7 12 3z',
  chave: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
  barras: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  ia: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4',
  carro: 'M4 13l2-6h12l2 6v4H4zM6 17v2M18 17v2M7.5 14h.01M16.5 14h.01',
  moto: 'M5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 15l4-5h5l5 5M14 10l-1.5-3H10',
  mais: 'M12 5v14M5 12h14',
  sol: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  lua: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  ok: 'M5 12l4 4 10-10',
  breve: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  vencido: 'M12 9v4M12 16.5v.5M12 3l9.5 17h-19z',
  voltar: 'M15 5l-7 7 7 7',
  lapis: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  medidor: 'M12 14l4-4M3.34 19a10 10 0 1 1 17.32 0',
  cifrao: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 18V6',
  estrada: 'M4 19L8 5M20 19L16 5M12 6v2M12 11v2M12 16v2',
  sobe: 'M16 7h6v6M22 7l-8.5 8.5-5-5L2 17',
  desce: 'M16 17h6v-6M22 17l-8.5-8.5-5 5L2 7',
  ir: 'M7 7h10v10M7 17L17 7',
  seta: 'M6 9l6 6 6-6',
  sair: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
}
export type NomeIcone = keyof typeof D

export const Icone = ({ n, className = '' }: { n: NomeIcone; className?: string }) => (
  <svg className={`ic ${className}`} viewBox="0 0 24 24" aria-hidden="true">
    <path d={D[n]} />
  </svg>
)

export const Logo = () => (
  <>
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#ff7518" />
      <path d="M8 21a8 8 0 0 1 16 0M16 21l5-6.5" fill="none" stroke="#1b1b1b" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
    Veículos
  </>
)
