import { notFound } from 'next/navigation'
import { dataBR, hoje } from '@/lib/calc'
import { contexto } from '@/lib/dados'

// Formato do Excel em português: ponto e vírgula, vírgula decimal e BOM.
const n = (x: number | null, casas = 0) => (x == null ? '' : x.toFixed(casas).replace('.', ','))
// Texto que começa com = + - @ viraria fórmula na planilha.
const celula = (c: string) => `"${(/^[=+\-@\t\r]/.test(c) ? "'" + c : c).replaceAll('"', '""')}"`

export async function GET(_: Request, { params }: { params: Promise<{ tipo: string }> }) {
  const { atual } = await contexto()
  const { tipo } = await params
  let linhas: string[][]
  if (tipo === 'abastecimentos')
    linhas = [
      ['Data', 'Odômetro', 'Litros', 'Preço por litro', 'Total', 'Combustível', 'Tanque cheio', 'Média (km/l)'],
      ...atual.abastecimentos
        .toReversed()
        .map((a) => [dataBR(a.data), n(a.odometro), n(a.litros, 3), n(a.preco, 3), n(a.total, 2), a.combustivel, a.tanque_cheio ? 'Sim' : 'Não', n(a.media, 2)]),
    ]
  else if (tipo === 'servicos')
    linhas = [
      ['Data', 'Serviço', 'Categoria', 'Odômetro', 'Local', 'Valor'],
      ...atual.servicos.map((s) => [dataBR(s.data), s.descricao, s.categoria, n(s.odometro), s.local ?? '', n(s.valor, 2)]),
    ]
  else notFound()

  const arquivo = `${tipo}-${atual.nome.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}-${hoje()}.csv`
  return new Response('﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${arquivo}"` },
  })
}
