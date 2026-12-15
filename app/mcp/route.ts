import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { igual } from '@/lib/auth'
import { carregarConfig } from '@/lib/dados'
import { criarServidor } from '@/lib/mcp'

const erro = (status: number, message: string) =>
  Response.json({ jsonrpc: '2.0', id: null, error: { code: -32000, message } }, { status, headers: { Allow: 'POST' } })

// Sem sessão: cada pedido é independente e traz o token.
export async function POST(req: Request) {
  const { token, ferramentas_off } = await carregarConfig()
  if (!igual(req.headers.get('authorization') ?? '', `Bearer ${token}`)) return erro(401, 'Token de acesso inválido.')
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await criarServidor(ferramentas_off).connect(transporte)
  return transporte.handleRequest(req)
}

export const GET = () => erro(405, 'Use POST.')
export const DELETE = GET
