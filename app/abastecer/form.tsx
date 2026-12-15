'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { salvarAbastecimento } from '@/app/actions'
import { Campo } from '@/components/campos'
import { BotaoTema } from '@/components/cliente'
import { Icone } from '@/components/icone'
import { type Abast, brl, COMBUSTIVEIS, comMedias, fmt, inteiro, num } from '@/lib/calc'

type V = { id: number; nome: string; odo: number; abastecimentos: Abast[] }

export function FormAbastecer({ frota, veiculo, inicial, hoje }: { frota: V[]; veiculo: number; inicial?: Abast; hoje: string }) {
  const router = useRouter()
  const [vid, setVid] = useState(veiculo)
  const [data, setData] = useState(inicial?.data ?? hoje)
  const [odo, setOdo] = useState(inicial ? fmt(inicial.odometro) : '')
  const [litros, setLitros] = useState(inicial ? String(inicial.litros).replace('.', ',') : '')
  const [preco, setPreco] = useState(inicial ? String(inicial.preco).replace('.', ',') : '')
  const [cheio, setCheio] = useState(inicial?.tanque_cheio ?? true)
  const v = frota.find((x) => x.id === vid)!
  const outros = v.abastecimentos.filter((a) => a.id !== inicial?.id)
  const ultimo = outros.at(-1)
  const [comb, setComb] = useState(inicial?.combustivel ?? ultimo?.combustivel ?? 'Gasolina')
  const [aviso, setAviso] = useState<{ ok?: boolean; texto: string }>()
  const [enviando, enviar] = useTransition()

  // A prévia usa a mesma conta do servidor, então vale também para parciais e datas antigas.
  const km = inteiro(odo)
  const l = num(litros)
  const p = num(preco)
  const previa =
    km > 0 && l > 0
      ? comMedias([...outros, { id: Infinity, data, odometro: km, litros: l, preco: p, total: l * p, combustivel: comb, tanque_cheio: cheio }]).find((a) => a.id === Infinity)
      : undefined
  const anterior = outros.filter((a) => a.data <= data && (a.data < data || a.odometro <= km)).at(-1)

  let nota = 'Preencha o odômetro e os litros.'
  if (!cheio) nota = 'Os litros entram na conta do próximo tanque cheio.'
  else if (previa?.media) nota = `${fmt(previa.km!)} km desde o último tanque cheio`
  else if (anterior && km <= anterior.odometro) nota = 'Informe um odômetro maior que o último registro.'
  else if (previa) nota = 'Este é o ponto de partida: a média aparece no próximo tanque cheio.'

  function salvar(outro: boolean) {
    const f = new FormData()
    const campos = { veiculo_id: vid, data, odometro: odo, litros, preco, combustivel: comb, ...(cheio && { tanque_cheio: 'on' }), ...(inicial && { id: inicial.id }) }
    for (const [k, x] of Object.entries(campos)) f.set(k, String(x))
    enviar(async () => {
      const erro = await salvarAbastecimento(f)
      if (erro) return setAviso({ texto: erro })
      if (!outro) return router.push(inicial ? '/abastecimentos' : '/')
      setOdo('')
      setLitros('')
      setAviso({ ok: true, texto: 'Abastecimento salvo. Pode lançar o próximo.' })
    })
  }

  return (
    <div className="abastecer">
      <header>
        <Link className="btn btn-t i" href={inicial ? '/abastecimentos' : '/'} aria-label="Voltar" style={{ marginLeft: -12, color: 'var(--accent-ink)' }}><Icone n="voltar" /></Link>
        <h1>{inicial ? 'Editar abastecimento' : 'Novo abastecimento'}</h1>
        <BotaoTema />
      </header>
      <form onSubmit={(e) => { e.preventDefault(); salvar(false) }}>
        {frota.length > 1 && (
          <div className="segs cheio" role="group" aria-label="Veículo">
            {frota.map((x) => (
              <button
                key={x.id}
                type="button"
                className={`seg ${x.id === vid ? 'on' : ''}`}
                aria-pressed={x.id === vid}
                onClick={() => {
                  setVid(x.id)
                  if (!inicial) setComb(x.abastecimentos.at(-1)?.combustivel ?? 'Gasolina')
                }}
              >
                {x.nome}
              </button>
            ))}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 12 }}>
          <Campo rotulo="Odômetro atual (km)" value={odo} onChange={(e) => setOdo(e.target.value)} inputMode="numeric" required autoFocus ajuda={`Último registro: ${fmt(v.odo)} km`} />
          <Campo rotulo="Data" type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} required />
          <Campo rotulo="Litros" value={litros} onChange={(e) => setLitros(e.target.value)} inputMode="decimal" required />
          <Campo rotulo="Preço por litro (R$)" value={preco} onChange={(e) => setPreco(e.target.value)} inputMode="decimal" required placeholder={ultimo && fmt(ultimo.preco, 2)} />
        </div>
        <fieldset>
          <legend className="lbl" style={{ padding: 0, marginBottom: 6 }}>Combustível</legend>
          <div className="opts">
            {COMBUSTIVEIS.map((c) => (
              <label className="opt" key={c}>
                <input type="radio" name="combustivel" checked={c === comb} onChange={() => setComb(c)} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="row-sw">
          <span><b style={{ fontWeight: 500 }}>Tanque cheio</b><span className="lbl" style={{ fontSize: 12 }}>Necessário para calcular a média</span></span>
          <input type="checkbox" role="switch" checked={cheio} onChange={(e) => setCheio(e.target.checked)} />
          <span className="sw" aria-hidden="true" />
        </label>
        <section className="card" aria-live="polite" style={{ gap: 10, padding: 16 }}>
          <div className="par">
            <div>
              <p className="lbl">Média deste tanque</p>
              <p className="num" style={{ fontSize: 30 }}>{previa?.media ? <>{fmt(previa.media, 1)} <small>km/l</small></> : '—'}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p className="lbl">Total</p>
              <p className="num" style={{ fontSize: 30 }}>{l > 0 && p > 0 ? brl(l * p) : '—'}</p>
            </div>
          </div>
          <p className="lbl">{nota}</p>
        </section>
        {aviso && <p className={`aviso ${aviso.ok ? 'ok' : ''}`} role="status">{aviso.texto}</p>}
        <div className="fim pilha" style={{ gap: 10 }}>
          <button className="btn btn-p" style={{ minHeight: 48, fontSize: 15 }} disabled={enviando}>{enviando ? 'Salvando…' : inicial ? 'Salvar alterações' : 'Salvar abastecimento'}</button>
          <div style={{ display: 'flex', gap: 10 }}>
            {!inicial && <button className="btn btn-s" type="button" style={{ flex: 1 }} disabled={enviando} onClick={(e) => { if (e.currentTarget.form?.reportValidity()) salvar(true) }}>Salvar e lançar outro</button>}
            <Link className="btn btn-t" style={inicial && { flex: 1 }} href={inicial ? '/abastecimentos' : '/'}>Cancelar</Link>
          </div>
        </div>
      </form>
    </div>
  )
}
