'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useState, useTransition } from 'react'
import { excluir } from '@/app/actions'
import { Icone, type NomeIcone } from './icone'

const ITENS: [string, NomeIcone, string, string][] = [
  ['/', 'painel', 'Painel', 'Painel'],
  ['/abastecimentos', 'gota', 'Abastecimentos', 'Tanque'],
  ['/manutencao', 'chave', 'Manutenção', 'Manutenção'],
  ['/relatorios', 'barras', 'Relatórios', 'Relatórios'],
  ['/integracao', 'ia', 'Integração com IA', 'IA'],
]

export function Menu() {
  const atual = usePathname()
  return (
    <nav className="menu" aria-label="Menu principal">
      {ITENS.map(([href, icone, longo, curto]) => (
        <Link key={href} href={href} className={`nav ${atual === href ? 'on' : ''}`} title={longo} aria-current={atual === href ? 'page' : undefined}>
          <Icone n={icone} />
          <span className="longo">{longo}</span>
          <span className="curto">{curto}</span>
        </Link>
      ))}
    </nav>
  )
}

export function BotaoTema() {
  return (
    <button
      className="atual tema"
      type="button"
      aria-label="Alternar entre tema claro e escuro"
      onClick={() => {
        const claro = document.documentElement.classList.toggle('light')
        document.cookie = `tema=${claro ? 'light' : 'dark'};path=/;max-age=31536000;samesite=lax`
      }}
    >
      <Icone n="sol" className="i-sun" />
      <Icone n="lua" className="i-moon" />
    </button>
  )
}

type Acao = (f: FormData) => Promise<string | undefined>

/** Formulário que mostra o erro devolvido pela ação sem apagar o que foi digitado. */
export function Formulario({
  acao,
  botao,
  children,
  extra,
  aoSalvar,
}: {
  acao: Acao
  botao: string
  children: ReactNode
  extra?: ReactNode
  aoSalvar?: () => void
}) {
  const [erro, setErro] = useState<string>()
  const [enviando, enviar] = useTransition()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const dados = new FormData(e.currentTarget)
        enviar(async () => {
          const r = await acao(dados)
          setErro(r)
          if (!r) aoSalvar?.()
        })
      }}
    >
      {children}
      <p className="aviso" role="alert">{erro}</p>
      <div className="acoes">
        <button className="btn btn-p" disabled={enviando}>{enviando ? 'Salvando…' : botao}</button>
        {extra}
      </div>
    </form>
  )
}

export function Modal({
  gatilho,
  classe,
  rotulo,
  titulo,
  acao,
  botao = 'Salvar',
  apagar,
  children,
}: {
  gatilho: ReactNode
  classe: string
  rotulo?: string
  titulo: string
  acao: Acao
  botao?: string
  apagar?: ReactNode
  children: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  const fechar = () => setAberto(false)
  return (
    <>
      <button type="button" className={classe} aria-label={rotulo} title={rotulo} onClick={() => setAberto(true)}>
        {gatilho}
      </button>
      {aberto && (
        <dialog ref={(d) => { if (d && !d.open) d.showModal() }} onClose={fechar} aria-label={titulo}>
          <div className="form">
            <h2>{titulo}</h2>
            <Formulario
              acao={acao}
              botao={botao}
              aoSalvar={fechar}
              extra={<button type="button" className="btn btn-s" onClick={fechar}>Cancelar</button>}
            >
              {children}
            </Formulario>
            {apagar}
          </div>
        </dialog>
      )}
    </>
  )
}

/** Pede um segundo clique para confirmar. */
export function Excluir({ tabela, id, texto = 'Excluir' }: { tabela: Parameters<typeof excluir>[0]; id: number; texto?: string }) {
  const [certeza, setCerteza] = useState(false)
  const [erro, setErro] = useState<string>()
  const [enviando, enviar] = useTransition()
  return (
    <>
      <button
        type="button"
        className="btn btn-t btn-x"
        disabled={enviando}
        onBlur={() => setCerteza(false)}
        onClick={() => (certeza ? enviar(async () => setErro(await excluir(tabela, id))) : setCerteza(true))}
      >
        {enviando ? 'Excluindo…' : certeza ? 'Clique de novo para confirmar' : texto}
      </button>
      {erro && <p className="aviso" role="alert">{erro}</p>}
    </>
  )
}

/** Dica única para todos os gráficos: qualquer elemento com data-dica. Funciona com mouse e toque. */
export function Dica() {
  const [d, setD] = useState<{ x: number; y: number; texto: string } | null>(null)
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const alvo = e.target instanceof Element && e.target.closest<SVGElement>('[data-dica]')
      setD(alvo ? { x: e.clientX, y: e.clientY, texto: alvo.dataset.dica! } : null)
    }
    document.addEventListener('pointermove', mover)
    document.addEventListener('pointerdown', mover)
    return () => {
      document.removeEventListener('pointermove', mover)
      document.removeEventListener('pointerdown', mover)
    }
  }, [])
  if (!d) return null
  const esquerda = d.x > innerWidth / 2
  return (
    <div className="dica" style={{ transform: `translate(${d.x + (esquerda ? -14 : 14)}px, ${d.y - 14}px) translate(${esquerda ? -100 : 0}%, -100%)` }}>
      {d.texto}
    </div>
  )
}

export function Copiar({ texto, children = 'Copiar' }: { texto: string; children?: ReactNode }) {
  const [feito, setFeito] = useState('')
  return (
    <button
      type="button"
      className="btn btn-s"
      onClick={async () => {
        // navigator.clipboard só existe em https
        await navigator.clipboard?.writeText(texto).then(() => setFeito('Copiado'), () => setFeito('Não copiou'))
        if (!navigator.clipboard) setFeito('Precisa de https')
        setTimeout(() => setFeito(''), 1800)
      }}
    >
      {feito || children}
    </button>
  )
}

export function TestarConexao({ token }: { token: string }) {
  const [r, setR] = useState<{ ok: boolean; texto: string }>()
  const [testando, testar] = useTransition()
  return (
    <>
      <button
        type="button"
        className="btn btn-p"
        disabled={testando}
        onClick={() =>
          testar(async () => {
            try {
              const resp = await fetch('/mcp', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
                body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
              })
              const j = await resp.json()
              const n = j.result?.tools?.length
              setR(n ? { ok: true, texto: `Conexão funcionando: ${n} ${n === 1 ? 'ferramenta' : 'ferramentas'}` } : { ok: false, texto: 'O servidor respondeu, mas sem ferramentas ativas.' })
            } catch {
              setR({ ok: false, texto: 'O servidor não respondeu.' })
            }
          })
        }
      >
        {testando ? 'Testando…' : 'Testar conexão'}
      </button>
      {r && <p role="status" className={`aviso ${r.ok ? 'ok' : ''}`} style={{ order: 3 }}>{r.texto}</p>}
    </>
  )
}
