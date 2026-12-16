'use server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import * as auth from '@/lib/auth'
import { inteiro, num } from '@/lib/calc'
import * as dados from '@/lib/dados'
import { sql } from '@/lib/db'
import { FERRAMENTAS } from '@/lib/ferramentas'

// Toda função exportada aqui é um endpoint público: passe sempre por agir() ou exigirLogin().
// O retorno é a mensagem de erro; undefined significa que deu certo.

async function agir(fn: () => Promise<unknown>) {
  await auth.exigirLogin()
  try {
    await fn()
  } catch (e) {
    return dados.mensagem(e)
  }
  revalidatePath('/', 'layout')
}

const t = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ouNulo = (f: FormData, k: string, ler: (s: string) => number) => (t(f, k) ? ler(t(f, k)) : null)
const id = (f: FormData) => Number(f.get('id')) || undefined

export async function entrar(f: FormData) {
  const erro = await auth.entrar(t(f, 'senha'))
  if (erro) return erro
  redirect('/')
}

export async function sair() {
  ;(await cookies()).delete('sessao')
  redirect('/login')
}

export async function selecionar(veiculo: number) {
  await auth.exigirLogin()
  ;(await cookies()).set('veiculo', String(veiculo), { maxAge: 31536000, sameSite: 'lax', httpOnly: true })
  revalidatePath('/', 'layout')
}

export async function salvarVeiculo(f: FormData) {
  return agir(async () => {
    const novo = await dados.salvarVeiculo(
      {
        nome: t(f, 'nome'),
        tipo: t(f, 'tipo'),
        placa: t(f, 'placa').toUpperCase(),
        ano: ouNulo(f, 'ano', inteiro),
        odometro: ouNulo(f, 'odometro', inteiro) ?? 0,
      },
      id(f),
    )
    if (!id(f)) await selecionar(novo)
  })
}

export async function salvarAbastecimento(f: FormData) {
  return agir(() =>
    dados.salvarAbastecimento(
      {
        veiculo_id: Number(f.get('veiculo_id')),
        data: t(f, 'data'),
        odometro: inteiro(t(f, 'odometro')),
        litros: num(t(f, 'litros')),
        preco: num(t(f, 'preco')),
        combustivel: t(f, 'combustivel'),
        tanque_cheio: f.get('tanque_cheio') === 'on',
      },
      id(f),
    ),
  )
}

export async function salvarServico(f: FormData) {
  return agir(() =>
    dados.salvarServico(
      {
        veiculo_id: Number(f.get('veiculo_id')),
        lembrete_id: ouNulo(f, 'lembrete_id', Number),
        data: t(f, 'data'),
        descricao: t(f, 'descricao'),
        categoria: t(f, 'categoria'),
        odometro: ouNulo(f, 'odometro', inteiro),
        local: t(f, 'local'),
        valor: num(t(f, 'valor'), true),
      },
      id(f),
    ),
  )
}

export async function salvarLembrete(f: FormData) {
  return agir(() =>
    dados.salvarLembrete(
      {
        veiculo_id: Number(f.get('veiculo_id')),
        nome: t(f, 'nome'),
        categoria: t(f, 'categoria'),
        intervalo_km: ouNulo(f, 'intervalo_km', inteiro),
        intervalo_meses: ouNulo(f, 'intervalo_meses', inteiro),
        ultimo_km: ouNulo(f, 'ultimo_km', inteiro) ?? 0,
        ultima_data: t(f, 'ultima_data'),
      },
      id(f),
    ),
  )
}

const TABELAS = ['veiculo', 'abastecimento', 'servico', 'lembrete'] as const

export async function excluir(tabela: (typeof TABELAS)[number], idAtual: number) {
  return agir(async () => {
    // O argumento chega do navegador: o tipo do TypeScript não vale como validação.
    if (!TABELAS.includes(tabela)) throw new dados.Erro('Registro inválido.')
    await dados.excluir(tabela, idAtual)
  })
}

export async function alternarFerramenta(nome: string, ligar: boolean) {
  await agir(async () => {
    if (!FERRAMENTAS.some((f) => f.nome === nome)) throw new dados.Erro('Ferramenta inválida.')
    await sql('update config set ferramentas_off = array_remove(ferramentas_off, $1)', [nome])
    if (!ligar) await sql('update config set ferramentas_off = array_append(ferramentas_off, $1)', [nome])
  })
}

export async function gerarToken() {
  return agir(() =>
    sql(`update config set token = 'veiculos_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')`),
  )
}
