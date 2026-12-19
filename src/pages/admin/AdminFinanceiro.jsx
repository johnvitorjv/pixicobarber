import {Title,Pair,Popup} from '../../components/StudioKit'
import { useState } from 'react';
import { useAction } from '../../hooks/useAction';
import DataState from '../../components/DataState';
import { bahiaDate, calendarDate } from '../../lib/bookingRules';
import financialStore from '../../stores/financialStore';
import { STATUS } from '../../data/models';
import { useStoreSync } from '../../hooks/useStore';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useSupabaseAppointments } from '../../hooks/useSupabase';
import {Plus} from 'lucide-react'

import { price as formatPreco } from '../../lib/agenda'
function formatData(d) { if (!d) return ''; try { return new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR'); } catch { return d; } }

export default function AdminFinanceiro() {
    useStoreSync();
    const action = useAction();
    const [periodo, setPeriodo] = useState('mes');
    const [tab, setTab] = useState('transacoes');

    // Nova despesa
    const [despDescricao, setDespDescricao] = useState('');
    const [despValor, setDespValor] = useState('');
    const [despCategoria, setDespCategoria] = useState('despesa');

    // Supabase data
    const sb = isSupabaseConfigured();
    const { appointments: sbApps, loading, error, refetch } = useSupabaseAppointments();

    // ═══ Calcular dados financeiros direto dos agendamentos concluídos ═══
    const hoje = new Date(bahiaDate() + 'T12:00:00');
    const hojeStr = bahiaDate(hoje);

    function getInicioPeriodo() {
        if (periodo === 'dia') return hojeStr;
        if (periodo === 'semana') {
            const d = new Date(hoje);
            d.setDate(hoje.getDate() - 6);
            return calendarDate(d);
        }
        if (periodo === 'mes') {
            return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`;
        }
        return '2020-01-01';
    }

    const inicioPeriodo = getInicioPeriodo();

    // Agendamentos concluídos = ENTRADAS financeiras
    const concluidos = sb
        ? sbApps.filter(a => a.status === 'concluido' || a.status === STATUS.CONCLUIDO)
        : [];

    // Filtrar por período
    const concluidosPeriodo = concluidos.filter(a => {
        const d = (a.data || a.criadoEm || '').slice(0, 10);
        return d >= inicioPeriodo && d <= hojeStr;
    });

    // Entradas do financialStore (despesas manuais)
    const despesasStore = financialStore.getSaidas();
    const despesasPeriodo = despesasStore.filter(t => {
        const d = t.criadoEm ? bahiaDate(new Date(t.criadoEm)) : '';
        return d >= inicioPeriodo && d <= hojeStr;
    });

    // STATS
    const totalEntradas = concluidosPeriodo.reduce((s, a) => s + (a.valorCobrado ?? a.servicoPreco ?? 0), 0);
    const totalSaidas = despesasPeriodo.reduce((s, t) => s + (t.valor || 0), 0);
    const lucro = totalEntradas - totalSaidas;
    const ticketMedio = concluidosPeriodo.length > 0 ? totalEntradas / concluidosPeriodo.length : 0;

    // POR SERVIÇO
    const porServico=Object.create(null);
    concluidosPeriodo.forEach(a => {
        const key = a.servicoNome || 'Serviço';
        if (!porServico[key]) porServico[key] = { total: 0, qtd: 0 };
        porServico[key].total += a.valorCobrado ?? a.servicoPreco ?? 0;
        porServico[key].qtd++;
    });

    // TODAS as transações para a lista (entradas + despesas)
    const todasTransacoes = [
        ...concluidosPeriodo.map(a => ({
            id: a.id,
            tipo: 'entrada',
            descricao: `${a.servicoNome || 'Serviço'} — ${a._clienteNome || 'Cliente'}`,
            valor: a.valorCobrado ?? a.servicoPreco ?? 0,
            formaPagamento: a.formaPagamento || '',
            criadoEm: a.data || a.criadoEm,
        })),
        ...despesasPeriodo.map(t => ({
            id: t.id,
            tipo: 'saida',
            descricao: t.descricao,
            valor: t.valor,
            formaPagamento: t.formaPagamento || '',
            criadoEm: t.criadoEm,
        })),
    ].sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));

    async function addDespesa() {
        if (await action.execute(() => financialStore.registrarDespesa({ descricao: despDescricao, valor: Number(despValor), categoria: despCategoria }), 'Despesa registrada.')) {
            setDespDescricao(''); setDespValor(''); setTab('transacoes');
        }
    }

    return (
 <><Title label="Financeiro"><button className="cta primary" onClick={()=>setTab('nova')}>Lançar despesa <Plus size={18}/></button></Title>
 <DataState loading={loading} error={error||(!action.busy&&tab!=='nova'&&action.error)} retry={refetch}/>
 {action.message&&<p role="status">{action.message}</p>}
 <div className="filter">
                     {[
                        { id: 'dia', label: 'Hoje' },
                        { id: 'semana', label: '7 Dias' },
                        { id: 'mes', label: 'Mês' },
                        { id: 'total', label: 'Total' }
                    ].map(p => (
 <button key={p.id} onClick={()=>setPeriodo(p.id)} aria-pressed={periodo===p.id}>{p.label}</button>))}</div>
 <div key={periodo} className="ledger rise">
 <div className="metric"><span>Entradas</span><strong>{formatPreco(totalEntradas)}</strong></div>
 <div className="metric"><span>Despesas</span><strong>{formatPreco(totalSaidas)}</strong></div>
 <div className="metric"><span>Saldo</span><strong>{formatPreco(lucro)}</strong></div></div>
 <article className="sheet"><div className="panelLabel">Extrato <small>{todasTransacoes.length} movimentos</small></div>
 {todasTransacoes.map(tx=><Pair key={tx.tipo+tx.id} label={tx.descricao+' · '+formatData(tx.criadoEm)+(tx.formaPagamento?' · '+tx.formaPagamento:'')}>{tx.tipo==='saida'?'− ':'+ '}{formatPreco(tx.valor)}</Pair>)}
 {!todasTransacoes.length&&<p className="empty">O extrato está vazio neste período.</p>}</article>
 <details className="extras"><summary>Desempenho por serviço</summary>
 <Pair label="Atendimentos">{concluidosPeriodo.length}</Pair><Pair label="Ticket médio">{formatPreco(ticketMedio)}</Pair>
 {Object.entries(porServico).sort((a,b)=>b[1].total-a[1].total).map(([name,d])=><Pair key={name} label={name+' · '+d.qtd+'×'}>{formatPreco(d.total)}</Pair>)}</details>
 {tab==='nova'&&<Popup label="Lançar despesa" kicker="Financeiro" close={()=>setTab('transacoes')} busy={action.busy}><DataState error={action.error}/>
                     <div className="space-y-6">
                        <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">Descrição da Despesa *</label>
                            <input type="text" value={despDescricao} onChange={e => setDespDescricao(e.target.value)} className="w-full bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none transition-colors" placeholder="Ex: Fornecedor de Pomadas" />
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">Valor (R$) *</label>
                                <input type="number" value={despValor} onChange={e => setDespValor(e.target.value)} className="w-full bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none transition-colors" placeholder="0.00" />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">Categoria Operacional</label>
                                <select value={despCategoria} onChange={e => setDespCategoria(e.target.value)} className="w-full bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none appearance-none cursor-pointer uppercase text-xs tracking-widest">
                                    <option value="despesa">Despesa Geral</option>
                                    <option value="produto">Compra de Produto</option>
                                    <option value="equipamento">Equipamento/Ferramenta</option>
                                    <option value="aluguel">Aluguel/Imóvel</option>
                                    <option value="outro">Outro</option>
                                </select>
                            </div>
                        </div>
                        <button onClick={addDespesa} disabled={action.busy || !despDescricao.trim() || Number(despValor) <= 0} className="w-full bg-primary text-black py-4 mt-4 font-display font-bold uppercase text-xs tracking-[0.3em] hover:bg-white transition-colors disabled:opacity-30 disabled:hover:bg-primary disabled:cursor-not-allowed flex items-center justify-center gap-3">
                            <Plus size={16} /> Confirmar Cadastro
                        </button>
                    </div>
 </Popup>}</>)}
