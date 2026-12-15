'use client'

export default function Falha({ reset }: { reset: () => void }) {
  return (
    <main>
      <div className="card">
        <h2>Não foi possível carregar esta tela</h2>
        <p className="lbl">O banco de dados pode estar reiniciando. Espere alguns segundos e tente de novo.</p>
        <div><button className="btn btn-p" onClick={reset}>Tentar de novo</button></div>
      </div>
    </main>
  )
}
