import { useLayoutEffect,useRef,useId } from 'react'
import { X, ChevronLeft,ChevronRight,Clock,CheckCircle2 } from 'lucide-react'
import { STATUS_CONFIG } from '../data/models'
import { formatDate } from '../lib/agenda'

export function Title({label,children}){
 return <div className="dashTitle"><h1 className={label.length>10?'long':''}>{label}<span aria-hidden>.</span></h1>{children && <div className="tools-line">{children}</div>}</div>
}
export function Popup({label,kicker,children,close,busy,wide=false,reset}){
 const ref=useRef(null), id=useId()
 useLayoutEffect(()=>{const dialog=ref.current; dialog.showModal()
 return ()=>dialog.close()},[])
 useLayoutEffect(()=>{ref.current.scrollTop=0;ref.current.querySelector('h2').focus({preventScroll:true})},[reset])
 return <dialog aria-labelledby={id} className={'studio-dialog'+(wide?' wide':'')} ref={ref} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <div className="pop-top"><span className="caps">{kicker||'Pixico Barber'}</span><button aria-label="Fechar" disabled={busy} onClick={close}><X size={18}/></button></div>
 <div key={reset} className="rise"><h2 tabIndex={-1} id={id}>{label}</h2>{children}</div>
 </dialog>
}
export function Days({dates,date,onSelect,disabled}){
 return <div className="datebar">{dates.map(d=><button key={d} className="date" data-date={d} aria-label={formatDate(d)} aria-pressed={d===date} disabled={disabled} onClick={()=>onSelect(d)}><small>{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][new Date(d+'T12:00:00Z').getUTCDay()]}</small>{Number(d.slice(-2))}</button>)}</div>
}
export function Pager({prev,next,children}){
 return <div className="pager"><button aria-label="Dias anteriores" disabled={!prev} onClick={prev}><ChevronLeft size={18}/></button>{children}<button aria-label="Próximos dias" disabled={!next} onClick={next}><ChevronRight size={18}/></button></div>
}
export function Status({item}){
 const pending=['pendente','solicitado','aguardando_cliente'].includes(item.status)
 const Icon=pending?Clock:CheckCircle2
 return <span className={'status '+(pending?'waiting':'')}><Icon size={15}/>{STATUS_CONFIG[item.status]?.label||item.status}</span>
}
export function Pair({label,children}){return <div className="summary"><span>{label}</span><b>{children}</b></div>}
export function Switch({title,text,checked,onChange,busy}){
 return <label className="switch-line"><span>{title}<small>{text}</small></span><input role="switch" type="checkbox" checked={checked} disabled={busy} onChange={e=>onChange(e.target.checked)}/></label>
}
