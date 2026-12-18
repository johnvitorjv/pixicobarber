import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agendaScope, rangeOverrides } from '../src/lib/agenda.js'
import { generateDay } from '../src/lib/bookingRules.js'
const config = {
  diasFuncionamento: [1, 2, 3, 4, 5, 6],
  horarioInicio: '09:00',
  horarioFim: '19:00',
  horarioFimPorDia: { 5: '20:00' },
  intervaloAlmoco: { inicio: '12:00', fim: '13:00' },
  duracaoSlot: 15,
}
const today = '2026-12-31'
test('separation uses the service date in Bahia, retaining the whole seventh day and future suggestions', () => {
  const scope = agendaScope(today)
  for (const status of [
    'pendente',
    'solicitado',
    'confirmado',
    'remarcado',
    'ausente',
    'concluido',
    'cancelado_cliente',
    'rejeitado',
  ]) {
    const record = Object.freeze({ criadoEm: '2025-04-01', status, data: '2026-12-23' })
    assert.equal(scope(record), 'arquivo')
    assert.equal(scope({ ...record, data: '2026-12-24' }), 'recentes')
    assert.equal(scope({ ...record, data: today }), 'agenda')
    assert.equal(scope({ ...record, data: '2027-01-10' }), 'agenda')
  }
  assert.equal(
    scope({ status: 'aguardando_cliente', data: '2026-11-15', sugestaoNovaData: '2027-01-01' }),
    'agenda',
  )
})
test('inclusive period spans years, restores custom work and breaks and respects Friday hours', () => {
  const custom = {
    disponivel: true,
    intervalos: [{ inicio: '08:30', fim: '15:30' }],
    bloqueios: [{ inicio: '10:00', fim: '10:15' }],
  }
  const closed = rangeOverrides(today, '2027-01-10', false, config, (d) => (d === today ? custom : null), today)
  assert.equal(closed.length, 11)
  assert.ok(closed.every(({ data, value }) => generateDay(data, config, value).disponivel === false))
  const reopened = rangeOverrides(
    today,
    '2027-01-10',
    true,
    config,
    (d) => closed.find((c) => c.data === d).value,
    today,
  )
  assert.deepEqual(reopened[0].value.bloqueios, custom.bloqueios)
  assert.equal(reopened[1].value.intervalos[1].fim, '20:00')
  assert.ok(reopened.every(({ data, value }) => generateDay(data, config, value).disponivel))
  assert.throws(() => rangeOverrides(today, '2026-12-30', false, config, () => null, today))
  assert.throws(() => rangeOverrides('2027-02-30', '2027-03-02', true, config, () => null, today))
  assert.throws(() => rangeOverrides('2026-11-01', today, false, config, () => null, today))
})
