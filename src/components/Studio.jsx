import settingsStore from '../stores/settingsStore'
import { useState, useLayoutEffect } from 'react'
import { Bell, PanelLeft, LogOut, Menu, ArrowLeft } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth'
import { useAction } from '../hooks/useAction'
import { useStoreSync } from '../hooks/useStore'
import { bahiaDate } from '../lib/bookingRules'
import notificationStore from '../stores/notificationStore'
import Drawer from './Drawer'
import DataState from './DataState'
import { Avatar } from './PhotoUpload'

export default function Studio({ items, admin = false, children }) {
  const [showMenu, setMenu] = useState(false)
  const [compact, setCompact] = useState(false)
  const { user, logout } = useAuth()
  useStoreSync()
  const action = useAction()
  const navigate = useNavigate()
  const location = useLocation()
  const current = location.pathname + location.hash
  const count = admin && settingsStore.get().showAlerts===false ? 0 : admin ? notificationStore.getContadorAdmin() : notificationStore.getContadorCliente(user.id)
  const alerts = admin ? '/admin/notificacoes' : '/painel#avisos'
  const initials = ((user.nome?.[0] || '') + (user.sobrenome?.[0] || '')).toUpperCase()
  const date = bahiaDate()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [current])
  const nav = items.map(({ label, path, icon: Icon }) => (
    <Link
      key={path}
      to={path}
      onClick={() => setMenu(false)}
      className="navEntry"
      aria-label={label}
      title={label}
      aria-current={current === path ? 'page' : undefined}
    >
      <Icon size={19} />
      <span>{label}</span>
      {path === alerts && count > 0 && <b>{count}</b>}
    </Link>
  ))
  const exit = (
    <button
      type="button"
      className="account"
      aria-label="Sair"
      disabled={action.busy}
      onClick={() => {
        setMenu(false)
        action.execute(() => logout(() => navigate('/', { replace: true })))
      }}
    >
      <LogOut size={16} /> Sair
    </button>
  )
  return (
    <div className="px">
      <div className={'panel ' + (compact ? 'compact' : '')}>
        <header className="head">
          <Link className="logo" to="/">
            <span>pixico</span>
            <span>barber</span>
          </Link>
          <span className="mode caps">{admin ? 'Administração' : 'Área do cliente'}</span>
          <div className="hgroup">
            <Link className="bell" to={alerts} aria-label={'Notificações, ' + count + ' não lidas'}>
              <Bell size={19} />
              {count > 0 && <i />}
            </Link>
            <Link
              to={admin ? '/admin/configuracoes' : '/painel#meus-dados'}
              aria-label={admin ? 'Conta' : 'Perfil'}
              className="profile-link"
            >
              <Avatar size="sm" src={user.fotoUrl || user.photoUrl} initials={initials} />
            </Link>
            {exit}
          </div>
        </header>
        <div className="shell">
          <aside className="side">
            <div className="sideLogo">
              <button
                onClick={() => setCompact(!compact)}
                aria-label={compact ? 'Expandir menu' : 'Recolher menu'}
              >
                <PanelLeft size={20} />
              </button>
              <span>Menu</span>
            </div>
            <nav aria-label="Áreas do painel">{nav}</nav>
          </aside>
          <main className="dash">
            <div className="panelKicker">
              <button className="account drawerBtn" onClick={() => setMenu(true)}>
                <Menu size={18} />
                Menu
              </button>
              <div className="caps">
                <i />
                {new Date(date + 'T12:00:00Z')
                  .toLocaleDateString('pt-BR', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'America/Bahia',
                  })
                  .replaceAll('.', '')}
              </div>
            </div>
            <DataState loading={action.busy} error={action.error} />
            <div className="studio-page" key={current + location.search}>
              {children}
            </div>
            <div className="bottomlinks">
              <Link className="account" to="/">
                <ArrowLeft size={18} />
                Voltar ao site
              </Link>
              {admin ? (
                <Link className="account" to="/admin/disponibilidade">
                  Disponibilidade
                </Link>
              ) : (
                <Link className="account" to="/painel#meus-dados">
                  Meus dados
                </Link>
              )}
            </div>
          </main>
        </div>
        {showMenu && (
          <Drawer close={() => setMenu(false)} label={admin ? 'Administração' : 'Área do cliente'}>
            {nav}
            <Link className="navEntry" to="/">
              <ArrowLeft />
              Voltar ao site
            </Link>
          </Drawer>
        )}
      </div>
    </div>
  )
}
