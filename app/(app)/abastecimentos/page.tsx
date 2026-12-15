import Link from 'next/link'
import { Cabecalho } from '@/components/cabecalho'
import { Excluir } from '@/components/cliente'
import { Icone } from '@/components/icone'
import { brl, dataBR, fmt, kml, plural, soma } from '@/lib/calc'
import { contexto } from '@/lib/dados'

export const metadata = { title: 'Abastecimentos' }
const POR_PAGINA = 20

export default async function Abastecimentos({ searchParams }: { searchParams: Promise<{ pag?: string }> }) {
  const { frota, atual } = await contexto()
  const lista = atual.abastecimentos.toReversed()
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA))
  const pag = Math.min(Math.max(1, Math.trunc(Number((await searchParams).pag)) || 1), paginas)
  const litros = soma(lista, (a) => a.litros)
  const total = soma(lista, (a) => a.total)
  const medias = lista.filter((a) => a.media != null).sort((a, b) => b.media! - a.media!)

  return (
    <main>
      <Cabecalho titulo="Abastecimentos" sub={`${atual.nome} · ${plural(lista.length, 'lançamento', 'lançamentos')}`} frota={frota} atual={atual}>
        {lista.length > 0 && <a className="btn btn-s" href="/exportar/abastecimentos" download>Exportar</a>}
        <Link className="btn btn-p" href="/abastecer"><Icone n="mais" />Novo abastecimento</Link>
      </Cabecalho>

      <section className="grade resumo" aria-label="Resumo">
        <div className="card kpi">
          <p className="lbl">Total abastecido</p>
          <p className="num">{brl(total)}</p>
          <p className="lbl">{fmt(litros, 1)} litros</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Preço médio pago</p>
          <p className="num">{litros ? <>{brl(total / litros)} <small>/L</small></> : '—'}</p>
          <p className="lbl">{lista[0] ? `Último: ${brl(lista[0].preco)}` : 'Sem abastecimentos'}</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Melhor tanque</p>
          <p className="num">{medias.length ? <>{fmt(medias[0].media!, 1)} <small>km/l</small></> : '—'}</p>
          <p className="lbl">{medias.length ? `Em ${dataBR(medias[0].data)}` : 'Aparece no 2º tanque cheio'}</p>
        </div>
        <div className="card kpi">
          <p className="lbl">Pior tanque</p>
          <p className="num">{medias.length ? <>{fmt(medias.at(-1)!.media!, 1)} <small>km/l</small></> : '—'}</p>
          <p className="lbl">{medias.length ? `Em ${dataBR(medias.at(-1)!.data)}` : 'Aparece no 2º tanque cheio'}</p>
        </div>
      </section>

      <section className="card" style={{ gap: 8 }}>
        <h2>Histórico</h2>
        {lista.length ? (
          <div className="rola">
            <table className="t">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Combustível</th>
                  {['Odômetro', 'Trecho', 'Litros', 'R$/L', 'Total', 'Média'].map((c) => <th key={c} scope="col" className="r">{c}</th>)}
                  <th scope="col" className="ac" aria-label="Ações" />
                </tr>
              </thead>
              <tbody>
                {lista.slice((pag - 1) * POR_PAGINA, pag * POR_PAGINA).map((a) => (
                  <tr key={a.id}>
                    <th scope="row">{dataBR(a.data)}</th>
                    <td><span className="chip">{a.combustivel}</span></td>
                    <td className="r">{fmt(a.odometro)} km</td>
                    <td className="r">{a.km ? `${fmt(a.km)} km` : '—'}</td>
                    <td className="r">{fmt(a.litros, 1)}</td>
                    <td className="r">{fmt(a.preco, 2)}</td>
                    <td className="r">{brl(a.total)}</td>
                    <td className="r b">{a.tanque_cheio ? kml(a.media) : <span className="lbl">parcial</span>}</td>
                    <td className="ac">
                      <div>
                        <Link className="btn btn-t i" href={`/abastecer?id=${a.id}`} aria-label={`Editar abastecimento de ${dataBR(a.data)}`} title="Editar"><Icone n="lapis" /></Link>
                        <Excluir tabela="abastecimento" id={a.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="vazio">Nenhum abastecimento ainda. Encha o tanque e lance o primeiro para começar a contar a média.</p>
        )}
        {paginas > 1 && (
          <div className="topo">
            <p className="lbl">Página {pag} de {paginas}</p>
            {pag > 1 && <Link className="btn btn-s" href={`/abastecimentos?pag=${pag - 1}`}>Mais recentes</Link>}
            {pag < paginas && <Link className="btn btn-s" href={`/abastecimentos?pag=${pag + 1}`}>Mais antigos</Link>}
          </div>
        )}
      </section>
    </main>
  )
}
