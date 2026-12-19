import {Status} from '../../components/StudioKit'
import settingsStore from '../../stores/settingsStore'
import availabilityStore from '../../stores/availabilityStore'
import {useStoreSync} from '../../hooks/useStore'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, ChevronRight, Star, CalendarRange } from 'lucide-react'
import { STATUS_CONFIG } from '../../data/models'
import DataState from '../../components/DataState'
import { bahiaDate } from '../../lib/bookingRules'
import { addCalendarDays } from '../../lib/bookingWindow'
import { useSupabaseAppointments, useSupabaseClients } from '../../hooks/useSupabase'
import { active, pending, effectiveDate, agendaScope, chronological, shortDate, price } from '../../lib/agenda'
import { prioritizePendingFavorites } from '../../lib/favoriteRequestPriority'

export default function AdminDashboard() {
  const { appointments, loading, error, refetch } = useSupabaseAppointments()
  const clients = useSupabaseClients()
  const [offset, setOffset] = useState(0)
  const [filter, setFilter] = useState('all')
  const today = bahiaDate()
 useStoreSync()
 const dates=[]
 for(let i=0;i<60&&dates.length<5;i++){
 const d=addCalendarDays(today,i)
 if(!i||availabilityStore.getDay(d).disponivel||appointments.some(a=>active(a)&&effectiveDate(a)===d))dates.push(d)
 }
 for(let i=1;dates.length<5;i++)dates.push(addCalendarDays(dates.at(-1),1))
   const day = dates[offset]
  const scope = agendaScope(today)
  const available = appointments.filter((a) => active(a) && scope(a) === 'agenda')
  const review = available.filter(pending)
  const isProposal = (a) => a.status === 'aguardando_cliente'
  const days = dates.map((d) => available.filter((a) => effectiveDate(a) === d))
  const list = days[offset]
  const max = Math.max(1, ...days.map((d) => d.length))
  const shown = prioritizePendingFavorites(
    list
      .filter((a) => filter === 'all' || (filter === 'pending' ? pending(a) : isProposal(a)))
      .sort(chronological),
    settingsStore.get().favoritePriority===false?[]:clients.clients,
  )
  const total = list
    .filter((a) => ['confirmado', 'remarcado'].includes(a.status))
    .reduce((sum, a) => sum + a.servicoPreco, 0)
  const waiting = list.filter(pending).length,
    proposals = list.filter(isProposal).length
  const pick = (i) => {
    setOffset(i)
    setFilter('all')
  }
  const reviewing = appointments.filter((a) => scope(a) === 'recentes' && active(a)).length
  return (
    <>
      <div className="dashTitle">
        <h1>
          Agenda<span>.</span>
        </h1>
        <Link className="cta primary" to="/admin/disponibilidade">
          <span>Disponibilidade</span>
          <CalendarRange size={18} />
        </Link>
      </div>
      <DataState
        loading={(loading && !appointments.length) || (clients.loading && !clients.clients.length)}
        error={error || clients.error}
        retry={() => {
          refetch()
          clients.refetch()
        }}
      />
      <div className="manager">
        <article className="agenda">
          <div className="datebar">
            {dates.map((d, i) => (
              <button
                key={d}
                className="date"
                aria-pressed={offset === i}
                aria-label={shortDate(d)}
                onClick={() => pick(i)}
              >
                <small>{i === 0 ? 'Hoje' : shortDate(d).split(',')[0].slice(0, 3)}</small>
                {d.slice(-2)}
              </button>
            ))}
          </div>
          <div className="filter">
            {[
              ['all', 'Todos', list.length],
              ['pending', 'Pendentes', waiting],
              ['suggest', 'Propostas', proposals],
            ].map(([id, t, n]) => (
              <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {t} · {n}
              </button>
            ))}
          </div>
          <div className="appointments rise" key={day + filter}>
            {shown.map((a) => {
              const client = clients.clients.find((x) => x.id === a.clienteId)
              return (
                <Link
                  className="bookingRow"
                  key={a.id}
                  to={'/admin/agendamentos?reserva=' + encodeURIComponent(a.id)}
                >
                  <time>
                    {isProposal(a) && a.sugestaoNovaFaixa ? a.sugestaoNovaFaixa.slice(0, 5) : a.faixaInicio}
                  </time>
                  <div className="who">
                    {client?.apelido || a._clienteNome} {a._clienteSobrenome?.[0]}
                    {client?.favorito && <Star className="inline ml-1 text-primary" size={12} />}
                    <small>{a.servicoNome}</small>
                  </div><Status item={a}/>                  <ChevronRight size={17} />
                </Link>
              )
            })}
            {!shown.length && !loading && !error && (
              <p className="empty">Nenhum horário {filter === 'all' ? 'para este dia.' : 'com esse filtro.'}</p>
            )}
          </div>
          <Link className="account mt-4" to={'/admin/agendamentos?dia=' + day}>
            Ver o dia completo <ArrowUpRight size={18} />
          </Link>
        </article>
        <aside className="stats">
          <div className="panelLabel">
            Resumo do dia <CalendarDays size={20} />
          </div>
          <div className="stat">
            <small>Previsto · confirmados</small>
            <strong>{price(total)}</strong>
          </div>
          <div className="chart">
            {dates.map((d, i) => (
              <button
                key={d}
                className="bar"
                onClick={() => pick(i)}
                aria-label={'Agenda de ' + shortDate(d)}
                aria-pressed={offset === i}
              >
                <b>{days[i].length}</b>
                <span style={{ height: Math.max(2, (64 * days[i].length) / max) }} />
                <small>{d.slice(-2)}</small>
              </button>
            ))}
          </div>
          <div className="key">Horários por dia · {shortDate(day)}</div>
          {Object.entries({
            Confirmados: list.length - waiting - proposals,
            Pendentes: waiting,
            Propostas: proposals,
          }).map(([k, v]) => (
            <div key={k} className="summary">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </aside>
      </div>
      <div className="shortcuts">
        {[
          ['agendamentos?revisar=1', 'Pedidos para aprovar', review.length],
          ['agendamentos?aba=recentes', 'Últimos 7 dias · em aberto', reviewing],
          ['clientes', 'Clientes', clients.clients.length],
        ].map(([to, t, n]) => (
          <Link key={to} to={'/admin/' + to}>
            <span>{t}</span>
            <b>{n}</b>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </div>
      <details className="all-stats">
        <summary>
          Totais do histórico <ChevronRight size={17} />
        </summary>
        <div className="rise">
          {Object.entries(STATUS_CONFIG).map(([key, status]) => (
            <div className="summary" key={key}>
              <span>{status.label}</span>
              <b>{appointments.filter((a) => a.status === key).length}</b>
            </div>
          ))}
          <div className="summary">
            <b>Todos os agendamentos</b>
            <b>{appointments.length}</b>
          </div>
        </div>
      </details>
    </>
  )
}
