import type { ReactNode } from 'react'
import { selecionar } from '@/app/actions'
import type { Veiculo } from '@/lib/dados'
import { BotaoTema } from './cliente'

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
      <BotaoTema />
      {children}
    </header>
  )
}
