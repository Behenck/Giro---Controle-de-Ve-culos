import { redirect } from 'next/navigation'
import { salvarVeiculo } from '@/app/actions'
import { CamposVeiculo } from '@/components/campos'
import { Formulario } from '@/components/cliente'
import { Logo } from '@/components/icone'
import { exigirLogin } from '@/lib/auth'
import { carregarFrota } from '@/lib/dados'

export const metadata = { title: 'Primeiro veículo' }

export default async function Comecar() {
  await exigirLogin()
  if ((await carregarFrota()).length) redirect('/')
  return (
    <div className="centro">
      <div className="porta">
        <div className="marca"><Logo /></div>
        <div className="card form">
          <div>
            <h1>Cadastre seu primeiro veículo</h1>
            <p className="lbl">Depois é só lançar os abastecimentos. Você pode adicionar outros veículos quando quiser.</p>
          </div>
          <Formulario acao={salvarVeiculo} botao="Começar">
            <CamposVeiculo />
          </Formulario>
        </div>
      </div>
    </div>
  )
}
