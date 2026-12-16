import Link from 'next/link'
import { salvarLembrete, salvarServico } from '@/app/actions'
import { Cabecalho, Reais } from '@/components/cabecalho'
import { CamposLembrete, CamposServico } from '@/components/campos'
import { Excluir, Modal } from '@/components/cliente'
import { Icone } from '@/components/icone'
import { brl, CATEGORIAS, dataBR, fmt, plural, quantidade, soma } from '@/lib/calc'
import { contexto } from '@/lib/dados'

export const metadata = { title: 'Manutenção' }
const STATUS = { ok: 'Em dia', breve: 'Em breve', vencido: 'Vencido' }

export default async function Manutencao({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { frota, atual, hoje } = await contexto()
  const { cat } = await searchParams
  const ano = hoje.slice(0, 4)
  const doAno = atual.servicos.filter((s) => s.data.startsWith(ano))
  const lista = atual.servicos.filter((s) => !cat || s.categoria === cat)
  const total = soma(doAno, (s) => s.valor)
  const grupos = CATEGORIAS.map((c) => ({ c, v: soma(doAno.filter((s) => s.categoria === c), (s) => s.valor) }))
    .filter((g) => g.v)
    .sort((a, b) => b.v - a.v)
  // Só o necessário vai para o navegador dentro dos formulários.
  const v = { id: atual.id, odo: atual.odo, lembretes: atual.lembretes.map(({ id, nome }) => ({ id, nome })) }

  return (
    <main>
      <Cabecalho titulo="Manutenção" sub={`${atual.nome} · ${fmt(atual.odo)} km no odômetro`} frota={frota} atual={atual}>
        <Modal classe="btn btn-s" gatilho="Novo lembrete" titulo="Novo lembrete" acao={salvarLembrete}>
          <CamposLembrete v={v} hoje={hoje} />
        </Modal>
        <Modal classe="btn btn-p" gatilho={<><Icone n="mais" />Registrar serviço</>} titulo="Registrar serviço" acao={salvarServico}>
          <CamposServico v={v} hoje={hoje} />
        </Modal>
      </Cabecalho>

      {atual.lembretes.length ? (
        <section className="grade" aria-label="Lembretes">
          {atual.lembretes.map((l) => (
            <article className="card" style={{ gap: 12 }} key={l.id}>
              <div className="topo" style={{ flexWrap: 'nowrap', margin: '-8px -10px -8px 0' }}>
                <div><span className={`chip ${l.status}`}><Icone n={l.status} />{STATUS[l.status]}</span></div>
                <Modal
                  classe="btn btn-t i"
                  rotulo={`Editar lembrete ${l.nome}`}
                  gatilho={<Icone n="lapis" />}
                  titulo="Editar lembrete"
                  acao={salvarLembrete}
                  apagar={<Excluir tabela="lembrete" id={l.id} texto="Excluir lembrete" />}
                >
                  <CamposLembrete v={v} l={l} hoje={hoje} />
                </Modal>
              </div>
              <h3>{l.nome}</h3>
              <p className="num p">{quantidade(l)} <small>{l.status === 'vencido' ? (l.un === 'km' ? 'além do prazo' : 'de atraso') : 'restantes'}</small></p>
              <div className="bar"><span className={l.status} style={{ width: `${Math.min(Math.max(l.uso, 0), 1) * 100}%` }} /></div>
              <p className="lbl">
                A cada {[l.intervalo_km && `${fmt(l.intervalo_km)} km`, l.intervalo_meses && plural(l.intervalo_meses, 'mês', 'meses')].filter(Boolean).join(' ou ')}
                {' · feito '}
                {[l.intervalo_km && `aos ${fmt(l.ultimo_km)} km`, l.intervalo_meses && `em ${dataBR(l.ultima_data)}`].filter(Boolean).join(', ')}
              </p>
              <div className="fim" style={{ margin: 'auto 0 -6px -10px' }}>
                <Modal classe="btn btn-t" gatilho="Marcar como feito" titulo={l.nome} acao={salvarServico} botao="Marcar como feito">
                  <CamposServico v={v} lembrete={l} hoje={hoje} />
                </Modal>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <p className="card vazio">Nenhum lembrete ainda. Use “Novo lembrete” para ser avisado de óleo, pneus e filtros por km ou por tempo.</p>
      )}

      <div className="linha">
        <section className="card g2" style={{ gap: 12, flex: '3 1 560px' }}>
          <div className="topo">
            <h2>Histórico de serviços</h2>
            <div className="segs" role="group" aria-label="Filtrar por categoria">
              {[undefined, ...CATEGORIAS].map((c) => (
                <Link key={c ?? 'Todos'} href={c ? `/manutencao?cat=${encodeURIComponent(c)}` : '/manutencao'} scroll={false} className={`seg ${c === cat ? 'on' : ''}`} aria-current={c === cat ? 'true' : undefined}>{c ?? 'Todos'}</Link>
              ))}
            </div>
          </div>
          {lista.length ? (
            <div className="rola">
              <table className="t justa">
                <thead>
                  <tr>
                    <th scope="col">Data</th><th scope="col">Serviço</th><th scope="col">Categoria</th>
                    <th scope="col" className="r">Odômetro</th><th scope="col">Local</th><th scope="col" className="r">Valor</th>
                    <th scope="col" className="ac" aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {lista.map((s) => (
                    <tr key={s.id}>
                      <td>{dataBR(s.data)}</td>
                      <th scope="row" className="q">{s.descricao}</th>
                      <td><span className="chip">{s.categoria}</span></td>
                      <td className="r">{s.odometro ? `${fmt(s.odometro)} km` : '—'}</td>
                      <td>{s.local ?? '—'}</td>
                      <td className="r">{brl(s.valor)}</td>
                      <td className="ac">
                        <Modal
                          classe="btn btn-t i"
                          rotulo={`Editar ${s.descricao}`}
                          gatilho={<Icone n="lapis" />}
                          titulo="Editar serviço"
                          acao={salvarServico}
                          apagar={<Excluir tabela="servico" id={s.id} texto="Excluir serviço" />}
                        >
                          <CamposServico v={v} s={s} hoje={hoje} />
                        </Modal>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td /><th scope="row" colSpan={4}>Total em {ano}</th><td className="r">{brl(soma(lista.filter((s) => s.data.startsWith(ano)), (s) => s.valor))}</td><td /></tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="vazio">{cat ? 'Nenhum serviço nessa categoria.' : 'Nenhum serviço registrado ainda.'}</p>
          )}
        </section>

        <section className="card g1">
          <div>
            <h2>Gastos por categoria</h2>
            <p className="lbl">Manutenção em {ano} · {atual.nome}</p>
          </div>
          <p className="num m"><Reais v={total} /></p>
          {grupos.map((g) => (
            <div className="pilha" key={g.c}>
              <div className="par"><p>{g.c}</p><p className="forte">{brl(g.v)}</p><p className="lbl pct">{Math.round((g.v / total) * 100)}%</p></div>
              <div className="bar"><span style={{ width: `${(g.v / grupos[0].v) * 100}%` }} /></div>
            </div>
          ))}
          {atual.servicos.length > 0 && <a className="btn btn-s fim" href="/exportar/servicos" download>Exportar histórico</a>}
        </section>
      </div>
    </main>
  )
}
