import ConfirmBooking from '../components/ConfirmBooking'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  History,
  Bell,
  UserRound,
  ArrowUpRight,
  ChevronRight,
  Clock,
} from 'lucide-react'
import { useAuth } from '../context/auth'
import notificationStore from '../stores/notificationStore'
import { useAction } from '../hooks/useAction'
import DataState from '../components/DataState'
import { STATUS_CONFIG } from '../data/models'
import { useStoreSync } from '../hooks/useStore'
import { useSupabaseAppointments, updateAppointmentSupabase, updateProfileSupabase } from '../hooks/useSupabase'
import PhotoUpload from '../components/PhotoUpload'
import ClientEditBooking from '../components/ClientEditBooking'
import Studio from '../components/Studio'
import { editableUntilPreviousDay } from '../lib/bookingWindow'
import { active, agendaScope, chronological, formatDate, price, shortDate, effectiveDate } from '../lib/agenda'

const pages = [
  ['', 'Visão geral', LayoutDashboard],
  ['#meus-agendamentos', 'Meus horários', CalendarDays],
  ['#historico', 'Histórico', History],
  ['#avisos', 'Notificações', Bell],
  ['#meus-dados', 'Meu perfil', UserRound],
].map(([hash, label, icon]) => ({ path: '/painel' + hash, label, icon, hash }))

