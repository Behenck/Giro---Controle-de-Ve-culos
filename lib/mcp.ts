import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { brl, CATEGORIAS, COMBUSTIVEIS, dataBR, faltam, fmt, hoje, kml, mediaGeral, plural, soma } from './calc'
import { carregarFrota, Erro, mensagem, salvarAbastecimento, salvarServico, type Veiculo } from './dados'
import { FERRAMENTAS } from './ferramentas'

const simples = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** Acha pelo nome (ou parte dele), pelo tipo ou pela placa. Na dúvida, pergunta em vez de adivinhar. */
function achar<T>(itens: T[], busca: string | undefined, textos: (x: T) => string[], oque: string, nome: (x: T) => string) {
  const b = simples(busca ?? '')
  const exatos = itens.filter((x) => textos(x).some((t) => simples(t) === b))
  const r = !b ? itens : exatos.length ? exatos : itens.filter((x) => textos(x).some((t) => simples(t).includes(b)))
  if (r.length === 1) return r[0]
  const nomes = (r.length ? r : itens).map(nome).join(', ')
  throw new Erro(`${r.length ? `Qual ${oque}?` : `Não achei ${oque} "${busca}".`} Opções: ${nomes || 'nenhum cadastrado'}.`)
}
const acharVeiculo = (frota: Veiculo[], busca?: string) =>
  achar(frota, busca, (v) => [v.nome, v.tipo, v.placa ?? ''].filter(Boolean), 'veículo', (v) => v.nome)

const veiculo = z.string().optional().describe('Nome, placa ou tipo (carro/moto). Opcional se houver só um veículo.')
const odometro = z.number().int().positive()
const dia = z.iso.date()
const periodo = {
  de: dia.optional().describe('Data inicial, AAAA-MM-DD'),
  ate: dia.optional().describe('Data final, AAAA-MM-DD'),
}

const proximo = (v: Veiculo) => {
  const l = v.lembretes[0]
  return l ? ` Serviço mais próximo: ${l.nome} (${faltam(l)}).` : ''
}

