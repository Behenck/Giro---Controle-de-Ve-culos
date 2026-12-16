import { headers } from 'next/headers'
import { alternarFerramenta, gerarToken } from '@/app/actions'
import { Cabecalho } from '@/components/cabecalho'
import { Copiar, Modal, TestarConexao } from '@/components/cliente'
import { Icone } from '@/components/icone'
import { carregarConfig, contexto } from '@/lib/dados'
import { FERRAMENTAS } from '@/lib/ferramentas'

export const metadata = { title: 'Integração com IA' }

const config = (url: string, token: string) =>
  JSON.stringify({ mcpServers: { veiculos: { type: 'http', url, headers: { Authorization: `Bearer ${token}` } } } }, null, 2)

export default async function Integracao() {
  await contexto()
  const { token, ferramentas_off } = await carregarConfig()
  const h = await headers()
  const url = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host')}/mcp`
  const ativas = FERRAMENTAS.filter((f) => !ferramentas_off.includes(f.nome)).length

  return (
    <main>
      <Cabecalho titulo="Integração com IA" sub="Conecte seu assistente por MCP e registre abastecimentos só conversando." />
      <div className="linha">
        <section className="card" style={{ flex: '1 1 440px' }}>
          <div className="topo">
            <h2>Servidor MCP</h2>
            {ativas ? <span className="chip ok"><Icone n="ok" />Ativo</span> : <span className="chip breve"><Icone n="breve" />Sem ferramentas</span>}
          </div>
          <div className="pilha" style={{ gap: 6 }}>
            <p className="lbl">URL do servidor</p>
            <div className="topo" style={{ gap: 8 }}><div className="field mono">{url}</div><Copiar texto={url} /></div>
          </div>
          <div className="pilha" style={{ gap: 6 }}>
            <p className="lbl">Token de acesso</p>
            <div className="topo" style={{ gap: 8 }}>
              <div className="field mono">••••••••••••••••••••••••</div>
              <Copiar texto={token} />
              <Modal classe="btn btn-t" gatilho="Gerar novo" titulo="Gerar novo token?" acao={gerarToken} botao="Gerar novo token">
                <p className="lbl">O token atual para de funcionar na hora. Você vai precisar colar o novo em cada assistente conectado.</p>
              </Modal>
            </div>
          </div>
          <div className="pilha" style={{ gap: 6 }}>
            <p className="lbl">Configuração para o assistente</p>
            <pre className="code">{config(url, '[SEU-TOKEN]')}</pre>
          </div>
          <div className="fim" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <TestarConexao token={token} />
            <Copiar texto={config(url, token)}>Copiar configuração</Copiar>
          </div>
        </section>

        <section className="card" style={{ flex: '1 1 380px', gap: 14 }}>
          <div>
            <h2>Exemplo de conversa</h2>
            <p className="lbl">O assistente usa as ferramentas abaixo para ler e gravar seus dados.</p>
          </div>
          <p className="msg me">Abasteci o Onix: 37,5 litros a R$ 5,89, odômetro em 49.218.</p>
          <span className="chip ok mono" style={{ fontSize: 12 }}><Icone n="ok" />registrar_abastecimento</span>
          <p className="msg ia">Registrado. Esse tanque fez <strong>13,0 km/l</strong> e custou R$ 220,88. Faltam 782 km para a troca de óleo.</p>
          <p className="msg me">Quanto gastei com a moto este mês?</p>
          <span className="chip ok mono" style={{ fontSize: 12 }}><Icone n="ok" />resumo_de_gastos</span>
          <p className="msg ia">R$ 84,82 em 2 abastecimentos da CB 300F (14,4 L), com média de 31,4 km/l.</p>
        </section>
      </div>

      <section className="card" style={{ gap: 8 }}>
        <div>
          <h2>Ferramentas disponíveis para a IA</h2>
          <p className="lbl">Desative o que o assistente não deve acessar.</p>
        </div>
        <div className="rola">
          <table className="t ferr">
            <thead><tr><th scope="col">Ferramenta</th><th scope="col">O que faz</th><th scope="col">Permissão</th><th scope="col" className="r">Ativa</th></tr></thead>
            <tbody>
              {FERRAMENTAS.map((f) => {
                const on = !ferramentas_off.includes(f.nome)
                return (
                  <tr key={f.nome}>
                    <th scope="row" className="mono">{f.nome}</th>
                    <td style={{ whiteSpace: 'normal', minWidth: 220 }}>{f.desc}</td>
                    <td><span className={`chip ${f.escrita ? 'acc' : ''}`}>{f.escrita ? 'Escrita' : 'Leitura'}</span></td>
                    <td className="r">
                      <form action={alternarFerramenta.bind(null, f.nome, !on)}>
                        <button className="sw-b" role="switch" aria-checked={on} aria-label={f.nome}><span className={`sw ${on ? 'on' : ''}`} /></button>
                      </form>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
