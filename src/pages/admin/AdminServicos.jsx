import {Title,Popup} from '../../components/StudioKit'
import {MoreHorizontal,ListFilter} from 'lucide-react'
import { serviceDurationLabel } from '../../lib/bookingRules';
import { groupServices } from '../../lib/serviceGroups';
import { useState, useRef } from 'react';
import { CATEGORIAS, BADGES } from '../../stores/serviceStore';
import { useStoreSync } from '../../hooks/useStore';
import { useAction } from '../../hooks/useAction';
import DataState from '../../components/DataState';
import { useSupabaseServices, createServiceSupabase, updateServiceSupabase, deleteServiceSupabase } from '../../hooks/useSupabase';
import {Plus,Edit3,Trash2,Copy,Eye,ChevronUp,ChevronDown,X,Camera,Check,ToggleLeft,ToggleRight,Star,Save} from 'lucide-react'

const STATUS_OPTS = [
    { value: '', label: 'Todos' },
    { value: 'ativo', label: 'Ativos' },
    { value: 'inativo', label: 'Inativos' },
];

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 2;

function formatPreco(v) { return `R$ ${Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2}).replace(/,00$/,'')}`; }

// ═══════════════════════════════════════════════
// Componente principal
// ═══════════════════════════════════════════════
export default function AdminServicos() {
    useStoreSync();
    const [busca, setBusca] = useState('');
    const [filtroStatus, setFiltroStatus] = useState('');
    const [filtroCategoria, setFiltroCategoria] = useState('');
    const [editando, setEditando] = useState(null); // null | 'novo' | serviceId
    const [confirmDelete, setConfirmDelete] = useState(null);

    const action = useAction();
    const { services: sbServices, loading: sbLoading, error: queryError, refetch: refetchServices } = useSupabaseServices();

    const todos = sbServices;
    const [menu,expand]=useState(null);

    // Filtrar
    const filtrados = todos.filter(s => {
        if (busca) {
            const q = busca.toLowerCase();
            if (!s.nome.toLowerCase().includes(q) && !s.categoria.toLowerCase().includes(q) && !(s.badge || '').toLowerCase().includes(q)) return false;
        }
        if (filtroStatus && s.status !== filtroStatus) return false;
        if (filtroCategoria && s.categoria !== filtroCategoria) return false;
        return true;
    });
    const gruposFiltrados = groupServices(filtrados);

    async function handleDelete(id) {
        await action.execute(async () => { await deleteServiceSupabase(id); await refetchServices(); setConfirmDelete(null); });
    }
    async function handleDuplicate(id) {
        const original = todos.find(s => s.id === id);
        if (!original) return;
        await action.execute(async () => { await createServiceSupabase({ ...original, nome: original.nome + ' (cópia)', ordem: todos.length + 1 }); await refetchServices(); });
    }
    async function handleToggleStatus(id) {
        const current = todos.find(s => s.id === id);
        await action.execute(async () => { await updateServiceSupabase(id, { status: current.status === 'ativo' ? 'inativo' : 'ativo' }); await refetchServices(); });
    }
    async function move(id, delta) {
        const idx = todos.findIndex(s => s.id === id), other = todos[idx + delta];
        if (!other) return;
        await action.execute(async () => {
            await updateServiceSupabase(id, { ordem: other.ordem });
            await updateServiceSupabase(other.id, { ordem: todos[idx].ordem });
            await refetchServices();
        });
    }

    return (
 <><Title label="Serviços"><button className="account" aria-pressed={filtroStatus==='ativo'} onClick={()=>setFiltroStatus(filtroStatus==='ativo'?'':'ativo')}><ListFilter size={17}/> Só ativos</button>
 <button className="account" onClick={()=>setEditando('novo')}><Plus size={18}/> Adicionar Serviço</button></Title>
             <DataState loading={sbLoading || action.busy} error={queryError || action.error} retry={refetchServices} />
 <article className="sheet">
 <div className="panelLabel">Catálogo <details className="sort-menu"><summary>Filtros</summary><div>
                     <select aria-label="Situação"
                        value={filtroStatus}
                        onChange={e => setFiltroStatus(e.target.value)}
                        className="bg-black border-b border-white/20 px-4 py-3 text-sm text-white font-modern focus:border-primary focus:outline-none appearance-none cursor-pointer uppercase tracking-widest text-[10px] font-bold"
                    >
                        {STATUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <select aria-label="Categoria" value={filtroCategoria}
                        onChange={e => setFiltroCategoria(e.target.value)}
                        className="bg-black border-b border-white/20 px-4 py-3 text-sm text-white font-modern focus:border-primary focus:outline-none appearance-none cursor-pointer uppercase tracking-widest text-[10px] font-bold"
                    >
                        <option value="">Todas categorias</option>
                        {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
 </div></details></div>
 <input className="find-field" aria-label="Buscar serviço" placeholder="Buscar serviço" value={busca} onChange={e=>setBusca(e.target.value)}/>
 {gruposFiltrados.map(group=><section key={group.id}><h3 className="group-label">{group.label}</h3>
 {group.services.map(t=><div className="catalog-line" key={t.id}>
 <div className="line-flex"><button className="hist" onClick={()=>setEditando(t.id)}><span>{t.nome}{t.destaque&&<Star size={13} className="inline ml-2 text-primary"/>}<small>{serviceDurationLabel(t)} · {formatPreco(t.preco)}{t.status!=='ativo'?' · Inativo':''}</small></span><Edit3 size={17}/></button>
 <button className="icon-button" aria-expanded={menu===t.id} aria-label={'Opções de '+t.nome} onClick={()=>expand(menu===t.id?null:t.id)}><MoreHorizontal size={18}/></button></div>
 {menu===t.id&&<div className="row-actions rise">
 <button disabled={action.busy||t===todos[0]} onClick={()=>move(t.id,-1)}><ChevronUp size={15}/>Subir</button>
 <button disabled={action.busy||t===todos.at(-1)} onClick={()=>move(t.id,1)}><ChevronDown size={15}/>Descer</button>
 <button disabled={action.busy} onClick={()=>handleToggleStatus(t.id)}>{t.status==='ativo'?'Desativar':'Ativar'}</button>
 <button disabled={action.busy} onClick={()=>handleDuplicate(t.id)}><Copy size={15}/>Duplicar</button>
 <button disabled={action.busy} onClick={()=>setConfirmDelete(t.id)}><Trash2 size={15}/>Excluir</button>
 </div>}</div>)}</section>)}
 {!filtrados.length&&!sbLoading&&<p className="empty">Nenhum serviço encontrado.</p>}</article>
             {editando && (
                <ServiceModal
                    serviceId={editando === 'novo' ? null : editando}
                    onClose={() => setEditando(null)}
                    sbServices={sbServices}
                    refetchServices={refetchServices}
                />
            )}
 {confirmDelete&&<Popup label="Excluir serviço?" close={()=>setConfirmDelete(null)} busy={action.busy}>
 <p className="subline">A exclusão de {todos.find(t=>t.id===confirmDelete)?.nome} é permanente. Você também pode desativar o serviço.</p>
 <DataState error={action.error}/><button className="cta primary" disabled={action.busy} onClick={()=>handleDelete(confirmDelete)}>Excluir</button></Popup>}
 </>)} 
 function ServiceModal({ serviceId, onClose, sbServices, refetchServices }) {
    const [imageError, setImageError] = useState('');
    const original = serviceId ? sbServices.find(s => s.id === serviceId) : null;
    const inputRef = useRef(null);
    const action = useAction();

    const [form, setForm] = useState({
        nome: original?.nome || '',
        descricaoCurta: original?.descricaoCurta || '',
        descricaoDetalhada: original?.descricaoDetalhada || '',
        preco: original?.preco || 0,
        precoPromocional: original?.precoPromocional ?? '',
        duracao: original?.duracao || 30,
        confirmacaoManual: original?.confirmacaoManual || false,
        diasPermitidos: original?.diasPermitidos || [0,1,2,3,4,5,6],
        categoria: original?.categoria || 'corte',
        status: original?.status || 'ativo',
        badge: original?.badge || '',
        destaque: original?.destaque || false,
        visivelHome: original?.visivelHome !== undefined ? original.visivelHome : true,
        visivelCliente: original?.visivelCliente !== undefined ? original.visivelCliente : true,
        visivelAgendamento: original?.visivelAgendamento !== undefined ? original.visivelAgendamento : true,
        imagemUrl: original?.imagemUrl || '',
    });

    function handleChange(field, value) {
        setForm(prev => ({ ...prev, [field]: value }));
    }

    function processImage(file) {
        setImageError('');
        if (!ACCEPTED_TYPES.includes(file.type)) { setImageError('Use JPG, PNG ou WebP.'); return; }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) { setImageError('A imagem deve ter até 2 MB.'); return; }

        const reader = new FileReader();
        reader.onerror = () => setImageError('Não foi possível ler a imagem.');
        reader.onload = (e) => {
            const img = new window.Image();
            img.onerror = () => setImageError('Imagem inválida ou corrompida.');
            img.onload = () => {
                if (!img.width || !img.height || Math.max(img.width, img.height) > 12000) { setImageError('Use uma imagem com até 12.000 pixels por lado.'); return; }
                const canvas = document.createElement('canvas');
                const MAX = 400;
                let w = img.width, h = img.height;
                if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
                else { w = Math.round(w * MAX / h); h = MAX; }
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                handleChange('imagemUrl', canvas.toDataURL('image/jpeg', 0.85));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    async function handleSave() {
        await action.execute(async () => {
            const data = { ...form, nome: form.nome.trim(), preco: Number(form.preco),
                precoPromocional: form.precoPromocional === '' ? null : Number(form.precoPromocional), duracao: form.confirmacaoManual ? null : Number(form.duracao), aplicacaoMinutos: form.confirmacaoManual ? 15 : null };
            if (!data.nome || data.preco < 0 || !Number.isFinite(data.preco) || (!data.confirmacaoManual && (!Number.isInteger(data.duracao) || data.duracao < 5 || data.duracao > 480)) || (data.precoPromocional !== null && (data.precoPromocional < 0 || !Number.isFinite(data.precoPromocional)))) {
                throw new Error('Confira nome, preço e duração (5 a 480 minutos).');
            }
            if (!data.diasPermitidos.length) throw new Error('Selecione ao menos um dia permitido.');
            if (serviceId) await updateServiceSupabase(serviceId, data); else await createServiceSupabase(data);
            await refetchServices(); onClose();
        });
    }

    return (
 <Popup wide kicker="Catálogo" busy={action.busy} label={serviceId?'Editar Serviço':'Novo Serviço'} close={onClose}>
 <div className="space-y-6">                    <DataState error={action.error || imageError} loading={action.busy} />
                    {/* Imagem */}
                    <div>
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-4 block">Capa do Serviço</label>
                        <div className="flex items-center gap-6">
                            <div
                                className="w-24 h-24 bg-black border border-white/10 overflow-hidden cursor-pointer flex items-center justify-center hover:border-primary/50 transition-colors group"
                                onClick={() => inputRef.current?.click()}
                            >
                                {form.imagemUrl ? (
                                    <img src={form.imagemUrl} alt="" className="w-full h-full object-cover group-hover:opacity-80 transition-opacity" />
                                ) : (
                                    <Camera size={24} className="text-zinc-600 group-hover:scale-110 transition-transform" />
                                )}
                            </div>
                            <div>
                                <button onClick={() => inputRef.current?.click()} className="text-sm font-bold uppercase tracking-widest text-primary border-b border-primary/30 pb-1 hover:border-primary transition-colors">
                                    {form.imagemUrl ? 'Alterar Imagem' : 'Fazer Upload'}
                                </button>
                                {form.imagemUrl && (
                                    <button onClick={() => handleChange('imagemUrl', '')} className="block text-xs font-bold uppercase tracking-widest text-red-400 mt-3 hover:text-red-300 transition-colors">
                                        Remover
                                    </button>
                                )}
                                <p className="text-[10px] text-zinc-600 uppercase tracking-widest mt-4">JPG/PNG/WEBP · MÁX 2MB</p>
                            </div>
                            <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(',')} onChange={e => e.target.files[0] && processImage(e.target.files[0])} className="hidden" />
                        </div>
                    </div>

                    <div className="h-px bg-white/5 w-full" />

                    {/* Nome & Preço Básicos */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Nome do Serviço *</label>
                            <input type="text" value={form.nome} onChange={e => handleChange('nome', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors"
                                placeholder="Ex: Corte + Barba Premium" />
                        </div>

                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Preço Padrão (R$)</label>
                            <input type="number" value={form.preco} onChange={e => handleChange('preco', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block flex items-center gap-2">
                                Preço Promocional (R$) <span className="text-primary font-normal normal-case tracking-normal">(Opcional)</span>
                            </label>
                            <input type="number" value={form.precoPromocional} onChange={e => handleChange('precoPromocional', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-primary font-bold focus:border-primary focus:outline-none transition-colors"
                                placeholder="Deixe vazio para não usar" />
                        </div>
                    </div>

                    {/* Descrições */}
                    <div className="grid grid-cols-1 gap-6">
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Resumo Curto (Para Cards)</label>
                            <input type="text" value={form.descricaoCurta} onChange={e => handleChange('descricaoCurta', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors text-sm"
                                placeholder="Ex: Apenas máquina, finalização rápida" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Descrição Detalhada</label>
                            <textarea value={form.descricaoDetalhada} onChange={e => handleChange('descricaoDetalhada', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors text-sm min-h-[100px] resize-y"
                                placeholder="Descreva tudo que o cliente recebe neste serviço..." />
                        </div>
                    </div>

                    {/* Informações Operacionais */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Tempo (min)</label>
                            <p className="text-xs text-zinc-400 mb-3">{form.confirmacaoManual ? 'Duração total variável; admin define ao confirmar. Aplicação aproximada: 15 min.' : 'Tempo ocupado na cadeira.'}</p>
                            <label className="flex gap-2 mb-3 text-sm"><input type="checkbox" checked={form.confirmacaoManual} onChange={e=>handleChange('confirmacaoManual',e.target.checked)} /> Confirmação manual / químico</label>
                            <fieldset className="flex flex-wrap gap-3 mb-3"><legend className="text-xs mb-2">Dias permitidos</legend>{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((d,i)=><label key={d} className="text-xs"><input type="checkbox" checked={form.diasPermitidos.includes(i)} onChange={()=>handleChange('diasPermitidos',form.diasPermitidos.includes(i)?form.diasPermitidos.filter(v=>v!==i):[...form.diasPermitidos,i])} /> {d}</label>)}</fieldset>
                            <input disabled={form.confirmacaoManual} type="number" value={form.duracao} onChange={e => handleChange('duracao', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Categoria</label>
                            <select value={form.categoria} onChange={e => handleChange('categoria', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-white font-modern focus:border-primary focus:outline-none appearance-none cursor-pointer uppercase text-xs">
                                {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block">Selo / Badge</label>
                            <select value={form.badge} onChange={e => handleChange('badge', e.target.value)}
                                className="w-full bg-black border border-white/10 px-4 py-3 text-primary font-bold focus:border-primary focus:outline-none appearance-none cursor-pointer uppercase text-xs">
                                <option value="">Nenhum Selo</option>
                                {BADGES.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="h-px bg-white/5 w-full" />

                    {/* Visibilidade */}
                    <div>
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-4 block">Onde este serviço será exibido?</label>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { key: 'destaque', label: 'Estrela', icon: Star },
                                { key: 'visivelHome', label: 'Homepage', icon: Eye },
                                { key: 'visivelCliente', label: 'Conta Cliente', icon: Eye },
                                { key: 'visivelAgendamento', label: 'App Agenda', icon: Eye },
                            ].map(opt => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => handleChange(opt.key, !form[opt.key])}
                                    className={`flex items-center gap-3 p-4 border text-xs font-bold uppercase tracking-widest transition-all ${form[opt.key]
                                        ? 'border-primary/50 bg-primary/10 text-primary'
                                        : 'border-white/5 bg-white/[0.02] text-zinc-500 hover:border-white/20 hover:text-white'
                                        }`}
                                >
                                    {form[opt.key] ? <Check size={16} /> : <opt.icon size={16} />}
                                    <span className="truncate">{opt.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Status Global */}
                    <div className="bg-white/[0.02] border border-white/5 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <h4 className="text-white font-display font-bold uppercase tracking-tight mb-1">Status Global</h4>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Se inativo, fica oculto e bloqueado no agendamento</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleChange('status', form.status === 'ativo' ? 'inativo' : 'ativo')}
                            className={`flex items-center gap-3 px-6 py-3 text-xs font-bold uppercase tracking-widest transition-all border ${form.status === 'ativo'
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                                : 'border-zinc-500/30 bg-zinc-500/10 text-zinc-400'
                                }`}
                        >
                            {form.status === 'ativo' ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                            {form.status === 'ativo' ? 'Ativo no Sistema' : 'Inativo / Arquivado'}
                        </button>
                    </div>
                </div>

                {/* Footer */}
 <div className="row-actions">                    <button onClick={onClose} className="flex-1 border border-white/10 py-4 font-display font-bold uppercase text-xs tracking-[0.3em] hover:bg-white/5 transition-colors">
                        Cancelar
                    </button>
                    <button disabled={action.busy} onClick={handleSave} className="flex-1 bg-primary text-black py-4 font-display font-bold uppercase text-xs tracking-[0.3em] hover:bg-white transition-colors flex items-center justify-center gap-2">
                        <Save size={16} /> {serviceId ? 'Atualizar Serviço' : 'Criar Serviço'}
                    </button>
                </div>
 </Popup>)}
