import { useState,useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft,ChevronRight,ArrowUpRight,MessageCircle } from 'lucide-react'
import { useAuth } from '../context/auth'
import { createAppointmentSupabase,useSupabaseServices } from '../hooks/useSupabase'
import { gerarLinkWhatsApp } from '../data/whatsappTemplates'
import { groupServices } from '../lib/serviceGroups'
import { mutationMessage,serviceDurationLabel } from '../lib/bookingRules'
import { addCalendarDays,bookingWindow } from '../lib/bookingWindow'
import { formatDate,price } from '../lib/agenda'
import { requireSupabase } from '../lib/supabase'
import settingsStore from '../stores/settingsStore'
import { useStoreSync } from '../hooks/useStore'
import DataState from './DataState'
import { Popup,Pair } from './StudioKit'
import ServiceTime from './ServiceTime'

export default function BookingDialog({initial,appointment,onClose,onSaved}){
 const {user}=useAuth()
 const [id,choose]=useState(initial||appointment?.servicoId)
 const [selection,select]=useState(null),[preferred,prefer]=useState(appointment?.data)
 const [notes,setNotes]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [done,finish]=useState(false),lock=useRef(false)
 useStoreSync()
 const {getVisiveis,loading,error:loadError,refetch}=useSupabaseServices()
 const services=getVisiveis('agendamento').filter(s=>!appointment||!s.confirmacaoManual)
 const service=services.find(s=>s.id===id)
 const {start,end,unrestricted}=bookingWindow(user)
 const min=appointment?addCalendarDays(start,1):start
 const max=unrestricted?addCalendarDays(start,59):end
 const step=done?4:!service?1:selection?3:2
 const date=selection?.date, slot=selection?.slot
 const paused=!appointment&&settingsStore.get().pauseBookings===true
 const title=done?'Solicitação Enviada':!user.fotoUrl?'Foto obrigatória':paused?'Agenda pausada':['','Escolha o serviço','Dia e horário','Confirmação'][step]
 function back(){
 setError('')
 if(selection)select(null)
 else {choose(null);prefer(null)}
 }
 async function submit(){
 if(lock.current||!service||!slot?.disponivel||paused)return
 if(date<min||date>max){setError('Escolha uma data dentro do período disponível.');return}
 lock.current=true;setBusy(true);setError('')
 try{
 if(appointment){
 const {error}=await requireSupabase().rpc('client_change_appointment',{p_appointment:appointment.id,p_service:id,p_date:date,p_start:slot.inicio})
 if(error)throw error
 await onSaved()
 }else{
 if(settingsStore.get().pauseBookings)throw new Error('Agenda pausada.')
 await createAppointmentSupabase({clienteId:user.id,servicoId:id,data:date,confirmacaoManual:service.confirmacaoManual,faixaInicio:slot.inicio,faixaFim:slot.fim,observacaoCliente:notes})
 finish(true)
 }
 }catch(e){setError(mutationMessage(e));lock.current=false}
 finally{setBusy(false)}
 }
 const summary=s=>serviceDurationLabel(s)+' · '+price(s.preco).replace(/,00$/,'')
 return <div className="px"><Popup label={title} kicker={(appointment?'Remarcar':'Agendamento')+(step<4?' · 0'+step+' / 03':'')} close={onClose} busy={busy} reset={step}>
 {done?<><p className="subline">{service?.nome} · {formatDate(date)} às {slot.inicio}. Acompanhe a confirmação no seu painel.</p>
 <button className="cta primary full" onClick={onClose}>Ver meus horários <ArrowUpRight size={17}/></button>
 <a className="account" target="_blank" rel="noreferrer" href={gerarLinkWhatsApp('Olá! Enviei uma solicitação de '+service?.nome+' para '+formatDate(date)+'. Meu nome é '+user.nome+'.')}><MessageCircle size={16}/>Falar com o barbeiro</a></>:
 !user.fotoUrl?<><p className="subline">Adicione uma foto para que o barbeiro possa reconhecer você.</p><Link className="cta primary" to="/painel#meus-dados">Adicionar foto</Link></>:
 paused?<p className="subline">Novos pedidos estão pausados. Seus horários já marcados continuam na agenda.</p>:
 loading||loadError?<DataState loading={loading} error={loadError} retry={refetch}/>:
 step===1?<>{groupServices(services).map(group=><section key={group.id}>
 <h3 className="group-label">{group.label}</h3>
 {group.services.map(s=><button key={s.id} className="hist" title={s.descricaoCurta} aria-label={[s.nome,s.descricaoCurta,summary(s)].filter(Boolean).join(' · ')} onClick={()=>choose(s.id)}><span>{s.nome}<small>{summary(s)}</small></span><ChevronRight size={17}/></button>)}</section>)}
 {!services.length&&<p className="subline">Nenhum serviço disponível.</p>}</>:
 <>{service.confirmacaoManual&&<p className="note" role="note">Serviço químico com duração variável. A aplicação leva cerca de 15 minutos, seguida de processamento e lavagem. Este pedido não reserva uma vaga. O barbeiro confirmará a duração e o horário.</p>}
 {step===2?<><p className="subline">{service.nome} · {summary(service)}</p>
 {appointment&&<p className="subline">Você pode alterar até o dia anterior. A mudança precisa de nova aprovação.</p>}
 <ServiceTime key={service.id} service={service} appointment={appointment?.id} min={min} max={max} preferred={preferred} onPick={(date,slot)=>{prefer(date);select({date,slot})}}/>
 <p className="limit">Agenda aberta até {formatDate(max)}</p>
 </>:<>
 <Pair label="Serviço">{service.nome}</Pair><Pair label="Data">{formatDate(date)}</Pair><Pair label="Horário">{slot.inicio} {slot.fim?'– '+slot.fim:''}</Pair><Pair label="Valor">{price(service.preco)}</Pair>
 {!appointment&&<label className="note-field">Observação (opcional)<textarea rows={2} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)} /></label>}
 <DataState error={error}/>
 <button className="cta primary full" onClick={submit} disabled={busy}>{busy?'Enviando…':appointment?'Solicitar alteração':'Confirmar Solicitação'}<ArrowUpRight size={17}/></button>
 </>}
 <button className="account" disabled={busy} onClick={back}><ArrowLeft size={16}/>{selection?'Trocar horário':'Trocar serviço'}</button></>}
 </Popup></div>
}
