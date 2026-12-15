// Regras puras (sem banco): usadas no servidor, no formulário e no MCP.

export const COMBUSTIVEIS = ['Gasolina', 'Etanol', 'Aditivada'] as const
export const CATEGORIAS = ['Óleo', 'Pneus', 'Mecânica', 'Elétrica', 'Reparos'] as const

export const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })

const utc = (iso: string) => new Date(iso + 'T00:00:00Z')
const iso = (d: Date) => d.toISOString().slice(0, 10)

export const dias = (de: string, ate: string) => Math.round((+utc(ate) - +utc(de)) / 864e5)

export function somarDias(data: string, n: number) {
  const d = utc(data)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}

/** 31/01 + 1 mês = 28/02, não 03/03. */
export function somarMeses(data: string, n: number) {
  const d = utc(data)
  const dia = d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth() + n)
  if (d.getUTCDate() !== dia) d.setUTCDate(0)
  return iso(d)
}

export const fmt = (n: number, casas = 0) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
export const brl = (n: number) => 'R$ ' + fmt(n, 2)
export const dataBR = (d: string) => d.split('-').reverse().join('/')
export const kml = (n: number | null) => (n == null ? '—' : fmt(n, 1) + ' km/l')
export const soma = <T>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0)
export const plural = (n: number, um: string, varios: string) => `${fmt(n)} ${n === 1 ? um : varios}`

/**
 * Lê números digitados no Brasil: "37,5", "37.5", "1.040,00".
 * Sem vírgula, "5.899" é ambíguo: em litros/preço é decimal; em valores (milhar = true) é 5899.
 */
export function num(texto: string, milhar = false) {
  let t = texto.replace(/R\$|\s/g, '')
  if (t.includes(',') || (milhar && /^\d{1,3}(\.\d{3})+$/.test(t))) t = t.replaceAll('.', '').replace(',', '.')
  return t === '' ? NaN : Number(t)
}
export const inteiro = (texto: string) => {
  const t = texto.replace(/[.\s]|km/gi, '')
  return /^\d+$/.test(t) ? Number(t) : NaN
}

export type Abast = {
  id: number
  data: string
  odometro: number
  litros: number
  preco: number
  total: number
  combustivel: string
  tanque_cheio: boolean
}
export type Trecho = { km: number | null; gasto: number | null; media: number | null; queimou: string | null }

const porData = (a: { data: string; odometro: number; id: number }, b: typeof a) =>
  a.data.localeCompare(b.data) || a.odometro - b.odometro || a.id - b.id

/**
 * Média de tanque cheio a tanque cheio; abastecimentos parciais no meio somam litros ao trecho.
 * `queimou` é o combustível usado no trecho: o que entrou ANTES dele, não o do tanque que o fechou.
 */
export function comMedias<T extends Abast>(lista: T[]): (T & Trecho)[] {
  let base: number | null = null
  let litros = 0
  let tipos = new Set<string>()
  return [...lista].sort(porData).map((a) => {
    const r: Trecho = { km: null, gasto: null, media: null, queimou: null }
    litros += a.litros
    if (!a.tanque_cheio) {
      tipos.add(a.combustivel)
      return { ...a, ...r }
    }
    const km = base == null ? 0 : a.odometro - base
    if (km > 0) Object.assign(r, { km, gasto: litros, media: km / litros, queimou: tipos.size === 1 ? [...tipos][0] : null })
    base = a.odometro
    litros = 0
    tipos = new Set([a.combustivel])
    return { ...a, ...r }
  })
}

/** Média ponderada: km totais / litros totais (não a média das médias). */
export function mediaGeral(l: Trecho[]) {
  const km = soma(l, (a) => a.km ?? 0)
  return km ? km / soma(l, (a) => a.gasto ?? 0) : null
}

export type Lembrete = {
  id: number
  nome: string
  categoria: string
  intervalo_km: number | null
  intervalo_meses: number | null
  ultimo_km: number
  ultima_data: string
}
export type Situacao = {
  status: 'ok' | 'breve' | 'vencido'
  un: 'km' | 'dias'
  restante: number
  uso: number
  alvo: string
}

/** Com intervalo por km e por tempo, vale o que estiver mais perto de vencer. */
export function situacao(l: Lembrete, odo: number, dia: string): Situacao {
  const c: Omit<Situacao, 'status'>[] = []
  if (l.intervalo_km) {
    const alvo = l.ultimo_km + l.intervalo_km
    c.push({ un: 'km', restante: alvo - odo, uso: (odo - l.ultimo_km) / l.intervalo_km, alvo: `aos ${fmt(alvo)} km` })
  }
  if (l.intervalo_meses) {
    const alvo = somarMeses(l.ultima_data, l.intervalo_meses)
    const restante = dias(dia, alvo)
    c.push({ un: 'dias', restante, uso: 1 - restante / dias(l.ultima_data, alvo), alvo: `em ${dataBR(alvo)}` })
  }
  const p = c.sort((a, b) => b.uso - a.uso)[0]
  return { ...p, status: p.restante < 0 ? 'vencido' : p.uso >= 0.85 ? 'breve' : 'ok' }
}

const qtd = (s: Situacao) => (s.un === 'km' ? fmt(Math.abs(s.restante)) + ' km' : plural(Math.abs(s.restante), 'dia', 'dias'))
export const quantidade = qtd
export const faltam = (s: Situacao) =>
  s.status !== 'vencido'
    ? `${s.restante === 1 ? 'falta' : 'faltam'} ${qtd(s)}`
    : s.un === 'km'
      ? `passou ${qtd(s)}`
      : `venceu há ${qtd(s)}`

/** Km rodados entre duas datas, pelas leituras de odômetro. */
export function kmRodados(leituras: { data: string; odometro: number }[], de: string, ate: string) {
  const l = leituras.filter((x) => x.data <= ate).sort((a, b) => a.data.localeCompare(b.data) || a.odometro - b.odometro)
  const dentro = l.filter((x) => x.data >= de)
  if (!dentro.length) return 0
  const antes = l.filter((x) => x.data < de).at(-1) ?? dentro[0]
  return dentro.at(-1)!.odometro - antes.odometro
}
