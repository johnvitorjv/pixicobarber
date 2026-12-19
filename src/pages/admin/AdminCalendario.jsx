import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ChevronRight,CalendarDays,Lock,Unlock} from 'lucide-react'
import {useSupabaseAppointments} from '../../hooks/useSupabase'
import {useStoreSync} from '../../hooks/useStore'
import {useAction} from '../../hooks/useAction'
import DataState from '../../components/DataState'
import {Title,Days,Pager,Status} from '../../components/StudioKit'
import {bahiaDate} from '../../lib/bookingRules'
import {addCalendarDays} from '../../lib/bookingWindow'
import {shortDate} from '../../lib/agenda'
import availabilityStore from '../../stores/availabilityStore'
import {daysFrom,occupiedGrid} from '../../lib/scheduleView'
export default function AdminCalendario(){
 useStoreSync()
 const {appointments,loading,error,refetch}=useSupabaseAppointments(),action=useAction()
 const today=bahiaDate()
 const [base,setBase]=useState(today),[date,pick]=useState(today),[week,showWeek]=useState(false)
 function change(d){setBase(d);pick(d)}
 const count=week?7:5
 const shown=daysFrom(base,count)
 const rows=appointments.filter(a=>!['cancelado_cliente','cancelado_admin','rejeitado'].includes(a.status)).sort((a,b)=>a.faixaInicio.localeCompare(b.faixaInicio))
 const day=availabilityStore.getDay(date)
 const slots=occupiedGrid(day,date,appointments)
 function list(d){
 const items=rows.filter(a=>a.data===d)
 return <div className="rise" key={d}>
 {week&&<button className="row-title" onClick={()=>{showWeek(false);change(d)}}>{shortDate(d)} · {items.length} na agenda <ChevronRight size={16}/></button>}
 {items.map(a=><Link key={a.id} className="bookingRow" to={'/admin/agendamentos?reserva='+a.id}><time>{a.faixaInicio}</time><span className="who">{a._clienteNome} {a._clienteSobrenome?.[0]}<small>{a.servicoNome}</small></span><Status item={a}/><ChevronRight size={16}/></Link>)}
 {!items.length&&<p className="empty">{availabilityStore.getDay(d).disponivel?'Sem agendamentos.':'Dia fechado.'}</p>}</div>
 }
 return <><Title label="Calendário"><button className="account" onClick={()=>{change(date);showWeek(!week)}}><CalendarDays size={17}/>{week?'Dia':'Semana'}</button><button className="account" onClick={()=>change(today)}>Hoje</button></Title>
 <article className="sheet">
 {!week&&<Days dates={shown} date={date} onSelect={pick} disabled={action.busy}/>}
 <Pager prev={()=>change(addCalendarDays(base,-count))} next={()=>change(addCalendarDays(base,count))}>{week?shortDate(base)+' – '+shortDate(shown[6]):shortDate(date)}</Pager>
 <DataState loading={loading||action.busy} error={error||action.error} retry={refetch}/>
 {!loading&&!error&&(week?shown.map(list):<>
 {list(date)}
 {date>=today&&day.disponivel&&<><div className="row-title">Horários do dia</div><p className="subline">Toque em um horário livre para bloqueá-lo. Toque de novo para liberar.</p>
 <div className="mini-slots">{slots.filter(s=>!s.reserved).map(s=><button key={s.id} disabled={action.busy} aria-pressed={!s.disponivel} aria-label={(s.disponivel?'Bloquear ':'Liberar ')+s.inicio} onClick={()=>action.execute(()=>s.disponivel?availabilityStore.blockSlot(date,s.id):availabilityStore.unblockSlot(date,s.id))}>{s.disponivel?<Unlock size={12}/>:<Lock size={12}/>}{s.inicio}</button>)}</div></>}
 </>)}</article></>
}
