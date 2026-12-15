import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { sql } from './db'

const DIAS = 90

export const igual = (a: string, b: string) => {
  const h = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(h(a), h(b))
}

async function assinar(validade: string) {
  const [{ segredo }] = await sql<{ segredo: string }>('select segredo from config')
  return createHmac('sha256', segredo + process.env.APP_PASSWORD).update(validade).digest('hex')
}

export async function logado() {
  const [validade, assinatura] = ((await cookies()).get('sessao')?.value ?? '').split('.')
  return Boolean(assinatura && Number(validade) > Date.now() && igual(assinatura, await assinar(validade)))
}

/** Chamado por toda página (via contexto), ação e exportação. */
export async function exigirLogin() {
  if (!(await logado())) redirect('/login')
}

// ponytail: contador em memória, zera no deploy; mover para o banco se houver mais de um contêiner.
const falhas = new Map<string, { n: number; ate: number }>()

export async function entrar(senha: string): Promise<string | undefined> {
  const certa = process.env.APP_PASSWORD ?? ''
  if (certa.length < 8) return 'Defina a variável APP_PASSWORD no servidor, com 8 caracteres ou mais.'

  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'local'
  const f = falhas.get(ip)
  if (f && f.n >= 5 && f.ate > Date.now()) return 'Muitas tentativas. Aguarde um minuto e tente de novo.'

  if (!igual(senha, certa)) {
    if (falhas.size > 10_000) falhas.clear()
    falhas.set(ip, { n: f && f.ate > Date.now() ? f.n + 1 : 1, ate: Date.now() + 60_000 })
    return 'Senha incorreta.'
  }
  falhas.delete(ip)
  const validade = String(Date.now() + DIAS * 864e5)
  ;(await cookies()).set('sessao', `${validade}.${await assinar(validade)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: h.get('x-forwarded-proto') === 'https', // o domínio provisório do Coolify é http
    maxAge: DIAS * 86400,
  })
}
