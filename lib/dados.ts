import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { z } from 'zod'
import { exigirLogin } from './auth'
import { type Abast, CATEGORIAS, COMBUSTIVEIS, comMedias, dataBR, fmt, hoje, type Lembrete, mediaGeral, situacao } from './calc'
import { sql } from './db'

/* ---------- leitura ---------- */

export type VeiculoRow = { id: number; nome: string; tipo: 'carro' | 'moto'; placa: string | null; ano: number | null; odometro: number }
export type Servico = {
  id: number
  lembrete_id: number | null
  data: string
  descricao: string
  categoria: string
  odometro: number | null
  local: string | null
  valor: number
}
type DeVeiculo = { veiculo_id: number }

// ponytail: carrega tudo e calcula em memória; filtrar por veículo/ano se passar de dezenas de milhares de registros.
export const carregarFrota = cache(async () => {
  const [veiculos, abast, servicos, lembretes] = await Promise.all([
    sql<VeiculoRow>('select * from veiculo order by id'),
    sql<Abast & DeVeiculo>('select * from abastecimento'),
    sql<Servico & DeVeiculo>('select * from servico order by data desc, id desc'),
    // "Última vez" vem dos serviços ligados ao lembrete; apagar ou corrigir um serviço se reflete aqui.
    sql<Lembrete & DeVeiculo>(`
      select l.id, l.veiculo_id, l.nome, l.categoria, l.intervalo_km, l.intervalo_meses,
        greatest(l.ultimo_km, max(s.odometro)) as ultimo_km,
        greatest(l.ultima_data, max(s.data)) as ultima_data
      from lembrete l left join servico s on s.lembrete_id = l.id
      group by l.id order by l.id`),
  ])
  const dia = hoje()
  return veiculos.map((v) => {
    const a = comMedias(abast.filter((x) => x.veiculo_id === v.id))
    const s = servicos.filter((x) => x.veiculo_id === v.id)
    const leituras = [...a, ...s.filter((x) => x.odometro != null)] as { data: string; odometro: number }[]
    const odo = Math.max(v.odometro, ...leituras.map((x) => x.odometro))
    return {
      ...v,
      odo,
      leituras,
      abastecimentos: a, // do mais antigo para o mais novo
      servicos: s, // do mais novo para o mais antigo
      lembretes: lembretes
        .filter((x) => x.veiculo_id === v.id)
        .map((l) => ({ ...l, ...situacao(l, odo, dia) }))
        .sort((x, y) => y.uso - x.uso),
      media: mediaGeral(a),
    }
  })
})
export type Veiculo = Awaited<ReturnType<typeof carregarFrota>>[number]

/** Exige login e devolve os veículos e o selecionado. Sem veículos, manda para o primeiro cadastro. */
export async function contexto() {
  await exigirLogin()
  const frota = await carregarFrota()
  if (!frota.length) redirect('/comecar')
  const id = Number((await cookies()).get('veiculo')?.value)
  return { frota, atual: frota.find((v) => v.id === id) ?? frota[0], hoje: hoje() }
}

export type Config = { token: string; ferramentas_off: string[] }
export const carregarConfig = async () => (await sql<Config>('select token, ferramentas_off from config'))[0]

/* ---------- gravação (formulários e MCP passam por aqui) ---------- */

/** Erro esperado, com mensagem para mostrar à pessoa. */
export class Erro extends Error {}

export function mensagem(e: unknown) {
  if (e instanceof Erro) return e.message
  if (e instanceof z.ZodError) return e.issues[0].message
  console.error(e)
  return 'Não foi possível concluir. Tente de novo.'
}

const id = z.int().positive()
const texto = (campo: string) => z.string().trim().min(1, `Informe ${campo}.`).max(120, `Texto longo demais em: ${campo}.`)
const opcional = z.string().trim().max(120, 'Texto longo demais.').transform((s) => s || null).nullable()
const data = z.iso.date('Informe uma data válida.').refine((d) => d <= hoje(), 'A data não pode estar no futuro.')
const km = z.int('Informe o odômetro em km, só números.').min(1, 'Informe o odômetro em km.').max(9_999_999, 'Odômetro alto demais.')
const intervalo = (max: number, campo: string) =>
  z.int(`${campo}: use um número inteiro.`).min(1, `${campo}: use um número maior que zero.`).max(max, `${campo}: valor alto demais.`).nullable()

