import { brl, fmt } from '@/lib/calc'

const X0 = 40
const X1 = 700

/** Linha única com média tracejada, como no protótipo. */
export function Linha({ pontos, media, casas, rotulo, descricao }: {
  pontos: { x: string; y: number; dica: string }[]
  media: number
  casas: number
  rotulo: string // do último valor
  descricao: string
}) {
  const ys = pontos.map((p) => p.y)
  const faixa = Math.max(...ys) - Math.min(...ys)
  const passo = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50].find((s) => faixa / s <= 3) ?? 100
  let min = Math.floor(Math.min(...ys) / passo) * passo
  const max = Math.max(Math.ceil(Math.max(...ys) / passo) * passo, min + passo)
  if (Math.min(...ys) - min < passo * 0.2 && min >= passo) min -= passo
  const marcas = Array.from({ length: Math.round((max - min) / passo) + 1 }, (_, i) => min + i * passo)

  const x = (i: number) => (pontos.length === 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (pontos.length - 1))
  const y = (v: number) => 200 - ((v - min) / (max - min)) * 144
  const larg = (X1 - X0) / Math.max(pontos.length - 1, 1)
  const cada = Math.ceil(pontos.length / 10)
  const ultimo = pontos.length - 1
  const linha = pontos.map((p, i) => `${x(i)},${y(p.y)}`).join(' ')
  // O rótulo da média fica do lado oposto ao fim da linha.
  const fimAcima = pontos.slice(-3).reduce((s, p) => s + p.y - media, 0) >= 0

  return (
    <div className="rola fimx">
      <svg className="graf" viewBox="0 0 720 240" role="img" aria-label={descricao}>
        {marcas.map((m) => (
          <g key={m}>
            <line className="grid" x1={X0} x2={X1} y1={y(m)} y2={y(m)} />
            <text x={30} y={y(m) + 4} textAnchor="end">{fmt(m, Number.isInteger(passo) ? 0 : passo === 0.25 ? 2 : 1)}</text>
          </g>
        ))}
        {pontos.map((p, i) => (ultimo - i) % cada === 0 && <text key={i} x={x(i)} y={228} textAnchor="middle">{p.x}</text>)}
        <line x1={X0} x2={X1} y1={y(media)} y2={y(media)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="4 5" />
        <defs>
          <linearGradient id="subida" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity=".45" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`${x(0)},200 ${linha} ${x(ultimo)},200`} fill="url(#subida)" />
        <polyline points={linha} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(ultimo)} cy={y(pontos[ultimo].y)} r={4.5} fill="var(--accent)" stroke="var(--accent)" strokeOpacity=".2" strokeWidth="9" />
        {pontos.length > 1 && (
          <text x={X1} y={y(media) + (fimAcima ? 17 : -8)} textAnchor="end">
            média do período · {fmt(media, casas)}
          </text>
        )}
        <text className="val halo" x={pontos.length === 1 ? x(0) : X1} y={y(pontos[ultimo].y) - 14} textAnchor={pontos.length === 1 ? 'middle' : 'end'}>{rotulo}</text>
        {pontos.map((p, i) => <rect key={i} x={x(i) - larg / 2} y={30} width={larg} height={180} data-dica={p.dica} />)}
      </svg>
    </div>
  )
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
export type Mes = { combustivel: number; manutencao: number }

// Só o topo é arredondado; a base fica reta no eixo.
const barra = (x: number, y: number, h: number, raio: number) => {
  const r = Math.min(raio, h)
  return `M${x},${y + h}v${r - h}q0,${-r} ${r},${-r}h${24 - 2 * r}q${r},0 ${r},${r}v${h - r}z`
}

/** Barras empilhadas por mês. */
export function Barras({ meses, ano }: { meses: Mes[]; ano: number }) {
  const teto = Math.max(...meses.map((m) => m.combustivel + m.manutencao), 1)
  const base = 10 ** Math.floor(Math.log10(teto))
  const passo = [0.25, 0.5, 1, 2.5].map((k) => k * base).find((s) => teto / s <= 4) ?? base * 5
  const max = Math.ceil(teto / passo) * passo
  const h = (v: number) => (v / max) * 180
  const X1 = 1070
  const larg = (X1 - X0) / 12
  return (
    <div className="rola fimx">
      <svg className="graf largo" viewBox="-8 0 1088 250" role="img" aria-label={`Gastos por mês em ${ano}, separados em combustível e manutenção. Os valores estão na tabela abaixo do gráfico.`}>
        {Array.from({ length: Math.round(max / passo) + 1 }, (_, i) => i * passo).map((m) => (
          <g key={m}>
            <line className="grid" x1={X0} x2={X1} y1={210 - h(m)} y2={210 - h(m)} />
            <text x={32} y={214 - h(m)} textAnchor="end">{fmt(m)}</text>
          </g>
        ))}
        {meses.map((m, i) => {
          const x = X0 + i * larg + larg / 2 - 12
          const c = h(m.combustivel)
          const t = h(m.manutencao)
          const vao = c && t ? 2 : 0
          const total = m.combustivel + m.manutencao
          return (
            <g key={i}>
              {c > 0 && <path d={barra(x, 210 - c, c, t ? 0 : 8)} fill="var(--accent)" />}
              {t > 0 && <path d={barra(x, 210 - c - t, Math.max(t - vao, 1), 8)} fill="var(--muted)" />}
              {total > 0 && <text className="mes" x={x + 12} y={202 - c - t} textAnchor="middle">{fmt(total)}</text>}
              <text x={x + 12} y={232} textAnchor="middle">{MESES[i]}</text>
              <rect x={X0 + i * larg} y={14} width={larg} height={200} data-dica={`${MESES[i]}/${ano} · ${brl(total)}\nCombustível ${brl(m.combustivel)}\nManutenção ${brl(m.manutencao)}`} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export const TabelaMeses = ({ meses }: { meses: Mes[] }) => (
  <div className="rola">
    <table className="t">
      <thead>
        <tr><th scope="col">Mês</th><th scope="col" className="r">Combustível</th><th scope="col" className="r">Manutenção</th><th scope="col" className="r">Total</th></tr>
      </thead>
      <tbody>
        {meses.map((m, i) => (
          <tr key={i}>
            <th scope="row">{MESES[i]}</th>
            <td className="r">{brl(m.combustivel)}</td>
            <td className="r">{brl(m.manutencao)}</td>
            <td className="r b">{brl(m.combustivel + m.manutencao)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)
