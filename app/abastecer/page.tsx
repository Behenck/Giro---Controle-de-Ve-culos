import { contexto } from '@/lib/dados'
import { FormAbastecer } from './form'

export const metadata = { title: 'Novo abastecimento' }

export default async function Abastecer({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { frota, atual, hoje } = await contexto()
  const id = Number((await searchParams).id)
  const dono = id ? frota.find((v) => v.abastecimentos.some((a) => a.id === id)) : undefined
  return (
    <FormAbastecer
      hoje={hoje}
      inicial={dono?.abastecimentos.find((a) => a.id === id)}
      veiculo={(dono ?? atual).id}
      frota={frota.map((v) => ({ id: v.id, nome: v.nome, odo: v.odo, abastecimentos: v.abastecimentos }))}
    />
  )
}
