import {useState,useEffect} from 'react'
import {requireSupabase} from '../lib/supabase'
import {mutationMessage,serviceAllowedOnDate} from '../lib/bookingRules'
import {addCalendarDays} from '../lib/bookingWindow'
import {shortDate} from '../lib/agenda'
import DataState from './DataState'
import {Days,Pager} from './StudioKit'

export default function ServiceTime({service,appointment,min,max,preferred,onPick}){
 const [days,setDays]=useState(null),[requested,setRequested]=useState(preferred)
 const [error,setError]=useState(''),[tick,refresh]=useState(0)
 const [result,setResult]=useState(null)
 const id=service.id
 useEffect(()=>{
 let active=true
 async function load(){
 const months=new Set()
 for(let d=min;d<=max;d=addCalendarDays(d,1))months.add(d.slice(0,7)+'-01')
 const rows=await Promise.all([...months].map(async month=>{
 const {data,error}=await requireSupabase().rpc('get_month_availability',{p_month:month,p_service:id,p_mode:appointment?'edit':'booking',p_appointment:appointment||null})
 if(error)throw error
 return (data||[]).filter(row=>row.available===true&&row.day>=min&&row.day<=max).map(row=>row.day)
 }))
 if(active){setDays([...new Set(rows.flat())].sort());setError('')}
 }
 load().catch(e=>{if(active){setError(mutationMessage(e));setDays([])}})
 return ()=>{active=false}
 },[appointment,id,min,max,tick])
 useEffect(()=>{
 const update=()=>refresh(n=>n+1)
 const timer=setInterval(update,30000)
 window.addEventListener('focus',update)
 return ()=>{clearInterval(timer);window.removeEventListener('focus',update)}
 },[])
 const dates=(days||[]).filter(d=>serviceAllowedOnDate(service,d))
 const date=dates.includes(requested)?requested:dates[0]
 const start=Math.floor(dates.indexOf(date)/5)*5
 useEffect(()=>{
 if(!date)return
 let active=true
 async function read(){
 const params={p_service:id,p_date:date}
 if(appointment)params.p_appointment=appointment
 const {data,error}=await requireSupabase().rpc(appointment?'get_edit_slots':'get_available_slots',params)
 if(error)throw error
 if(active)setResult({date,slots:(data||[]).filter(s=>s.disponivel===true)})
 }
 read().catch(e=>{if(active)setResult({date,error:mutationMessage(e),slots:[]})})
 return ()=>{active=false}
 },[date,appointment,id,tick])
 if(!days || error)return <DataState loading={!days} error={error} retry={()=>refresh(n=>n+1)}/>
 if(!date)return <p className="subline">Sem vagas para este serviço no período. Tente outro serviço ou consulte a agenda mais tarde.</p>
 return <section data-availability-calendar={appointment?'edit':'booking'}>
 <Days dates={dates.slice(start,start+5)} date={date} onSelect={setRequested}/>
 {dates.length>5?<Pager prev={start>0?()=>setRequested(dates[start-5]):null} next={dates[start+5]?()=>setRequested(dates[start+5]):null}>{shortDate(date)}</Pager>:<div className="selected-day">{shortDate(date)}</div>}
 {date!==result?.date||result.error?<DataState loading={date!==result?.date} error={date===result?.date?result.error:''} retry={()=>refresh(n=>n+1)}/>:
 <div key={date} className="slot-buttons rise" data-available-slots>{result.slots.map(slot=><button key={slot.inicio} aria-label={slot.inicio+' — '+(slot.fim||'a definir')} onClick={()=>onPick(date,slot)}>{slot.inicio.slice(0,5)}</button>)}
 {!result.slots.length&&<p className="subline">Os horários foram ocupados. Escolha outro dia.</p>}</div>}
 </section>
}
