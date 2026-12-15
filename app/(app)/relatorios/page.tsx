import Link from 'next/link'
import { Cabecalho } from '@/components/cabecalho'
import { Barras, Linha, TabelaMeses } from '@/components/graficos'
import { brl, COMBUSTIVEIS, dataBR, fmt, kml, kmRodados, mediaGeral, plural, soma } from '@/lib/calc'
import { contexto, type Veiculo } from '@/lib/dados'

export const metadata = { title: 'Relatórios' }

function resumo(v: Veiculo, ano: string) {
  const ab = v.abastecimentos.filter((a) => a.data.startsWith(ano))
  const se = v.servicos.filter((s) => s.data.startsWith(ano))
  const comb = soma(ab, (a) => a.total)
  const manu = soma(se, (s) => s.valor)
  const km = kmRodados(v.leituras, `${ano}-01-01`, `${ano}-12-31`)
  return { ab, se, comb, manu, total: comb + manu, km, porKm: km ? (comb + manu) / km : null, media: mediaGeral(ab) }
}

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const { frota, atual, hoje } = await contexto()
  const anos = [...new Set([hoje.slice(0, 4), ...[...atual.abastecimentos, ...atual.servicos].map((x) => x.data.slice(0, 4))])].sort().reverse()
  const pedido = (await searchParams).ano
  const ano = anos.find((a) => a === pedido) ?? anos[0]
  const r = resumo(atual, ano)

  const meses = Array.from({ length: 12 }, (_, i) => {
    const m = `${ano}-${String(i + 1).padStart(2, '0')}`
    return {
      combustivel: soma(r.ab.filter((a) => a.data.startsWith(m)), (a) => a.total),
      manutencao: soma(r.se.filter((s) => s.data.startsWith(m)), (s) => s.valor),
    }
  })

  const porComb = COMBUSTIVEIS.map((c) => {
    const l = r.ab.filter((a) => a.combustivel === c)
    const litros = soma(l, (a) => a.litros)
    const media = mediaGeral(r.ab.filter((a) => a.queimou === c))
    const preco = soma(l, (a) => a.total) / litros
    return { c, n: l.length, litros, preco, media, total: soma(l, (a) => a.total) }
  }).filter((x) => x.n)
  const principal = porComb.toSorted((a, b) => b.n - a.n)[0]
  const precos = principal ? r.ab.filter((a) => a.combustivel === principal.c) : []

  return (
    <main>
      <Cabecalho titulo="Relatórios" sub={`${atual.nome} em ${ano}`} frota={frota} atual={atual}>
        {anos.length > 1 && (
          <div className="segs" role="group" aria-label="Ano">
            {anos.slice(0, 4).reverse().map((a) => (
              <Link key={a} href={`/relatorios?ano=${a}`} className={`seg ${a === ano ? 'on' : ''}`} aria-current={a === ano ? 'true' : undefined}>{a}</Link>
            ))}
          </div>
        )}
      </Cabecalho>

      <section className="grade resumo" aria-label="Resumo do ano">
        <div className="card kpi acc">
          <p className="lbl">Gasto total</p>
          <p className="num">{brl(r.total)}</p>
          <p className="lbl">{plural(r.ab.length, 'abastecimento', 'abastecimentos')} e {plural(r.se.length, 'serviço', 'serviços')}</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Km rodados</p>
          <p className="num">{fmt(r.km)} <small>km</small></p>
          <p className="lbl">Pelas leituras do odômetro</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Custo total por km</p>
          <p className="num">{r.porKm ? brl(r.porKm) : '—'}</p>
          <p className="lbl">Combustível e manutenção</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Média no ano</p>
          <p className="num">{r.media ? <>{fmt(r.media, 1)} <small>km/l</small></> : '—'}</p>
          <p className="lbl">{fmt(soma(r.ab, (a) => a.litros), 1)} litros</p>
        </div>
      </section>

      <section className="card">
        <div className="topo">
          <div>
            <h2>Gastos por mês</h2>
            <p className="lbl">R$ · {ano}</p>
          </div>
          <div className="legenda">
            <span><i className="ponto" style={{ background: 'var(--accent)' }} />Combustível</span>
            <span><i className="ponto" style={{ background: 'var(--muted)' }} />Manutenção</span>
          </div>
        </div>
        {r.total ? (
          <>
            <Barras meses={meses} ano={Number(ano)} />
            <details>
              <summary>Ver em tabela</summary>
              <TabelaMeses meses={meses} />
            </details>
          </>
        ) : (
          <p className="vazio">Nenhum gasto lançado em {ano}.</p>
        )}
      </section>

      {principal && (
        <div className="linha">
          <section className="card g2">
            <div>
              <h2>Preço do litro</h2>
              <p className="lbl">R$ por litro · {principal.c}</p>
            </div>
            <Linha
              casas={2}
              media={principal.preco}
              rotulo={brl(precos.at(-1)!.preco)}
              descricao={`Preço pago por litro de ${principal.c} em ${ano}: de ${brl(precos[0].preco)} a ${brl(precos.at(-1)!.preco)}, com média de ${brl(principal.preco)}.`}
              pontos={precos.map((a) => ({ x: dataBR(a.data).slice(0, 5), y: a.preco, dica: `${dataBR(a.data)} · ${brl(a.preco)}\n${fmt(a.litros, 1)} L, ${brl(a.total)}` }))}
            />
          </section>
          <section className="card g1" style={{ gap: 8 }}>
            <div>
              <h2>Por combustível</h2>
              <p className="lbl">Quanto cada um rende e custa</p>
            </div>
            <div className="rola">
              <table className="t">
                <thead><tr><th scope="col">Tipo</th><th scope="col" className="r">R$/L</th><th scope="col" className="r">Média</th><th scope="col" className="r">R$/km</th></tr></thead>
                <tbody>
                  {porComb.map((x) => (
                    <tr key={x.c}>
                      <th scope="row">{x.c}</th>
                      <td className="r">{fmt(x.preco, 2)}</td>
                      <td className="r">{kml(x.media)}</td>
                      <td className="r b">{x.media ? fmt(x.preco / x.media, 2) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {frota.length > 1 && (
        <section className="card" style={{ gap: 8 }}>
          <div>
            <h2>Comparativo entre veículos</h2>
            <p className="lbl">{ano}</p>
          </div>
          <div className="rola">
            <table className="t">
              <thead>
                <tr><th scope="col">Veículo</th>{['Km rodados', 'Média', 'Combustível', 'Manutenção', 'Total', 'R$/km'].map((c) => <th key={c} scope="col" className="r">{c}</th>)}</tr>
              </thead>
              <tbody>
                {frota.map((v) => {
                  const x = resumo(v, ano)
                  return (
                    <tr key={v.id}>
                      <th scope="row" style={{ fontWeight: 500 }}>{v.nome}</th>
                      <td className="r">{fmt(x.km)} km</td>
                      <td className="r">{kml(x.media)}</td>
                      <td className="r">{brl(x.comb)}</td>
                      <td className="r">{brl(x.manu)}</td>
                      <td className="r b">{brl(x.total)}</td>
                      <td className="r">{x.porKm ? fmt(x.porKm, 2) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th><td /><td />
                  {(['comb', 'manu', 'total'] as const).map((k) => <td key={k} className="r">{brl(soma(frota, (v) => resumo(v, ano)[k]))}</td>)}
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </main>
  )
}
