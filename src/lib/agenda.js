import { bahiaDate, validateOverride, defaultOpenDay } from './bookingRules.js'
import { addCalendarDays } from './bookingWindow.js'

export const active = (a) =>
  ['pendente', 'solicitado', 'confirmado', 'remarcado', 'aguardando_cliente'].includes(a.status)
export const pending = (a) => ['pendente', 'solicitado'].includes(a.status)
export const effectiveDate = (a) =>
  a.status === 'aguardando_cliente' && a.sugestaoNovaData > a.data ? a.sugestaoNovaData : a.data
export function agendaScope(today = bahiaDate()) {
  const cutoff = addCalendarDays(today, -7)
  return (appointment) => {
    const date = effectiveDate(appointment)
    if (!date || date >= today) return 'agenda'
    return date < cutoff ? 'arquivo' : 'recentes'
  }
}
export const chronological = (a, b) =>
  effectiveDate(a).localeCompare(effectiveDate(b)) || a.faixaInicio.localeCompare(b.faixaInicio)
export const formatDate = (date) => date?.split('-').reverse().join('/')
export const shortDate = (date) =>
  new Date(date + 'T12:00:00Z')
    .toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Bahia' })
    .replaceAll('.', '')
export const price = (value) => Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// A single PostgREST statement lets the existing schedule constraint reject the entire change.
export function rangeOverrides(start, end, open, config, getOverride, today = bahiaDate()) {
  const valid = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && addCalendarDays(d, 0) === d
  if (!valid(start) || !valid(end) || start < today || end < start)
    throw Error('Escolha um período a partir de hoje.')
  const result = []
  for (let data = start; data <= end; data = addCalendarDays(data, 1)) {
    const original = getOverride(data)
    if (original?.disponivel === open) continue
    const saved = original?.intervalos?.length ? original : null
    const value = open
      ? saved
        ? { ...saved, disponivel: true, motivo: '' }
        : defaultOpenDay(config, data)
      : {
          ...(saved || { intervalos: [], bloqueios: [] }),
          disponivel: false,
          motivo: 'Fechado pelo administrador',
        }
    result.push({ data, value: validateOverride(value) })
  }
  return result
}
