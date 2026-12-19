import test from 'node:test'
import assert from 'node:assert/strict'
import {occupiedGrid,blockFree,daysFrom} from '../src/lib/scheduleView.js'
import {generateDay} from '../src/lib/bookingRules.js'
const date='2027-01-02'
const config={diasFuncionamento:[0,1,2,3,4,5,6],horarioInicio:'09:00',horarioFim:'11:00',intervaloAlmoco:{inicio:'10:00',fim:'10:30'},duracaoSlot:15}
const day=generateDay(date,config)
test('blocking free intervals keeps a reservation spanning several tiles and preserves existing pauses',()=>{
 const apps=[{data:date,faixaInicio:'09:15',faixaFim:'09:52',status:'confirmado'},{data:date,faixaInicio:'10:30',faixaFim:'10:45',status:'pendente'}]
 const slots=occupiedGrid(day,date,apps)
 assert.deepEqual(slots.filter(s=>s.reserved).map(s=>s.inicio),['09:15','09:30','09:45','10:30'])
 const blocked=blockFree(day,slots)
 assert.deepEqual(blocked.bloqueios,[{inicio:'09:00',fim:'09:15'},{inicio:'10:45',fim:'11:00'}])
 const updated=generateDay(date,config,blocked)
 assert.ok(occupiedGrid(updated,date,apps).every(slot=>slot.reserved||!slot.disponivel))
 assert.deepEqual(updated.intervalos,day.intervalos)
 assert.equal(day.bloqueios.length,0)
})
test('cancelled appointments and manual requests with no end do not block dates',()=>{
 const slots=occupiedGrid(day,date,[{data:date,faixaInicio:'09:00',faixaFim:null,status:'solicitado'},{data:date,faixaInicio:'09:00',faixaFim:'10:00',status:'cancelado_admin'}])
 assert.ok(!slots.some(s=>s.reserved))
 assert.equal(daysFrom('2026-12-30')[3],date)
})
