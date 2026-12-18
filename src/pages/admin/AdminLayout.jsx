import { Outlet } from 'react-router-dom'
import Studio from '../../components/Studio'
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Clock,
  DollarSign,
  Bell,
  Settings,
  Calendar,
  Scissors,
} from 'lucide-react'

const NAV_ITEMS = [
  { path: '/admin', icon: LayoutDashboard, label: 'Visão geral' },
  { path: '/admin/agendamentos', icon: Clock, label: 'Agendamentos' },
  { path: '/admin/calendario', icon: CalendarDays, label: 'Calendário' },
  { path: '/admin/servicos', icon: Scissors, label: 'Serviços' },
  { path: '/admin/clientes', icon: Users, label: 'Clientes' },
  { path: '/admin/disponibilidade', icon: Calendar, label: 'Disponibilidade' },
  { path: '/admin/financeiro', icon: DollarSign, label: 'Financeiro' },
  { path: '/admin/notificacoes', icon: Bell, label: 'Notificações' },
  { path: '/admin/configuracoes', icon: Settings, label: 'Configurações' },
]

export default function AdminLayout() {
  return (
    <Studio items={NAV_ITEMS} admin>
      <Outlet />
    </Studio>
  )
}