export default function DashboardPage() {
  const { user, refreshUser } = useAuth()
  const [decision, setDecision] = useState(null)
  const [editing, setEditing] = useState(null)
  useStoreSync()
  const action = useAction()
  const { appointments, loading, error, refetch } = useSupabaseAppointments()
  const mine = appointments.filter((a) => a.clienteId === user.id)
  const scope = agendaScope()
  const upcoming = (a) => active(a) && scope(a) === 'agenda'
  const next = mine.filter(upcoming).sort(chronological)
  const past = mine.filter((a) => !upcoming(a)).sort((a, b) => chronological(b, a))
  const alerts = notificationStore.getParaCliente(user.id).sort((a, b) => b.criadoEm?.localeCompare(a.criadoEm))
  const hash = useLocation().hash
  const page = pages.find((p) => p.hash === hash) || pages[0]
  const home = !page.hash
  const title = home ? 'Olá, ' + user.nome : page.label
  function update(a, status) {
    return action.execute(
      async () => {
        await updateAppointmentSupabase(a.id, { status })
        await refetch()
      },
      status === 'confirmado' ? 'Novo horário confirmado.' : 'Agendamento cancelado.',
    )
  }
  function card(a) {
    const proposal = a.status === 'aguardando_cliente' && a.sugestaoNovaData
    return (
      <article className="ticket" key={a.id}>
        <img className="tools" alt="" src="/hero_bg.png" />
        <div className="ticketBody">
          <div className="caps">
            {proposal ? 'Novo horário sugerido' : a === next[0] ? 'Próximo horário' : 'Na agenda'}
          </div>
          <strong>{shortDate(proposal ? a.sugestaoNovaData : a.data)}</strong>
          <div className="bigtime">{proposal ? a.sugestaoNovaFaixa?.slice(0, 5) : a.faixaInicio}</div>
          <div className="job">
            {a.servicoNome} <span>·</span> {price(a.servicoPreco)}
            {a.faixaFim && !proposal ? ' · até ' + a.faixaFim : ''}
          </div>
          <span className={'status ' + (['confirmado', 'remarcado'].includes(a.status) ? '' : 'waiting')}>
            <Clock size={14} />
            {STATUS_CONFIG[a.status]?.label}
          </span>
          {proposal && (
            <p className="text-sm mb-4">
              Pedido original em {formatDate(a.data)} às {a.faixaInicio}
            </p>
          )}
          <div className="ticketbar">
            {editableUntilPreviousDay(a) && (
              <button disabled={action.busy} className="account" onClick={() => setEditing(a)}>
                Alterar <ArrowUpRight size={17} />
              </button>
            )}
            {proposal && (
              <button disabled={action.busy} className="account" onClick={() => update(a, 'confirmado')}>
                Aceitar {formatDate(a.sugestaoNovaData)} {a.sugestaoNovaFaixa}
              </button>
            )}
            <button disabled={action.busy} className="ink" onClick={() => setDecision({ booking: a })}>
              Cancelar
            </button>
          </div>
        </div>
      </article>
    )
  }
  const history = (
    <article className="history">
      <div className="panelLabel">
        Histórico <History size={20} />
      </div>
      {past.slice(0, home ? 3 : undefined).map((a) => (
        <details key={a.id} className="visit">
          <summary className="hist">
            <span>
              {a.servicoNome}
              <small>
                {formatDate(effectiveDate(a))} · <span>{STATUS_CONFIG[a.status]?.label}</span>
              </small>
            </span>
            <ChevronRight size={17} />
          </summary>
          <div className="rise">
            {a.faixaInicio} · {price(a.valorCobrado ?? a.servicoPreco)}
            {a.motivoRejeicao && <p>{a.motivoRejeicao}</p>}
            {active(a) && <p>Horário passado, sem baixa registrada.</p>}
          </div>
        </details>
      ))}
      {!past.length && !error && !loading && <p className="empty">Seu histórico aparecerá aqui.</p>}
      {home && (
        <Link to="/painel#historico" className="account">
          Ver histórico completo <ArrowUpRight size={17} />
        </Link>
      )}
    </article>
  )
  return (
    <Studio items={pages}>
      <div className="dashTitle">
        <h1 className={title.length > 10 ? 'long' : ''}>
          {title}
          <span aria-hidden="true">.</span>
        </h1>
        {['', '#meus-agendamentos', '#historico'].includes(page.hash) && (
          <Link to="/agendar" className="cta primary">
            <span>Novo horário</span>
            <ArrowUpRight size={18} />
          </Link>
        )}
      </div>
      <DataState
        loading={(loading && !mine.length) || action.busy}
        error={error || action.error}
        retry={refetch}
      />
      {action.message && (
        <p role="status" className="text-green-400 mb-4">
          {action.message}
        </p>
      )}
      {home && alerts.some((n) => !n.lida) && (
        <Link to="/painel#avisos" className="account mb-5">
          <Bell size={17} />
          Você tem {alerts.filter((n) => !n.lida).length} aviso(s) <ChevronRight size={16} />
        </Link>
      )}
      {(home || hash === '#meus-agendamentos') && (
        <div className={home ? 'customer' : 'ticket-list'}>
          <div className="ticket-list">
            {next.map(card)}
            {!next.length && !error && !loading && (
              <article className="ticket">
                <img className="tools" alt="" src="/hero_bg.png" />
                <div className="ticketBody">
                  <div className="caps">Minha agenda</div>
                  <strong>Sem horário marcado</strong>
                  <Link className="cta primary" to="/agendar">
                    Agendar agora <ArrowUpRight />
                  </Link>
                </div>
              </article>
            )}
          </div>
          {home && history}
        </div>
      )}
      {hash === '#historico' && history}
      {hash === '#avisos' && (
        <article className="sheet">
          <div className="panelLabel">
            Avisos{' '}
            <button
              className="account"
              disabled={action.busy || !alerts.some((n) => !n.lida)}
              onClick={() => action.execute(() => notificationStore.marcarTodasLidas(user.id))}
            >
              Marcar como lidas
            </button>
          </div>
          {alerts.map((n) => (
            <div key={n.id} className="summary">
              <div>
                <b>{n.titulo}</b>
                <p className="text-zinc-400">{n.mensagem}</p>
              </div>
              {!n.lida && (
                <button
                  className="account"
                  disabled={action.busy}
                  onClick={() => action.execute(() => notificationStore.marcarLida(n.id))}
                >
                  Lida
                </button>
              )}
            </div>
          ))}
          {!alerts.length && <p className="empty">Nenhuma notificação.</p>}
        </article>
      )}
      {hash === '#meus-dados' && (
        <article className="sheet">
          <div id="meus-dados" className="border-t border-white/5 pt-20 scroll-mt-28">
            <h2 className="font-display font-bold text-xl sm:text-2xl uppercase tracking-tighter mb-8 flex items-center gap-4 text-white">
              <div className="w-1 h-5 bg-primary" /> Meus Dados
            </h2>

            <div className="bg-black border border-white/5 p-8 md:p-12">
              {/* Foto de perfil */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8 mb-12 pb-12 border-b border-white/5">
                <div className="relative group cursor-pointer w-fit">
                  <PhotoUpload
                    value={user?.fotoUrl || ''}
                    onChange={(newFoto) =>
                      action.execute(async () => {
                        await updateProfileSupabase(user.id, { foto_url: newFoto })
                        await refreshUser()
                      }, 'Foto atualizada.')
                    }
                    initials={(user?.nome?.[0] || '') + (user?.sobrenome?.[0] || '')}
                    required
                    size="lg"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-black/50 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-white">Trocar</span>
                  </div>
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg uppercase tracking-widest text-white mb-2">
                    Avatar do Perfil
                  </h3>
                  <p className="font-modern text-xs text-zinc-500 uppercase tracking-widest">
                    Clique na foto para alterar a imagem.
                  </p>
                </div>
              </div>

              <div className="border border-white/10 bg-zinc-950 px-5 py-5 mb-8">
                <label className="flex items-start gap-4 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 accent-primary"
                    checked={user?.whatsappOptIn === true}
                    disabled={action.busy}
                    onChange={(e) => {
                      const allow = e.target.checked
                      void action.execute(
                        async () => {
                          await updateProfileSupabase(user.id, { whatsapp_opt_in: allow })
                          await refreshUser()
                        },
                        allow ? 'Avisos por WhatsApp autorizados.' : 'Avisos por WhatsApp desativados.',
                      )
                    }}
                    aria-label="Receber notificações de agendamentos pelo WhatsApp"
                  />
                  <span className="text-sm text-zinc-300 leading-relaxed">
                    <strong className="text-white block mb-1">Notificações pelo WhatsApp (opcional)</strong>
                    Receber confirmações, mudanças, cancelamentos e lembretes da PIXICO BARBER no número
                    cadastrado. Você pode revogar esta autorização aqui. Os e-mails continuam funcionando
                    normalmente.
                  </span>
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600 block mb-3">
                    Nome Completo
                  </span>
                  <span className="font-modern text-lg text-white">
                    {user?.nome} {user?.sobrenome}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600 block mb-3">
                    E-mail
                  </span>
                  <span className="font-modern text-lg text-white">{user?.email}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600 block mb-3">
                    WhatsApp
                  </span>
                  <span className="font-modern text-lg text-white">{user?.whatsapp}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600 block mb-3">
                    Membro desde
                  </span>
                  <span className="font-modern text-lg text-white">
                    {user?.criadoEm ? new Date(user.criadoEm).toLocaleDateString('pt-BR') : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </article>
      )}
      {decision && (
        <ConfirmBooking
          item={decision}
          action={action}
          close={() => setDecision(null)}
          confirm={async () => {
            if (await update(decision.booking, 'cancelado_cliente')) setDecision(null)
          }}
        />
      )}
      {editing && (
        <ClientEditBooking
          appointment={editing}
          user={user}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null)
            await refetch()
          }}
        />
      )}
    </Studio>
  )
}
