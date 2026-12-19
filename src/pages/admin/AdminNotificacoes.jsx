import {Title,Popup} from '../../components/StudioKit'
import { useState } from 'react';
import { useAction } from '../../hooks/useAction';
import DataState from '../../components/DataState';
import notificationStore from '../../stores/notificationStore';
import { useStoreSync } from '../../hooks/useStore';
import {CheckCheck,Trash2} from 'lucide-react'

function formatData(d) {
    try { return new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    catch { return d; }
}export default function AdminNotificacoes() {
    useStoreSync();
    const action = useAction();
    const [filtro, setFiltro] = useState('todas');

    const todas = notificationStore.getParaAdmin();
    const naoLidas = notificationStore.getNaoLidasAdmin();
 const [limit,more]=useState(30),[clear,ask]=useState(false)
 const list=[...(filtro==='todas'?todas:naoLidas)].sort((a,b)=>b.criadoEm?.localeCompare(a.criadoEm))
 return <><Title label="Notificações"><button className="account" disabled={action.busy||!naoLidas.length} onClick={()=>action.execute(()=>notificationStore.marcarTodasLidas('admin'))}><CheckCheck size={17}/>Marcar como lidas</button></Title>
 <DataState error={action.error} loading={action.busy}/>
 <article className="sheet">
 <div className="panelLabel">Caixa de entrada <button className="account" aria-pressed={filtro!=='todas'} onClick={()=>{setFiltro(filtro==='todas'?'nao_lidas':'todas');more(30)}}>{filtro==='todas'?naoLidas.length+' não lidas':'Ver todas'}</button></div>
 {list.slice(0,limit).map(n=><button key={n.id} className="hist inbox-entry" disabled={n.lida||action.busy} onClick={()=>action.execute(()=>notificationStore.marcarLida(n.id))}>
 <span>{n.titulo}<small>{n.mensagem?.replace(/(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d):00/g,'$3/$2/$1 às $4').replaceAll('_',' ')}</small></span>
 <small>{formatData(n.criadoEm)}</small>{!n.lida&&<i aria-label="Não lida"/>}</button>)}
 {!list.length&&<p className="empty">Nenhuma notificação.</p>}
 {list.length>limit&&<button className="account" onClick={()=>more(limit+30)}>Mostrar mais</button>}</article>
 {todas.length>naoLidas.length&&<button className="account mt-5" onClick={()=>ask(true)}><Trash2 size={16}/>Limpar lidas</button>}
 {clear&&<Popup label="Limpar avisos lidos?" busy={action.busy} close={()=>ask(false)}><p className="subline">Esta ação remove os avisos já lidos da caixa de entrada.</p><button className="cta primary" disabled={action.busy} onClick={async()=>{if(await action.execute(()=>notificationStore.limparLidas('admin')))ask(false)}}>Confirmar</button></Popup>}</>}