const VeiculoIn = z.object({
  nome: texto('o nome do veículo'),
  tipo: z.enum(['carro', 'moto'], 'Escolha carro ou moto.'),
  placa: opcional,
  ano: z.int('Informe o ano com 4 números.').min(1900, 'Confira o ano.').max(2100, 'Confira o ano.').nullable(),
  odometro: z.int('Informe o odômetro em km, só números.').min(0).max(9_999_999, 'Odômetro alto demais.'),
})
const AbastecimentoIn = z.object({
  veiculo_id: id,
  data,
  odometro: km,
  litros: z.number('Informe os litros.').min(0.01, 'Informe os litros.').max(999, 'Confira os litros.'),
  preco: z.number('Informe o preço por litro.').min(0.01, 'Informe o preço por litro.').max(99, 'Confira o preço por litro.'),
  combustivel: z.enum(COMBUSTIVEIS, 'Escolha o combustível.'),
  tanque_cheio: z.boolean(),
})
const ServicoIn = z.object({
  veiculo_id: id,
  lembrete_id: id.nullable(),
  data,
  descricao: texto('o serviço'),
  categoria: z.enum(CATEGORIAS, 'Escolha a categoria.'),
  odometro: km.nullable(),
  local: opcional,
  valor: z.number('Informe o valor.').min(0, 'Informe o valor.').max(9_999_999, 'Confira o valor.'),
})
const LembreteIn = z
  .object({
    veiculo_id: id,
    nome: texto('o nome do lembrete'),
    categoria: z.enum(CATEGORIAS, 'Escolha a categoria.'),
    intervalo_km: intervalo(999_999, 'Intervalo em km'),
    intervalo_meses: intervalo(240, 'Intervalo em meses'),
    ultimo_km: z.int('Informe o odômetro da última vez.').min(0).max(9_999_999, 'Odômetro alto demais.'),
    ultima_data: data,
  })
  .refine((l) => l.intervalo_km || l.intervalo_meses, 'Informe o intervalo em km, em meses ou os dois.')

type Tabela = 'veiculo' | 'abastecimento' | 'servico' | 'lembrete'

// Nomes de tabela e coluna vêm só do código (tipo Tabela e chaves dos esquemas acima); valores vão por parâmetro.
async function gravar(tabela: Tabela, dados: object, idAtual?: number) {
  const colunas = Object.keys(dados)
  const valores = Object.values(dados)
  const [linha] = await sql<{ id: number }>(
    idAtual
      ? `update ${tabela} set ${colunas.map((c, i) => `${c} = $${i + 1}`)} where id = $${colunas.length + 1} returning id`
      : `insert into ${tabela} (${colunas}) values (${colunas.map((_, i) => `$${i + 1}`)}) returning id`,
    idAtual ? [...valores, idAtual] : valores,
  )
  if (!linha) throw new Erro('Esse registro não existe mais. Atualize a página.')
  return linha.id
}

/** O odômetro só sobe: confere a leitura contra as de datas vizinhas (abastecimentos e serviços). */
async function conferirOdometro(tabela: Tabela, d: { veiculo_id: number; data: string; odometro: number | null }, idAtual?: number) {
  if (d.odometro == null) return
  const [conflito] = await sql<{ data: string; odometro: number }>(
    `select data, odometro from (
       select 'abastecimento' as t, id, data, odometro from abastecimento where veiculo_id = $1
       union all
       select 'servico', id, data, odometro from servico where veiculo_id = $1 and odometro is not null
     ) x
     where not (t = $4::text and id is not distinct from $5::int)
       and ((data < $2::date and odometro > $3::int) or (data > $2::date and odometro < $3::int))
     order by abs(data - $2::date) limit 1`,
    [d.veiculo_id, d.data, d.odometro, tabela, idAtual ?? null],
  )
  if (conflito)
    throw new Erro(`Em ${dataBR(conflito.data)} o odômetro marcava ${fmt(conflito.odometro)} km. Confira o odômetro e a data.`)
}

type Entrada<T extends z.ZodType> = { [K in keyof z.input<T>]: unknown }

export const salvarVeiculo = (d: Entrada<typeof VeiculoIn>, idAtual?: number) => gravar('veiculo', VeiculoIn.parse(d), idAtual)

export async function salvarAbastecimento(d: Entrada<typeof AbastecimentoIn>, idAtual?: number) {
  const v = AbastecimentoIn.parse(d)
  await conferirOdometro('abastecimento', v, idAtual)
  return gravar('abastecimento', v, idAtual)
}

export async function salvarServico(d: Entrada<typeof ServicoIn>, idAtual?: number) {
  const v = ServicoIn.parse(d)
  await conferirOdometro('servico', v, idAtual)
  return gravar('servico', v, idAtual)
}

export const salvarLembrete = (d: Entrada<typeof LembreteIn>, idAtual?: number) => gravar('lembrete', LembreteIn.parse(d), idAtual)

export const excluir = (tabela: Tabela, idAtual: number) => sql(`delete from ${tabela} where id = $1`, [idAtual])
