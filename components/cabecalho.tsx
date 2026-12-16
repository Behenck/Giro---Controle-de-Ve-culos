import Link from 'next/link'
import type { ReactNode } from 'react'
import { selecionar } from '@/app/actions'
import { fmt } from '@/lib/calc'
import type { Veiculo } from '@/lib/dados'
import { Icone, type NomeIcone } from './icone'

export function Cabecalho({ titulo, sub, frota = [], atual, children }: { titulo: string; sub: string; frota?: Veiculo[]; atual?: Veiculo; children?: ReactNode }) {
  const tipos = (['carro', 'moto'] as const).flatMap((t) => frota.find((v) => v.tipo === t) ?? [])
  return (
    <header>
      <div>
        <h1>{titulo}</h1>
        <p>{sub}</p>
      </div>
      {tipos.length > 1 && (
        <div className="segs troca" role="group" aria-label="Veículo">
          {tipos.map((v) => (
            <form key={v.tipo} action={selecionar.bind(null, v.id)}>
              <button className={`seg ${atual?.tipo === v.tipo ? 'on' : ''}`} aria-pressed={atual?.tipo === v.tipo}>
                {v.tipo === 'carro' ? 'Carro' : 'Moto'}
              </button>
            </form>
          ))}
        </div>
      )}
      {children}
    </header>
  )
}

/** Valor em reais com o R$ menor. Os centavos também encolhem, menos em preço por litro ou por km. */
export function Reais({ v, inteiro }: { v: number; inteiro?: boolean }) {
  const [reais, centavos] = fmt(v, 2).split(',')
  return <><small>R$&nbsp;</small>{reais}{inteiro ? `,${centavos}` : <small>,{centavos}</small>}</>
}

/** `destaque` deixa o cartão em degradê. Use em um só por tela. */
export const Indicador = ({ icone, rotulo, valor, href, destaque, children }: { icone: NomeIcone; rotulo: string; valor: ReactNode; href?: string; destaque?: boolean; children: ReactNode }) => (
  <div className={`card kpi ${destaque ? 'acc' : ''}`}>
    <div className="kpi-topo">
      <span className="ico"><Icone n={icone} /></span>
      <p>{rotulo}</p>
      {href && <Link className="ir" href={href} aria-label={`Abrir ${rotulo}`}><Icone n="ir" /></Link>}
    </div>
    <p className="num">{valor}</p>
    <p className="lbl">{children}</p>
  </div>
)
