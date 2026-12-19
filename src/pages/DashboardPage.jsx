import { Status, Pair, Popup, Switch } from '../components/StudioKit'
import ConfirmBooking from '../components/ConfirmBooking'
import { useState } from 'react'
import { Link, useLocation,useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CalendarDays,
  History,
  Bell,
  UserRound,
  ArrowUpRight,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../context/auth'
import notificationStore from '../stores/notificationStore'
import { useAction } from '../hooks/useAction'
import DataState from '../components/DataState'
import { STATUS_CONFIG } from '../data/models'
import { useStoreSync } from '../hooks/useStore'
import { useSupabaseAppointments, updateAppointmentSupabase, updateProfileSupabase } from '../hooks/useSupabase'
import PhotoUpload from '../components/PhotoUpload'
import BookingDialog from '../components/BookingDialog'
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
  const { user, refreshUser,logout } = useAuth()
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
 const navigate=useNavigate()
 const [detail,open]=useState(null)
 const item=next.find(a=>a.id===detail)
 const actions=a=><div className="ticketbar">
             {editableUntilPreviousDay(a) && (
              <button disabled={action.busy} className="account" onClick={() => {open(null);setEditing(a)}}>
                Remarcar <ArrowUpRight size={17} />
              </button>
            )}
            {a.status==="aguardando_cliente" && a.sugestaoNovaData && (
              <button disabled={action.busy} className="account" onClick={() => update(a, 'confirmado')}>
                Aceitar {formatDate(a.sugestaoNovaData)} {a.sugestaoNovaFaixa}
              </button>
            )}
            <button disabled={action.busy} className="ink" onClick={() => {open(null);setDecision({booking:a})}}>
              Cancelar
            </button>
 </div>
 const list=home?next.slice(1):next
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
          </div><Status item={a}/>          {proposal && (
            <p className="text-sm mb-4">
              Pedido original em {formatDate(a.data)} às {a.faixaInicio}
            </p>
          )}<div className="ticketbar">
 <button className="account" onClick={()=>open(a.id)}>Ver detalhes <ArrowUpRight size={17}/></button>
             {editableUntilPreviousDay(a) && (
              <button disabled={action.busy} className="account" onClick={() => setEditing(a)}>
                Remarcar <ArrowUpRight size={17} />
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
 {home&&(<div className="customer"><div className="ticket-list">
 {next[0]&&card(next[0])}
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
 {(hash==='#meus-agendamentos'||(home&&list.length>0))&&<article className="sheet">
 <div className="panelLabel">{home?'Também na agenda':'Próximos horários'}<CalendarDays size={19}/></div>
 {list.map(a=><button className="bookingRow" key={a.id} onClick={()=>open(a.id)}><time>{a.sugestaoNovaFaixa&&a.status==='aguardando_cliente'?a.sugestaoNovaFaixa.slice(0,5):a.faixaInicio}</time><span className="who">{a.servicoNome}<small>{shortDate(a.status==='aguardando_cliente'&&a.sugestaoNovaData||a.data)}</small></span><Status item={a}/><ChevronRight size={16}/></button>)}
 {!list.length&&!loading&&!error&&<p className="empty">Sem horário marcado.</p>}
 </article>}
 {item&&<Popup label={item.servicoNome} kicker="Detalhes do horário" close={()=>open(null)} busy={action.busy}>
 <Pair label="Data">{formatDate(item.data)}</Pair><Pair label="Horário">{item.faixaInicio}{item.faixaFim?' – '+item.faixaFim:''}</Pair>
 <Pair label="Preço">{price(item.servicoPreco)}</Pair><Pair label="Situação">{STATUS_CONFIG[item.status]?.label}</Pair>
 {item.observacaoCliente&&<Pair label="Observação">{item.observacaoCliente}</Pair>}
 {item.status==='aguardando_cliente'&&<Pair label="Proposta">{formatDate(item.sugestaoNovaData)} · {item.sugestaoNovaFaixa}</Pair>}
 <DataState error={action.error}/>{actions(item)}
 </Popup>}
       {hash === '#avisos' && (
        <article className="sheet">
          <div className="panelLabel">
            Caixa de entrada
            <button
              className="account"
              disabled={action.busy || !alerts.some((n) => !n.lida)}
              onClick={() => action.execute(() => notificationStore.marcarTodasLidas(user.id))}
            >
              Marcar como lidas
            </button>
          </div>
          {alerts.map((n) => (
            <div key={n.id} className="summary inbox-entry">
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
 <div className="customer profile-sheets">
 <article className="sheet"><div className="panelLabel">Meus dados</div>
 <div className="hist"><span>{user.nome} {user.sobrenome}<small>Alterar avatar</small></span>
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
                    size="sm"
                  />
 </div>
 <Pair label="E-mail">{user.email}</Pair><Pair label="Telefone">{user.whatsapp}</Pair>
 <Pair label="Membro desde">{user.criadoEm?new Date(user.criadoEm).toLocaleDateString('pt-BR'):'—'}</Pair></article>
 <article className="sheet"><div className="panelLabel">Preferências</div>
 <Switch title="WhatsApp" text="Receber confirmações, mudanças, cancelamentos e lembretes no número cadastrado. Você pode desativar os avisos aqui." checked={user.whatsappOptIn===true} busy={action.busy} onChange={allow=>action.execute(async()=>{
 await updateProfileSupabase(user.id,{whatsapp_opt_in:allow});await refreshUser()
 },allow?'Avisos por WhatsApp autorizados.':'Avisos por WhatsApp desativados.')}/>
 <button className="account" disabled={action.busy} onClick={()=>action.execute(()=>logout(()=>navigate('/',{replace:true})))}><LogOut size={17}/> Sair da conta</button></article></div>)}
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
        <BookingDialog
          appointment={editing}
          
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
