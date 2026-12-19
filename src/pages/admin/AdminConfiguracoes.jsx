import {Title,Popup,Switch} from '../../components/StudioKit'
import {Pencil} from 'lucide-react'
import { useState, useId } from 'react';
import { useStoreSync } from '../../hooks/useStore';
import { useAction } from '../../hooks/useAction';
import DataState from '../../components/DataState';
import settingsStore from '../../stores/settingsStore';
import { Save } from 'lucide-react';

export default function AdminConfiguracoes() {
    useStoreSync();
    const action = useAction();
    const [draft, updateDraft] = useState(null);
    const config = draft || settingsStore.get();
 if(!settingsStore.isReady())return <DataState loading/>
 async function save(data){if(await action.execute(()=>settingsStore.update(data),'Configurações salvas.'))updateDraft(null)}
 return <><Title label="Configurações"/>
 {!draft&&<DataState error={action.error} loading={action.busy}/>}
 {action.message&&<p className="mb-4" role="status">{action.message}</p>}
 <article className="sheet">
 <div className="panelLabel">Barbearia</div>
 <button className="hist" disabled={action.busy} onClick={()=>updateDraft(settingsStore.get())}><span>Localização e contato<small>{config.endereco}</small></span><Pencil size={17}/></button>
 <Switch title="Prioridade de favoritos" text="Destacar pedidos pendentes de clientes favoritos." checked={config.favoritePriority!==false} busy={action.busy} onChange={favoritePriority=>save({favoritePriority})}/>
 <Switch title="Avisos de pedidos" text="Exibir o contador de notificações no painel." checked={config.showAlerts!==false} busy={action.busy} onChange={showAlerts=>save({showAlerts})}/>
 <Switch title="Pausar novos pedidos" text="Suspender novos pedidos pelo site. Quem já tem horário mantém a reserva." checked={!!config.pauseBookings} busy={action.busy} onChange={pauseBookings=>save({pauseBookings})}/>
 <Switch title="Bloqueio total" text="Recusar pedidos de clientes bloqueados. Desligue para exigir aprovação manual." checked={config.blacklistBehavior==='block'} busy={action.busy} onChange={value=>save({blacklistBehavior:value?'block':'approval'})}/>
 </article>
 {draft&&<Popup label="Dados da barbearia" close={()=>updateDraft(null)} busy={action.busy}><DataState loading={action.busy} error={action.error}/><div className="space-y-5">
                         <Field label="Nome da Barbearia" value={config.nomeNegocio || ''} onChange={v => updateDraft(c => ({ ...(c || config), nomeNegocio: v }))} />
                        <Field label="WhatsApp (Contato)" value={config.whatsappNumero || ''} onChange={v => updateDraft(c => ({ ...(c || config), whatsappNumero: v }))} />
                        <div className="md:col-span-2">
                            <Field label="Endereço Completo" value={config.endereco || ''} onChange={v => updateDraft(c => ({ ...(c || config), endereco: v }))} />
                        </div>
 </div><button disabled={action.busy} className="cta primary full" onClick={()=>save(draft)}><Save size={16}/> Salvar Alterações</button></Popup>}</>}
 function Field({ label, value, onChange, type = 'text' }) {
    const id = useId();
    return (
        <div>
            <label htmlFor={id} className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">{label}</label>
            <input id={id} type={type} maxLength={500} value={value} onChange={e => onChange(e.target.value)}
                className="w-full bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none transition-colors" />
        </div>
    );
}
