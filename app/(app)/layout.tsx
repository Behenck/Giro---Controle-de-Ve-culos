import Link from 'next/link'
import type { ReactNode } from 'react'
import { sair, salvarVeiculo, selecionar } from '@/app/actions'
import { CamposVeiculo } from '@/components/campos'
import { BotaoTema, Dica, Excluir, Menu, Modal } from '@/components/cliente'
import { Icone, Logo } from '@/components/icone'
import { kml } from '@/lib/calc'
import { contexto } from '@/lib/dados'

export default async function Layout({ children }: { children: ReactNode }) {
  const { frota, atual } = await contexto()
  return (
    <>
      <header className="barra">
        <div>
          <Link href="/" className="marca"><Logo /></Link>
          <Menu />
          <button className="atual" popoverTarget="veiculos" title="Trocar de veículo"><Icone n={atual.tipo} /><b>{atual.nome}</b><Icone n="seta" /></button>
          <BotaoTema />
        </div>
        {/* A key fecha o painel quando o veículo muda. */}
        <section key={atual.id} id="veiculos" popover="auto" className="veiculos" aria-label="Meus veículos">
          <p>Meus veículos</p>
          {frota.map((v) => (
            <div key={v.id} className={`veh ${v === atual ? 'on' : ''}`}>
              <form action={selecionar.bind(null, v.id)}>
                <button className="pick" aria-pressed={v === atual}>
                  <span className="ico"><Icone n={v.tipo} /></span>
                  <span>
                    <b>{v.nome}</b>
                    <span className="lbl">{v.tipo === 'carro' ? 'Carro' : 'Moto'} · {v.media ? kml(v.media) : 'sem média'}</span>
                  </span>
                </button>
              </form>
              {v === atual && (
                <Modal
                  classe="btn btn-t i"
                  rotulo={`Editar ${v.nome}`}
                  gatilho={<Icone n="lapis" />}
                  titulo="Editar veículo"
                  acao={salvarVeiculo}
                  apagar={<Excluir tabela="veiculo" id={v.id} texto="Excluir veículo e todo o histórico" />}
                >
                  <CamposVeiculo v={v} />
                </Modal>
              )}
            </div>
          ))}
          <Modal classe="btn btn-t esq" gatilho={<><Icone n="mais" />Adicionar veículo</>} titulo="Adicionar veículo" acao={salvarVeiculo}>
            <CamposVeiculo />
          </Modal>
          <hr />
          <form action={sair}><button className="btn btn-t esq"><Icone n="sair" />Sair</button></form>
        </section>
      </header>
      {children}
      <Dica />
    </>
  )
}