export function criarServidor(desativadas: string[]) {
  const servidor = new McpServer(
    { name: 'veiculos', version: '1.0.0' },
    {
      instructions: `Controle de veículos pessoais: abastecimentos, médias e manutenção. Hoje é ${hoje()} (horário de Brasília). Valores em reais, distâncias em km. Antes de gravar, confirme com a pessoa qualquer dado que não tenha sido informado.`,
    },
  )

  function ferramenta<S extends z.ZodRawShape>(
    nome: (typeof FERRAMENTAS)[number]['nome'],
    entrada: S,
    fn: (a: z.infer<z.ZodObject<S>>) => Promise<string>,
  ) {
    if (desativadas.includes(nome)) return
    const f = FERRAMENTAS.find((x) => x.nome === nome)!
    servidor.registerTool(
      nome,
      {
        description: f.desc,
        inputSchema: z.object(entrada),
        annotations: { readOnlyHint: !f.escrita, destructiveHint: false, openWorldHint: false },
      },
      (async (a: z.infer<z.ZodObject<S>>) => {
        try {
          return { content: [{ type: 'text', text: await fn(a) }] }
        } catch (e) {
          return { isError: true, content: [{ type: 'text', text: mensagem(e) }] }
        }
      }) as never,
    )
  }

  ferramenta('listar_veiculos', {}, async () => {
    const frota = await carregarFrota()
    return (
      frota
        .map((v) => `${v.nome} (${v.tipo}${v.placa ? `, placa ${v.placa}` : ''}): ${fmt(v.odo)} km no odômetro, média ${kml(v.media)}.`)
        .join('\n') || 'Nenhum veículo cadastrado.'
    )
  })

  ferramenta(
    'registrar_abastecimento',
    {
      veiculo,
      litros: z.number().positive(),
      preco_litro: z.number().positive().describe('Preço por litro em reais'),
      odometro: odometro.describe('Odômetro no momento do abastecimento, em km'),
      combustivel: z.enum(COMBUSTIVEIS).default('Gasolina'),
      tanque_cheio: z.boolean().default(true).describe('Falso se não encheu o tanque'),
      data: dia.optional().describe('AAAA-MM-DD; padrão: hoje'),
    },
    async (a) => {
      const v = acharVeiculo(await carregarFrota(), a.veiculo)
      const id = await salvarAbastecimento({
        veiculo_id: v.id,
        data: a.data ?? hoje(),
        odometro: a.odometro,
        litros: a.litros,
        preco: a.preco_litro,
        combustivel: a.combustivel,
        tanque_cheio: a.tanque_cheio,
      })
      const novo = (await carregarFrota()).find((x) => x.id === v.id)!
      const r = novo.abastecimentos.find((x) => x.id === id)!
      return `Registrado para ${v.nome} em ${dataBR(r.data)}: ${brl(r.total)}. ${
        r.media ? `Esse tanque fez ${kml(r.media)} em ${fmt(r.km!)} km.` : 'Ainda sem média: ela precisa de dois tanques cheios.'
      }${proximo(novo)}`
    },
  )

  ferramenta('consultar_media', { veiculo, combustivel: z.enum(COMBUSTIVEIS).optional(), ...periodo }, async (a) => {
    const frota = await carregarFrota()
    return (a.veiculo ? [acharVeiculo(frota, a.veiculo)] : frota)
      .map((v) => {
        const l = v.abastecimentos.filter(
          (x) =>
            x.media != null &&
            x.data >= (a.de ?? '') &&
            x.data <= (a.ate ?? '9') &&
            (!a.combustivel || x.queimou === a.combustivel),
        )
        return l.length
          ? `${v.nome}: ${kml(mediaGeral(l))} em ${plural(l.length, 'tanque', 'tanques')} (${fmt(soma(l, (x) => x.km!))} km). Último: ${kml(l.at(-1)!.media)}.`
          : `${v.nome}: sem média para esse filtro.`
      })
      .join('\n')
  })

  ferramenta(
    'registrar_manutencao',
    {
      veiculo,
      descricao: z.string().describe('O que foi feito, ex.: Troca de óleo 5W-30 e filtro'),
      categoria: z.enum(CATEGORIAS),
      valor: z.number().min(0).describe('Valor pago em reais'),
      odometro: odometro.optional(),
      data: dia.optional().describe('AAAA-MM-DD; padrão: hoje'),
      local: z.string().optional(),
      lembrete: z.string().optional().describe('Nome do lembrete que este serviço conclui, como aparece em proximas_manutencoes'),
    },
    async (a) => {
      const v = acharVeiculo(await carregarFrota(), a.veiculo)
      const l = a.lembrete ? achar(v.lembretes, a.lembrete, (x) => [x.nome], 'lembrete', (x) => x.nome) : null
      await salvarServico({
        veiculo_id: v.id,
        lembrete_id: l?.id ?? null,
        data: a.data ?? hoje(),
        descricao: a.descricao,
        categoria: a.categoria,
        odometro: a.odometro ?? null,
        local: a.local ?? null,
        valor: a.valor,
      })
      const novo = (await carregarFrota()).find((x) => x.id === v.id)!
      const feito = novo.lembretes.find((x) => x.id === l?.id)
      return `Registrado para ${v.nome}: ${a.descricao}, ${brl(a.valor)}.${feito ? ` Próximo "${feito.nome}" ${feito.alvo}.` : ''}`
    },
  )

  ferramenta('proximas_manutencoes', { veiculo }, async (a) => {
    const frota = await carregarFrota()
    const rotulo = { ok: 'em dia', breve: 'em breve', vencido: 'vencido' }
    return (a.veiculo ? [acharVeiculo(frota, a.veiculo)] : frota)
      .map(
        (v) =>
          `${v.nome}:\n${v.lembretes.map((l) => `- ${l.nome}: ${faltam(l)} (${rotulo[l.status]}, previsto ${l.alvo})`).join('\n') || '- nenhum lembrete cadastrado'}`,
      )
      .join('\n\n')
  })

  ferramenta('resumo_de_gastos', { veiculo, ...periodo }, async (a) => {
    const frota = await carregarFrota()
    const de = a.de ?? hoje().slice(0, 8) + '01'
    const ate = a.ate ?? hoje()
    const dentro = (x: { data: string }) => x.data >= de && x.data <= ate
    return (
      `De ${dataBR(de)} a ${dataBR(ate)}:\n` +
      (a.veiculo ? [acharVeiculo(frota, a.veiculo)] : frota)
        .map((v) => {
          const ab = v.abastecimentos.filter(dentro)
          const se = v.servicos.filter(dentro)
          const c = soma(ab, (x) => x.total)
          const m = soma(se, (x) => x.valor)
          return `${v.nome}: ${brl(c + m)} no total. Combustível ${brl(c)} em ${plural(ab.length, 'abastecimento', 'abastecimentos')} (${fmt(soma(ab, (x) => x.litros), 1)} L, média ${kml(mediaGeral(ab))}). Manutenção ${brl(m)} em ${plural(se.length, 'serviço', 'serviços')}.`
        })
        .join('\n')
    )
  })

  return servidor
}
