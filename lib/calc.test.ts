import assert from 'node:assert/strict'
import { test } from 'node:test'
import { type Abast, comMedias, dias, inteiro, kmRodados, mediaGeral, num, situacao, somarMeses } from './calc.ts'

const a = (data: string, odometro: number, litros: number, tanque_cheio = true, combustivel = 'Gasolina'): Abast => ({
  id: odometro, data, odometro, litros, preco: 5, total: litros * 5, combustivel, tanque_cheio,
})

test('média de tanque a tanque, somando parciais', () => {
  const r = comMedias([a('2026-01-20', 1500, 20), a('2026-01-01', 1000, 40), a('2026-01-10', 1200, 20, false)])
  assert.deepEqual(r.map((x) => x.media), [null, null, 12.5])
  assert.equal(mediaGeral(r), 12.5)
  assert.equal(mediaGeral([]), null)
})

test('consumo é atribuído ao combustível que foi queimado', () => {
  const r = comMedias([a('2026-01-01', 0, 40, true, 'Etanol'), a('2026-01-10', 400, 50), a('2026-01-20', 1000, 50)])
  assert.deepEqual(r.map((x) => x.queimou), [null, 'Etanol', 'Gasolina'])
})

test('lembretes do protótipo', () => {
  const l = { id: 1, nome: '', categoria: '', intervalo_km: 10000, intervalo_meses: null, ultimo_km: 40000, ultima_data: '2026-03-14' }
  const oleo = situacao(l, 48732, '2026-12-15')
  assert.deepEqual([oleo.restante, oleo.status, Math.round(oleo.uso * 100)], [1268, 'breve', 87])
  const filtro = situacao({ ...l, intervalo_km: null, intervalo_meses: 12, ultima_data: '2025-11-27' }, 48732, '2026-12-15')
  assert.deepEqual([filtro.restante, filtro.status], [-18, 'vencido'])
  assert.equal(situacao({ ...l, intervalo_meses: 6 }, 40100, '2026-12-15').un, 'dias')
})

test('datas e números brasileiros', () => {
  assert.equal(somarMeses('2026-01-31', 1), '2026-02-28')
  assert.equal(somarMeses('2025-11-27', 12), '2026-11-27')
  assert.equal(dias('2026-02-28', '2026-03-01'), 1)
  assert.deepEqual([num('37,5'), num('37.5'), num('5.899'), num('1.040', true), num('R$ 1.040,50', true)], [37.5, 37.5, 5.899, 1040, 1040.5])
  assert.deepEqual([inteiro('49.218'), inteiro('49218 km'), inteiro(''), inteiro('12,5')], [49218, 49218, NaN, NaN])
})

test('km rodados no período', () => {
  const l = [{ data: '2025-12-20', odometro: 100 }, { data: '2026-01-10', odometro: 300 }, { data: '2026-06-01', odometro: 900 }]
  assert.equal(kmRodados(l, '2026-01-01', '2026-12-31'), 800)
  assert.equal(kmRodados(l, '2024-01-01', '2024-12-31'), 0)
})
