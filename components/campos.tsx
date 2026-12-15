import type { InputHTMLAttributes, ReactNode } from 'react'
import { CATEGORIAS, fmt } from '@/lib/calc'
import type { Servico, Veiculo, VeiculoRow } from '@/lib/dados'
import { Icone } from './icone'

type V = { id: number; odo: number; lembretes: { id: number; nome: string }[] }

export function Campo({ rotulo, ajuda, ...p }: { rotulo: string; ajuda?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="campo">
      <span className="lbl">{rotulo}</span>
      <input className="in" autoComplete="off" {...p} />
      {ajuda && <small>{ajuda}</small>}
    </label>
  )
}

export function Opcoes({ rotulo, nome, itens, valor }: { rotulo: string; nome: string; itens: readonly (string | [string, ReactNode])[]; valor?: string }) {
  return (
    <fieldset className="campo">
      <legend className="lbl" style={{ padding: 0, marginBottom: 6 }}>{rotulo}</legend>
      <div className="opts">
        {itens.map((i) => {
          const [v, r] = typeof i === 'string' ? [i, i] : i
          return (
            <label className="opt" key={v}>
              <input type="radio" name={nome} value={v} defaultChecked={v === valor} required />
              {r}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function CamposVeiculo({ v }: { v?: VeiculoRow & { odo: number } }) {
  return (
    <>
      {v && <input type="hidden" name="id" value={v.id} />}
      <Opcoes rotulo="Tipo" nome="tipo" valor={v?.tipo ?? 'carro'} itens={[['carro', <><Icone n="carro" />Carro</>], ['moto', <><Icone n="moto" />Moto</>]]} />
      <Campo rotulo="Nome" name="nome" defaultValue={v?.nome} placeholder="Onix 1.0 Turbo" required maxLength={120} autoFocus />
      <div className="duas">
        <Campo rotulo="Placa (opcional)" name="placa" defaultValue={v?.placa ?? ''} maxLength={10} style={{ textTransform: 'uppercase' }} />
        <Campo rotulo="Ano (opcional)" name="ano" defaultValue={v?.ano ?? ''} inputMode="numeric" maxLength={4} />
      </div>
      <Campo
        rotulo="Odômetro (km)"
        name="odometro"
        defaultValue={v ? fmt(v.odometro) : ''}
        inputMode="numeric"
        required
        ajuda={v && v.odo > v.odometro ? `Seus lançamentos já indicam ${fmt(v.odo)} km. Vale sempre o maior.` : 'O que o painel marca hoje.'}
      />
    </>
  )
}

export function CamposServico({ v, s, lembrete, hoje }: { v: V; s?: Servico; lembrete?: { id: number; nome: string; categoria: string }; hoje: string }) {
  return (
    <>
      {s && <input type="hidden" name="id" value={s.id} />}
      <input type="hidden" name="veiculo_id" value={v.id} />
      <Campo rotulo="Serviço" name="descricao" defaultValue={s?.descricao ?? lembrete?.nome} placeholder="Troca de óleo 5W-30 e filtro" required maxLength={120} autoFocus />
      <Opcoes rotulo="Categoria" nome="categoria" itens={CATEGORIAS} valor={s?.categoria ?? lembrete?.categoria} />
      <div className="duas">
        <Campo rotulo="Data" name="data" type="date" defaultValue={s?.data ?? hoje} max={hoje} required />
        <Campo rotulo="Odômetro (km)" name="odometro" defaultValue={s ? (s.odometro ? fmt(s.odometro) : '') : fmt(v.odo)} inputMode="numeric" />
      </div>
      <div className="duas">
        <Campo rotulo="Valor (R$)" name="valor" defaultValue={s ? fmt(s.valor, 2) : ''} placeholder="0,00" inputMode="decimal" required />
        <Campo rotulo="Local (opcional)" name="local" defaultValue={s?.local ?? ''} placeholder="Oficina" maxLength={120} />
      </div>
      {v.lembretes.length > 0 && (
        <label className="campo">
          <span className="lbl">Conclui um lembrete?</span>
          <select className="in" name="lembrete_id" defaultValue={s?.lembrete_id ?? lembrete?.id ?? ''}>
            <option value="">Nenhum</option>
            {v.lembretes.map((l) => (
              <option key={l.id} value={l.id}>{l.nome}</option>
            ))}
          </select>
          <small>A próxima data passa a contar a partir deste serviço.</small>
        </label>
      )}
    </>
  )
}

export function CamposLembrete({ v, l, hoje }: { v: V; l?: Veiculo['lembretes'][number]; hoje: string }) {
  return (
    <>
      {l && <input type="hidden" name="id" value={l.id} />}
      <input type="hidden" name="veiculo_id" value={v.id} />
      <Campo rotulo="O que lembrar" name="nome" defaultValue={l?.nome} placeholder="Troca de óleo e filtro" required maxLength={120} autoFocus />
      <Opcoes rotulo="Categoria" nome="categoria" itens={CATEGORIAS} valor={l?.categoria} />
      <div className="duas">
        <Campo rotulo="A cada (km)" name="intervalo_km" defaultValue={l?.intervalo_km ? fmt(l.intervalo_km) : ''} placeholder="10.000" inputMode="numeric" />
        <Campo rotulo="A cada (meses)" name="intervalo_meses" defaultValue={l?.intervalo_meses ?? ''} placeholder="12" inputMode="numeric" />
      </div>
      <p className="lbl">Preencha um ou os dois. Vale o que vencer primeiro.</p>
      <div className="duas">
        <Campo rotulo="Última vez, odômetro (km)" name="ultimo_km" defaultValue={fmt(l?.ultimo_km ?? v.odo)} inputMode="numeric" required />
        <Campo rotulo="Última vez, data" name="ultima_data" type="date" defaultValue={l?.ultima_data ?? hoje} max={hoje} required />
      </div>
    </>
  )
}
