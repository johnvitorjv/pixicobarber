import {Title,Popup} from '../../components/StudioKit'
import {ChevronRight} from 'lucide-react'
import {active,agendaScope} from '../../lib/agenda'
import settingsStore from '../../stores/settingsStore'
import { useState } from 'react';
import { useAction } from '../../hooks/useAction';
import DataState from '../../components/DataState';
import { gerarLinkWhatsAppCliente } from '../../data/whatsappTemplates';
import { STATUS } from '../../data/models';
import { useStoreSync } from '../../hooks/useStore';
import { useSupabaseClients, useSupabaseAppointments, updateProfileSupabase } from '../../hooks/useSupabase';

import {Star,Ban,MessageCircle,Edit3,X,Tag,User,CalendarDays} from 'lucide-react'

function formatData(d) { if (!d) return '—'; try { return new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR'); } catch { return d; } }

function presenceScore(appointments) {
    const attended = appointments.filter(a => a.status === 'concluido').length;
    const missed = appointments.filter(a => a.status === 'ausente').length;
    return attended + missed > 0 ? Math.round(attended * 100 / (attended + missed)) : null;
}

export default function AdminClientes() {
    useStoreSync();
    const action = useAction();
    const [busca, setBusca] = useState('');
    const [filtro, setFiltro] = useState('todos');
    const [modal, setModal] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    // Edit state
    const [editApelido, setEditApelido] = useState('');
    const [editObs, setEditObs] = useState('');
    const [editTag, setEditTag] = useState('');
    const [blMotivo, setBlMotivo] = useState('');

    // Supabase data
    const { clients: sbClients, loading: sbClientsLoading, error: clientsError, refetch: refetchClients } = useSupabaseClients();
    const { appointments: sbApps, error: appointmentsError, loading: appsLoading } = useSupabaseAppointments();

    // Dados persistidos exclusivamente pelo Supabase.
    const clientes = (() => {
        let all = sbClients;
        if (filtro === 'favoritos') all = all.filter(u => u.favorito);
        if (filtro === 'blacklist') all = all.filter(u => u.blacklist);
        if (busca) {
            const q = busca.toLowerCase();
            all = all.filter(u =>
                u.nome?.toLowerCase().includes(q) ||
                u.sobrenome?.toLowerCase().includes(q) ||
                u.apelido?.toLowerCase().includes(q) ||
                u.whatsapp?.includes(q) ||
                u.email?.toLowerCase().includes(q)
            );
        }
        return [...all].sort((a, b) => Number(!!b.favorito) - Number(!!a.favorito));
    })();

    function abrirDetalhe(c) {
        setEditApelido(c.apelido || '');
        setEditObs(c.observacoesAdmin || '');
        setBlMotivo(c.blacklistMotivo || '');
        setModal({ tipo: 'detalhe', cliente: c });
    }

    async function salvarEdicao() {
        await action.execute(async () => {
            await updateProfileSupabase(modal.cliente.id, { apelido: editApelido.trim(), observacoes_admin: editObs.trim() });
            await refetchClients(); setModal(null);
        }, 'Cliente atualizado.');
    }
    async function toggleFav(id) {
        const current = sbClients.find(c => c.id === id);
        await action.execute(async () => { await updateProfileSupabase(id, { favorito: !current?.favorito }); await refetchClients(); });
    }
    async function toggleBlacklist(id, blacklist) {
        if (blacklist) { setBlMotivo(''); setModal({ tipo: 'blacklist', clienteId: id }); }
        else await action.execute(async () => { await updateProfileSupabase(id, { blacklist: false, blacklist_motivo: '' }); await refetchClients(); });
    }
    async function confirmarBlacklist() {
        await action.execute(async () => {
            await updateProfileSupabase(modal.clienteId, { blacklist: true, blacklist_motivo: blMotivo.trim() });
            await refetchClients(); setModal(null);
        });
    }
    async function addTag(id) {
        if (!editTag.trim()) return;
        const current = sbClients.find(c => c.id === id);
        await action.execute(async () => { await updateProfileSupabase(id, { tags: [...new Set([...current.tags, editTag.trim()])] }); await refetchClients(); setEditTag(''); });
    }
    async function removeTag(id, tag) {
        const current = sbClients.find(c => c.id === id);
        await action.execute(async () => { await updateProfileSupabase(id, { tags: current.tags.filter(t => t !== tag) }); await refetchClients(); });
    }

const scope=agendaScope(),counts=new Map()
 for(const a of sbApps)if(active(a)&&scope(a)==='agenda')counts.set(a.clienteId,(counts.get(a.clienteId)||0)+1)
 return (
 <><Title label="Clientes"><button className="account" aria-pressed={filtro==='favoritos'} onClick={()=>setFiltro(filtro==='favoritos'?'todos':'favoritos')}><Star size={17}/> Favoritos</button>
 <button className="account" aria-pressed={filtro==='blacklist'} onClick={()=>setFiltro(filtro==='blacklist'?'todos':'blacklist')}><Ban size={17}/> Bloqueados</button></Title>
             <DataState loading={sbClientsLoading || appsLoading || action.busy} error={clientsError || appointmentsError || action.error} retry={refetchClients} />
 <article className="sheet"><div className="panelLabel">Pessoas <small>{clientes.length}</small></div>
 <input className="find-field" aria-label="Buscar por nome, apelido, telefone ou e-mail" placeholder="Buscar por nome" value={busca} onChange={e=>setBusca(e.target.value)}/>
 {clientes.map(c=><button key={c.id} data-favorite={!!c.favorito} className="hist" onClick={()=>abrirDetalhe(c)}>
 <span>{c.apelido||c.nome} {c.sobrenome?.[0]}{c.sobrenome?'.':''} {c.favorito&&<Star size={14} className="inline fill-primary text-primary"/>}
 <small>{counts.get(c.id)||0} na agenda{c.favorito?(settingsStore.get().favoritePriority!==false?' · Favorito · Prioridade':' · Favorito'):''}{c.blacklist?' · Bloqueado':''}</small></span><ChevronRight size={17}/></button>)}
 {!clientes.length&&!sbClientsLoading&&<p className="empty">Nenhuma pessoa encontrada.</p>}</article>
             {/* Modal Detalhe — Painel Completo do Cliente */}
            {modal?.tipo === 'detalhe' && (() => {
                const c = sbClients.find(cl => cl.id === modal.cliente.id) || modal.cliente;
                const clientApps = sbApps.filter(a => a.clienteId === c.id);
                const totalAgs = clientApps.length;
                const concluidosCount = clientApps.filter(a => a.status === 'concluido' || a.status === STATUS.CONCLUIDO).length;
                const faltasCount = clientApps.filter(a => a.status === 'ausente' || a.status === STATUS.NAO_COMPARECEU).length;
                const canceladosCount = clientApps.filter(a => a.status === 'cancelado_cliente' || a.status === STATUS.CANCELADO_CLIENTE).length;
                const rejeitadosCount = clientApps.filter(a => a.status === 'rejeitado' || a.status === STATUS.REJEITADO).length;
                const valorTotal = clientApps.filter(a => a.status === 'concluido' || a.status === STATUS.CONCLUIDO).reduce((s, a) => s + (a.valorCobrado ?? a.servicoPreco ?? 0), 0);
                const ticketMedio = concluidosCount > 0 ? valorTotal / concluidosCount : 0;

                // Último atendimento concluído
                const ultimoConcluido = clientApps
                    .filter(a => a.status === 'concluido' || a.status === STATUS.CONCLUIDO)
                    .sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0];

                // Próximo agendamento (pendente ou confirmado)
                const proximo = clientApps
                    .filter(a => a.status === 'pendente' || a.status === 'confirmado' || a.status === STATUS.PENDENTE || a.status === STATUS.APROVADO)
                    .sort((a, b) => (a.data || '').localeCompare(b.data || ''))[0];

                // Serviços mais usados
                const servicoCount = {};
                clientApps.filter(a => a.status === 'concluido' || a.status === STATUS.CONCLUIDO).forEach(a => {
                    const nome = a.servicoNome || 'Serviço';
                    servicoCount[nome] = (servicoCount[nome] || 0) + 1;
                });
                const topServicos = Object.entries(servicoCount).sort((a, b) => b[1] - a[1]).slice(0, 3);

                // Score de presença
                const score = presenceScore(clientApps);

                return (
                    <ModalOverlay onClose={() => setModal(null)}><DataState error={action.error} loading={action.busy} />
                        <div className="client-file">
                            {/* ═══ BLOCO HERO — Foto + Nome ═══ */}
                            <div className="flex flex-col items-center text-center mb-8 pt-4">
                                {/* Foto ampliada */}
                                <div className="relative mb-6">
                                    {c.fotoUrl ? (
                                        <button title="Ampliar fotografia" onClick={() => setPhotoPreview(c)} type="button"><img src={c.fotoUrl} alt={c.nome} className="w-32 h-32 rounded-full object-cover ring-2 ring-primary/20 shadow-2xl shadow-primary/10 cursor-zoom-in" /></button>
                                    ) : (
                                        <div className="w-32 h-32 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center">
                                            <span className="font-display font-bold text-3xl text-zinc-500 tracking-widest">{(c.nome?.[0] || '')}{(c.sobrenome?.[0] || '')}</span>
                                        </div>
                                    )}
                                    {/* Badge de status */}
                                    {c.favorito && (
                                        <span className="absolute 0-bottom-1 -right-1 bg-primary text-black p-2 rounded-full ring-4 ring-zinc-900"><Star size={14} className="fill-black" /></span>
                                    )}
                                    {c.blacklist && (
                                        <span className="absolute -bottom-1 -right-1 bg-red-500 text-white p-2 rounded-full ring-4 ring-zinc-900"><Ban size={14} /></span>
                                    )}
                                </div>
                                <h3 className="font-display font-bold text-3xl uppercase tracking-tighter mb-1">{c.nome} {c.sobrenome}</h3>
                                {c.apelido && <span className="text-primary text-sm font-modern italic tracking-wide">"{c.apelido}"</span>}
                                <div className="flex items-center gap-3 mt-4">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 border ${score == null ? 'bg-zinc-800/30 text-zinc-400 border-white/10' : score >= 80 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : score >= 50 ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                        Score: {score == null ? 'Sem histórico' : `${score}%`}
                                    </span>
                                    {c.favorito && <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 bg-primary/10 text-primary border border-primary/20">Favorito</span>}
                                    {c.blacklist && <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 bg-red-500/10 text-red-400 border border-red-500/20">Blacklist</span>}
                                </div>
                            </div>

                            {/* ═══ BLOCO CONTATO ═══ */}
                            <div className="bg-white/[0.02] border border-white/5 p-6 mb-6">
                                <h4 className="text-[10px] font-bold uppercase tracking-[0.5em] text-primary mb-6 flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center"><User size={12} /></div>
                                    Contato
                                </h4>
                                <div className="space-y-4 text-sm font-modern">
                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs uppercase tracking-widest">WhatsApp</span><span className="text-white font-bold">{c.whatsapp || '—'}</span></div>
                                    <div className="h-px w-full bg-white/5" />
                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs uppercase tracking-widest">E-mail</span><span className="text-white font-bold">{c.email || '—'}</span></div>
                                    <div className="h-px w-full bg-white/5" />
                                    <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs uppercase tracking-widest">Cadastro</span><span className="text-zinc-400">{formatData(c.criadoEm)}</span></div>
                                    {c.nascimento && (
                                        <>
                                            <div className="h-px w-full bg-white/5" />
                                            <div className="flex justify-between items-center"><span className="text-zinc-500 text-xs uppercase tracking-widest">Nascimento</span><span className="text-zinc-400">{formatData(c.nascimento)}</span></div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* ═══ BLOCO HISTÓRICO ═══ */}
                            <div className="bg-white/[0.02] border border-white/5 p-6 mb-6">
                                <h4 className="text-[10px] font-bold uppercase tracking-[0.5em] text-primary mb-6 flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center"><CalendarDays size={12} /></div>
                                    Histórico
                                </h4>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                    <div className="bg-black/50 border border-white/5 p-4 text-center">
                                        <span className="text-2xl font-display font-bold text-white block mb-1 tabular-nums">{totalAgs}</span>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Total</span>
                                    </div>
                                    <div className="bg-black/50 border border-white/5 p-4 text-center">
                                        <span className="text-2xl font-display font-bold text-emerald-400 block mb-1 tabular-nums">{concluidosCount}</span>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Concluídos</span>
                                    </div>
                                    <div className="bg-black/50 border border-white/5 p-4 text-center">
                                        <span className="text-2xl font-display font-bold text-orange-400 block mb-1 tabular-nums">{faltasCount}</span>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Faltas</span>
                                    </div>
                                    <div className="bg-black/50 border border-white/5 p-4 text-center">
                                        <span className="text-2xl font-display font-bold text-zinc-500 block mb-1 tabular-nums">{canceladosCount + rejeitadosCount}</span>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Cancelados</span>
                                    </div>
                                </div>
                                <div className="space-y-4 text-sm font-modern bg-black/30 p-4 border border-white/5">
                                    <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                                        <span className="text-zinc-500 text-xs uppercase tracking-widest">Último atendimento</span>
                                        <span className="font-bold">{ultimoConcluido ? <>{formatData(ultimoConcluido.data)} <span className="text-zinc-600 font-normal mx-2">—</span> <span className="text-primary">{ultimoConcluido.servicoNome}</span></> : '—'}</span>
                                    </div>
                                    <div className="h-px w-full bg-white/5 hidden md:block" />
                                    <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
                                        <span className="text-zinc-500 text-xs uppercase tracking-widest">Próximo agendamento</span>
                                        <span className="font-bold">{proximo ? <>{formatData(proximo.data)} <span className="text-zinc-600 font-normal mx-2">—</span> <span className="text-primary">{proximo.servicoNome}</span></> : '—'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* ═══ BLOCO FINANCEIRO ═══ */}
                            <div className="bg-white/[0.02] border border-white/5 p-6 mb-6">
                                <h4 className="text-[10px] font-bold uppercase tracking-[0.5em] text-primary mb-6 flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center"><Tag size={12} /></div>
                                    Financeiro
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                    <div className="bg-black/50 border border-white/5 p-5 flex flex-col items-center justify-center">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">Valor Total Investido</span>
                                        <span className="text-3xl font-display font-bold text-primary tabular-nums">R$ {valorTotal.toFixed(0)}</span>
                                    </div>
                                    <div className="bg-black/50 border border-white/5 p-5 flex flex-col items-center justify-center">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">Ticket Médio</span>
                                        <span className="text-3xl font-display font-bold text-white tabular-nums">R$ {ticketMedio.toFixed(0)}</span>
                                    </div>
                                </div>
                                {topServicos.length > 0 && (
                                    <div className="bg-black/30 border border-white/5 p-4">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">Serviços Favoritos</span>
                                        <div className="flex flex-wrap gap-2">
                                            {topServicos.map(([nome, qtd]) => (
                                                <span key={nome} className="text-[10px] border border-primary/20 bg-primary/5 text-white px-3 py-1.5 font-bold tracking-wide">
                                                    <span className="text-primary mr-2 uppercase">{qtd}x</span> {nome}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ═══ BLOCO ADMIN ═══ */}
                            <div className="bg-white/[0.02] border border-white/5 p-6 mb-8">
                                <h4 className="text-[10px] font-bold uppercase tracking-[0.5em] text-primary mb-6 flex items-center gap-3">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center"><Edit3 size={12} /></div>
                                    Notas Internas
                                </h4>
                                <div className="mb-5">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-2">Apelido (Para fácil identificação)</label>
                                    <input type="text" value={editApelido} onChange={e => setEditApelido(e.target.value)} className="w-full bg-black border-b border-white/10 px-4 py-3 text-sm text-white font-modern focus:border-primary focus:outline-none transition-colors placeholder:text-zinc-700" placeholder="Ex: João do Corte" />
                                </div>
                                <div className="mb-5">
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-2">Observações (Privado: Barbeiros)</label>
                                    <textarea value={editObs} onChange={e => setEditObs(e.target.value)} className="w-full bg-black border-b border-white/10 px-4 py-3 text-sm text-white font-modern focus:border-primary focus:outline-none h-20 resize-none transition-colors placeholder:text-zinc-700" placeholder="Escreva informações que devem ser lembradas..." />
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">Context Tags</label>
                                    <div className="flex gap-2 flex-wrap mb-4 bg-black/30 p-3 border border-white/5 rounded-sm min-h-[48px] items-center">
                                        {(c.tags || []).length === 0 && <span className="text-[10px] text-zinc-600 italic">Nenhuma tag...</span>}
                                        {(c.tags || []).map(t => (
                                            <span key={t} className="text-[10px] bg-primary/10 text-primary px-3 py-1.5 font-bold uppercase tracking-widest flex items-center gap-2 border border-primary/20">
                                                {t} <button onClick={() => removeTag(c.id, t)} className="text-primary/50 hover:text-primary transition-colors"><X size={12} /></button>
                                            </span>
                                        ))}
                                    </div>
                                    <div className="flex gap-3">
                                        <input type="text" value={editTag} onChange={e => setEditTag(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTag(c.id)} placeholder="Adicionar tag e apertar Enter..." className="flex-1 bg-black border-b border-white/10 px-4 py-2 text-sm text-white font-modern focus:border-primary focus:outline-none transition-colors" />
                                        <button onClick={() => addTag(c.id)} className="bg-white/5 hover:bg-white/10 text-white px-6 py-2 text-xs font-bold uppercase tracking-widest transition-colors">Add</button>
                                    </div>
                                </div>
                            </div>

                            {/* ═══ AÇÕES BOTOES ═══ */}
                            <div className="flex flex-col md:flex-row gap-4 mb-2">
                                <button disabled={action.busy} onClick={salvarEdicao} className="flex-1 bg-primary text-black py-4 font-display font-bold uppercase text-xs tracking-[0.3em] hover:bg-white hover:text-black transition-colors">
                                    Salvar Alterações
                                </button>
                                <button onClick={() => toggleFav(c.id)} className={`px-6 py-4 border text-xs font-display font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${c.favorito ? 'border-primary text-primary bg-primary/5 hover:bg-primary/10' : 'border-white/10 text-zinc-400 hover:text-white hover:border-white/30 bg-black'}`}>
                                    <Star size={16} className={c.favorito ? 'fill-primary' : ''} />
                                    <span >{c.favorito ? 'Favoritado' : 'Favoritar'}</span>
                                </button>
                                <button onClick={() => toggleBlacklist(c.id, !c.blacklist)} className={`px-6 py-4 font-display font-bold uppercase text-xs tracking-[0.3em] transition-colors border ${c.blacklist ? 'bg-zinc-800 text-white border-zinc-700 hover:bg-zinc-700' : 'bg-red-500/5 text-red-500 border-red-500/20 hover:bg-red-500/10'}`}>
                                    {c.blacklist ? 'Retirar Blacklist' : 'Dar Blacklist'}
                                </button>
                            </div>

                            {c.whatsapp && (
                                <a href={gerarLinkWhatsAppCliente(c.whatsapp, 'Olá! Aqui é da Pixico Barber.')} target="_blank" rel="noopener noreferrer"
                                    className="w-full flex items-center justify-center gap-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 py-4 font-display font-bold uppercase text-xs tracking-[0.3em] transition-colors">
                                    <MessageCircle size={16} /> Contatar via WhatsApp
                                </a>
                            )}
                        </div>
                    </ModalOverlay>
                );
            })()}

            {/* Modal Blacklist */}
            {modal?.tipo === 'blacklist' && (
                <ModalOverlay onClose={() => setModal(null)}><DataState error={action.error} loading={action.busy} />
                    <h3 className="font-display font-bold text-2xl uppercase tracking-tighter mb-6 text-red-500 flex items-center gap-3">
                        <Ban size={24} /> Adicionar à Blacklist
                    </h3>
                    <p className="text-zinc-400 text-sm font-modern mb-6">Bloquear o cliente de realizar novos agendamentos online. Apenas admins poderão gerenciar o cliente.</p>
                    <textarea value={blMotivo} onChange={e => setBlMotivo(e.target.value)} placeholder="Descreva o motivo da restrição..." className="w-full bg-black border-b border-white/20 p-4 text-sm text-white font-modern focus:border-red-500 focus:outline-none h-32 resize-none mb-6 placeholder:text-zinc-600 transition-colors" />
                    <button disabled={action.busy} onClick={confirmarBlacklist} className="w-full bg-red-600 hover:bg-red-500 text-white py-4 font-display font-bold uppercase text-xs tracking-[0.3em] transition-colors">Confirmar Bloqueio</button>
                </ModalOverlay>
            )}
 {photoPreview?.fotoUrl&&<Popup label={photoPreview.nome} close={()=>setPhotoPreview(null)}><img className="w-full max-h-[70dvh] object-contain" alt={photoPreview.nome} src={photoPreview.fotoUrl}/></Popup>}
 </>)}
 function ModalOverlay({children,onClose}){return <Popup label="Ficha do cliente" wide close={onClose}>{children}</Popup>}
