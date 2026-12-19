import {ACTIVE_STATUSES} from './bookingRules.js'
import {addCalendarDays} from './bookingWindow.js'
export function daysFrom(start,n=5){return Array.from({length:n},(_,i)=>addCalendarDays(start,i))}
export function occupiedGrid(day,date,appointments){
 const occupied=appointments.filter(a=>a.data===date&&ACTIVE_STATUSES.includes(a.status)&&a.faixaFim)
 return day.faixas.map(slot=>({...slot,reserved:occupied.some(a=>a.faixaInicio<slot.fim&&a.faixaFim>slot.inicio)}))
}
export function blockFree(day,slots){
 const blocks=slots.filter(s=>s.disponivel&&!s.reserved).map(({inicio,fim})=>({inicio,fim}))
 return {...day,bloqueios:[...day.bloqueios,...blocks]}
}
