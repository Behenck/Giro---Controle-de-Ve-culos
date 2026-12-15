import Link from 'next/link'
import { Cabecalho } from '@/components/cabecalho'
import { Linha } from '@/components/graficos'
import { Icone } from '@/components/icone'
import { brl, dataBR, faltam, fmt, kml, mediaGeral, plural, quantidade, soma, somarDias, somarMeses } from '@/lib/calc'
import { contexto } from '@/lib/dados'

const PERIODOS = { '10': '10 tanques', '6m': '6 meses', '1a': '1 ano' }

export default async function Painel({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { frota, atual, hoje } = await contexto()
  const p = ((await searchParams).p ?? '10') as keyof typeof PERIODOS
  const ab = atual.abastecimentos
  const ultimo = ab.at(-1)
  const comMedia = ab.filter((a) => a.media != null)
  const recentes = ab.filter((a) => a.data > somarDias(hoje, -30))
  const serie = p === '6m' || p === '1a' ? comMedia.filter((a) => a.data >= somarMeses(hoje, p === '6m' ? -6 : -12)) : comMedia.slice(-10)
  const proximo = atual.lembretes.find((l) => l.status !== 'vencido') ?? atual.lembretes[0]

  const ano = hoje.slice(0, 4)
  const comb = soma(ab.filter((a) => a.data.startsWith(ano)), (a) => a.total)
  const manu = soma(atual.servicos.filter((s) => s.data.startsWith(ano)), (s) => s.valor)
  const pct = comb + manu ? Math.round((comb / (comb + manu)) * 100) : 0

  return (
    <main>
      <Cabecalho titulo="Painel" sub={`${atual.nome} · ${fmt(atual.odo)} km no odômetro`} frota={frota} atual={atual}>
        <Link className="btn btn-p" href="/abastecer"><Icone n="mais" />Novo abastecimento</Link>
      </Cabecalho>

      <section className="grade resumo" aria-label="Resumo">
        <div className="card kpi acc">
          <p className="lbl">Média geral</p>
          <p className="num">{atual.media ? <>{fmt(atual.media, 1)} <small>km/l</small></> : '—'}</p>
          <p className="lbl">{comMedia.length ? `Último tanque: ${kml(comMedia.at(-1)!.media)}` : 'Aparece no 2º tanque cheio'}</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Custo por km</p>
          <p className="num">{atual.media && ultimo ? brl(ultimo.preco / atual.media) : '—'}</p>
          <p className="lbl">{ultimo ? `${ultimo.combustivel} a ${brl(ultimo.preco)} no último tanque` : 'Sem abastecimentos'}</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Combustível · 30 dias</p>
          <p className="num">{brl(soma(recentes, (a) => a.total))}</p>
          <p className="lbl">{plural(recentes.length, 'abastecimento', 'abastecimentos')} · {fmt(soma(recentes, (a) => a.litros), 1)} L</p>
        </div>
        <div className="card kpi">
          <p className="lbl">{proximo?.status === 'vencido' ? 'Serviço vencido há' : 'Próximo serviço em'}</p>
          <p className="num">{proximo ? <>{quantidade(proximo).split(' ')[0]} <small>{quantidade(proximo).split(' ')[1]}</small></> : '—'}</p>
          <p className="lbl">{proximo ? `${proximo.nome} ${proximo.alvo}` : 'Nenhum lembrete cadastrado'}</p>
        </div>
      </section>

      <div className="linha">
        <section className="card g2">
          <div className="topo">
            <div>
              <h2>Consumo por abastecimento</h2>
              <p className="lbl">km/l · {p === '6m' ? 'últimos 6 meses' : p === '1a' ? 'último ano' : 'últimos 10 tanques cheios'}</p>
            </div>
            <div className="segs" role="group" aria-label="Período">
              {Object.entries(PERIODOS).map(([k, nome]) => (
                <Link key={k} href={k === '10' ? '/' : `/?p=${k}`} scroll={false} className={`seg ${k === p ? 'on' : ''}`} aria-current={k === p ? 'true' : undefined}>{nome}</Link>
              ))}
            </div>
          </div>
          {serie.length ? (
            <Linha
              casas={1}
              media={mediaGeral(serie)!}
              rotulo={kml(serie.at(-1)!.media)}
              descricao={`Consumo em km/l nos últimos ${serie.length} tanques cheios: de ${fmt(serie[0].media!, 1)} a ${fmt(serie.at(-1)!.media!, 1)}, com média de ${fmt(mediaGeral(serie)!, 1)}.`}
              pontos={serie.map((a) => ({ x: dataBR(a.data).slice(0, 5), y: a.media!, dica: `${dataBR(a.data)} · ${kml(a.media)}\n${fmt(a.km!)} km com ${fmt(a.gasto!, 1)} L` }))}
            />
          ) : (
            <p className="vazio">{comMedia.length ? 'Nenhum tanque cheio nesse período.' : 'O gráfico começa no segundo tanque cheio lançado.'}</p>
          )}
        </section>

        <section className="card g1">
          <div className="topo">
            <h2>Próximos serviços</h2>
            <Link className="btn btn-t" href="/manutencao">Ver todos</Link>
          </div>
          {/* Vencidos primeiro, para não sumirem no fim da lista. */}
          {atual.lembretes.slice(0, 5).map((l) => (
            <div className="pilha" key={l.id}>
              <div className="par">
                <p style={{ fontWeight: 500 }}>{l.nome}</p>
                <p className={l.status === 'vencido' ? 'lbl bad-t' : 'lbl'}>{faltam(l)}</p>
              </div>
              <div className="bar"><span className={l.status === 'ok' ? 'neutro' : l.status} style={{ width: `${Math.min(Math.max(l.uso, 0), 1) * 100}%` }} /></div>
            </div>
          ))}
          {!atual.lembretes.length && <p className="vazio">Crie lembretes de óleo, pneus e filtros em Manutenção.</p>}
        </section>
      </div>

      <div className="linha">
        <section className="card g2" style={{ gap: 8 }}>
          <div className="topo">
            <h2>Abastecimentos recentes</h2>
            <Link className="btn btn-t" href="/abastecimentos">Ver todos</Link>
          </div>
          {ab.length ? (
            <div className="rola">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    {['Odômetro', 'Litros', 'R$/L', 'Total', 'Média'].map((c) => <th key={c} scope="col" className="r">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {ab.slice(-5).reverse().map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{dataBR(a.data)}</th>
                      <td className="r">{fmt(a.odometro)} km</td>
                      <td className="r">{fmt(a.litros, 1)}</td>
                      <td className="r">{fmt(a.preco, 2)}</td>
                      <td className="r">{brl(a.total)}</td>
                      <td className="r b">{kml(a.media)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="vazio">Nenhum abastecimento ainda.</p>
          )}
        </section>

        <section className="card g1">
          <div>
            <h2>Gastos em {ano}</h2>
            <p className="lbl">Combustível e manutenção · {atual.nome}</p>
          </div>
          <p className="num m">{brl(comb + manu)}</p>
          {comb + manu > 0 && (
            <div className="duo" role="img" aria-label={`Combustível ${pct}%, manutenção ${100 - pct}%`}>
              {comb > 0 && <span style={{ flex: comb }} />}
              {manu > 0 && <span style={{ flex: manu, background: 'var(--muted)' }} />}
            </div>
          )}
          <div className="pilha" style={{ gap: 12 }}>
            <div className="par"><p><i className="ponto" style={{ background: 'var(--accent)' }} />Combustível</p><p className="forte">{brl(comb)}</p><p className="lbl pct">{pct}%</p></div>
            <div className="par"><p><i className="ponto" style={{ background: 'var(--muted)' }} />Manutenção</p><p className="forte">{brl(manu)}</p><p className="lbl pct">{comb + manu ? 100 - pct : 0}%</p></div>
          </div>
          <Link className="btn btn-s fim" href="/relatorios">Abrir relatório completo</Link>
        </section>
      </div>
    </main>
  )
}
