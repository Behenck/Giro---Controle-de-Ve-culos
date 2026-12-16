import { redirect } from 'next/navigation'
import { entrar } from '@/app/actions'
import { Campo } from '@/components/campos'
import { Formulario } from '@/components/cliente'
import { Logo } from '@/components/icone'
import { logado } from '@/lib/auth'

export const metadata = { title: 'Entrar' }

export default async function Login() {
  if (await logado()) redirect('/')
  return (
    <div className="centro">
      <div className="porta">
        <div className="marca"><Logo /></div>
        <div className="card form">
          <div>
            <h1>Entrar</h1>
            <p className="lbl">Seus veículos, médias e manutenções em um só lugar.</p>
          </div>
          <Formulario acao={entrar} botao="Entrar">
            <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required autoFocus />
          </Formulario>
        </div>
      </div>
    </div>
  )
}
