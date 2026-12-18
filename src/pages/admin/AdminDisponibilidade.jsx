import DayOverrideEditor from '../../components/DayOverrideEditor'
import { CalendarInput } from '../../components/CalendarPicker'
import { formatDate } from '../../lib/agenda'
import { useState, useRef } from 'react'
import { useAction } from '../../hooks/useAction'
import DataState from '../../components/DataState'
import { calendarDate, bahiaDate } from '../../lib/bookingRules'
import availabilityStore from '../../stores/availabilityStore'
import { useStoreSync } from '../../hooks/useStore'
import { Calendar, Lock, Unlock, ChevronLeft, ChevronRight, Settings, Save, Plus, Trash2 } from 'lucide-react'

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export default function AdminDisponibilidade() {
  useStoreSync()
  const [mesAtual, setMesAtual] = useState(() => new Date(bahiaDate() + 'T12:00:00'))
  const [period, setPeriod] = useState(false)
  const [end, setEnd] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const touch = useRef(null)
  const details = useRef(null)
  // Consume horizontal month swipes before mobile browsers start a fling.
  // A vertical drag still scrolls the page and two fingers stay available for zoom.
  function trackMonth(node) {
    const move = (event) => {
      if (!touch.current || event.touches.length !== 1) return
      const dx = Math.abs(event.touches[0].clientX - touch.current.clientX)
      const dy = Math.abs(event.touches[0].clientY - touch.current.clientY)
      if (dx > 8 && dx > dy * 2 && event.cancelable) event.preventDefault()
    }
    node.addEventListener('touchmove', move, { passive: false })
    return () => node.removeEventListener('touchmove', move)
  }
  function month(delta) {
    if (action.busy) return
    setMesAtual((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1))
    if (!period) setDiaSel(null)
    setConfirming(null)
  }
  function choose(date) {
    setConfirming(null)
    if (period && diaSel && !end) {
      setEnd(date > diaSel ? date : diaSel)
      setDiaSel(date > diaSel ? diaSel : date)
    } else {
      setDiaSel(date)
      setEnd(null)
    }
    if (!period || (diaSel && !end))
      requestAnimationFrame(() => {
        if (innerWidth < 1024) details.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      })
  }
  async function apply() {
    const ok = await action.execute(
      () => availabilityStore.setRange(diaSel, end, confirming),
      (confirming ? 'Período aberto' : 'Período fechado') +
        ' de ' +
        formatDate(diaSel) +
        ' a ' +
        formatDate(end) +
        '.',
    )
    if (ok) {
      setDiaSel(null)
      setEnd(null)
      setConfirming(null)
    }
  }
  const [diaSel, setDiaSel] = useState(null)
  const [tab, setTab] = useState('calendario') // calendario | config

  // Config state
  const action = useAction()
  const [draft, setConfig] = useState(null)
  const config = draft || availabilityStore.getConfig()
  const [feriaInicio, setFeriaInicio] = useState('')
  const [feriaFim, setFeriaFim] = useState('')
  const [bloqData, setBloqData] = useState('')
  const [bloqMotivo, setBloqMotivo] = useState('')

  // Leitura reativa: recalcula sempre que storeTick muda
  const today = bahiaDate()

  function getDiasCalendario() {
    const ano = mesAtual.getFullYear()
    const mes = mesAtual.getMonth()
    const primeiroDia = new Date(ano, mes, 1).getDay()
    const totalDias = new Date(ano, mes + 1, 0).getDate()

    const dias = []
    for (let i = 0; i < primeiroDia; i++) dias.push(null)
    for (let d = 1; d <= totalDias; d++) {
      const data = new Date(ano, mes, d)
      const chave = calendarDate(data)
      const info = availabilityStore.getDay(chave)
      dias.push({
        dia: d,
        data: chave,
        passado: chave < today,
        disponivel: info?.disponivel,
        motivo: info?.motivo,
        faixas: info?.faixas || [],
      })
    }
    return dias
  }

  async function toggleDia(dateStr, atualDisponivel) {
    await action.execute(
      () =>
        atualDisponivel
          ? availabilityStore.closeDay(dateStr, 'Fechado pelo admin')
          : availabilityStore.openDay(dateStr),
      'Disponibilidade atualizada.',
    )
  }
  async function salvarConfig() {
    await action.execute(() => availabilityStore.saveConfig(config), 'Regras salvas.')
  }
  async function addBloqueio() {
    if (!bloqData) return
    if (await action.execute(() => availabilityStore.addBloqueioEspecial(bloqData, bloqMotivo || 'Bloqueado'))) {
      setBloqData('')
      setBloqMotivo('')
      setConfig(null)
    }
  }
  async function addFerias() {
    if (!feriaInicio || !feriaFim) return
    if (await action.execute(() => availabilityStore.addFerias(feriaInicio, feriaFim))) {
      setFeriaInicio('')
      setFeriaFim('')
      setConfig(null)
    }
  }

  if (!config) return <DataState loading />
  const dayInfo = diaSel ? availabilityStore.getDay(diaSel) : null

  return (
    <div className="p-6 md:p-10 max-w-[1600px] mx-auto">
      <div className="change-state">
        <DataState error={action.error} loading={action.busy} />
      </div>
      {action.message && (
        <p role="status" className="text-green-400 mb-4">
          {action.message}
        </p>
      )}
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[1em] text-primary mb-3 block">Gestão</span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl md:text-5xl uppercase tracking-tighter">
            Disponibilidade
          </h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 mb-8 availability-tabs">
        {[
          { id: 'calendario', label: 'Agenda & Horários', icon: Calendar },
          { id: 'config', label: 'Configurações de Regras', icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-b-2 font-display flex items-center gap-3 ${tab === t.id ? 'border-primary text-primary' : 'border-transparent text-zinc-500 hover:text-white'}`}
          >
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'calendario' && (
        <div className="availability-grid">
          {/* Calendar Grid */}
          <div
            className="sheet month-sheet" ref={trackMonth} onTouchCancel={() => { touch.current = null }}
            onTouchStart={(e) => {
              touch.current = e.touches.length === 1 ? e.touches[0] : null
            }}
            onTouchEnd={(e) => {
              if (!touch.current) return
              const dx = e.changedTouches[0].clientX - touch.current.clientX,
                dy = e.changedTouches[0].clientY - touch.current.clientY
              if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) month(dx < 0 ? 1 : -1)
              touch.current = null
            }}
          >
            <div className="scope-bar">
              {['Um dia', 'Período'].map((label, i) => (
                <button
                  key={label}
                  disabled={action.busy}
                  aria-pressed={period === !!i}
                  onClick={() => {
                    setPeriod(!!i)
                    setDiaSel(null)
                    setEnd(null)
                    setConfirming(null)
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="scope-info" aria-live="polite">
              {period
                ? diaSel && !end
                  ? 'Início em ' + formatDate(diaSel) + '. Escolha o último dia.'
                  : 'Toque no primeiro e no último dia do período.'
                : 'Escolha um dia para editar o expediente ou um horário.'}
            </p>
            <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
              <button
                aria-label="Mês anterior"
                disabled={action.busy}
                onClick={() => month(-1)}
                className="text-zinc-500 hover:text-primary transition-colors p-2 -ml-2"
              >
                <ChevronLeft size={24} />
              </button>
              <span className="font-display font-bold uppercase tracking-widest text-sm sm:text-lg">
                {MESES[mesAtual.getMonth()]} {mesAtual.getFullYear()}
              </span>
              <button
                aria-label="Mês seguinte"
                disabled={action.busy}
                onClick={() => month(1)}
                className="text-zinc-500 hover:text-primary transition-colors p-2 -mr-2"
              >
                <ChevronRight size={24} />
              </button>
            </div>
            <div className="month-map grid grid-cols-7 gap-1 rise" key={mesAtual.toISOString()}>
              {DIAS_SEMANA.map((d) => (
                <div
                  key={d}
                  className="text-center text-[10px] font-bold uppercase tracking-widest text-zinc-600 py-3"
                >
                  {d}
                </div>
              ))}
              {getDiasCalendario().map((item, i) => {
                if (!item) return <div key={`e-${i}`} className="aspect-square" />
                const sel = item.data === diaSel || item.data === end
                return (
                  <button
                    key={item.data}
                    data-date={item.data}
                    title={formatDate(item.data) + (item.disponivel ? ' · Aberto' : ' · Fechado')}
                    aria-pressed={sel || !!(end && item.data > diaSel && item.data < end)}
                    onClick={() => choose(item.data)}
                    disabled={item.passado || action.busy}
                    className={`aspect-square flex flex-col items-center justify-center text-sm font-modern transition-all relative border ${
                      item.passado
                        ? 'text-zinc-800 border-transparent cursor-not-allowed'
                        : sel
                          ? 'bg-primary text-black border-primary font-bold shadow-[0_0_20px_rgba(255,255,255,0.1)] z-10'
                          : item.disponivel
                            ? 'bg-white/[0.02] text-white hover:bg-white/[0.05] border-white/5 hover:border-white/20'
                            : 'bg-red-500/5 text-red-500/50 border-red-500/10 hover:border-red-500/30'
                    }`}
                  >
                    <span className={sel ? 'text-black' : ''}>{item.dia}</span>
                    {!item.passado && !item.disponivel && <Lock size={10} className="mt-1 opacity-50" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Day detail panel */}
          <div className="sheet h-fit day-detail" ref={details} key={diaSel + String(end)}>
            {period ? (
              <div className="rise">
                <div className="panelLabel">
                  Período <Calendar size={20} />
                </div>
                <p className="py-6">
                  {formatDate(diaSel) || 'Início'} — {formatDate(end) || 'Fim'}
                </p>
                {end && (
                  <>
                    <p className="text-sm text-zinc-300 mb-6">
                      Inclui as duas datas. Se o bloqueio afetar uma reserva, todo o período será mantido como
                      está.
                    </p>
                    {confirming === null ? (
                      <div className="period-buttons">
                        <button disabled={action.busy} onClick={() => setConfirming(false)}>
                          <Lock size={15} />
                          Fechar período
                        </button>
                        <button disabled={action.busy} onClick={() => setConfirming(true)}>
                          <Unlock size={15} />
                          Abrir período
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="mb-4">
                          {confirming
                            ? 'Abrir todos os dias, inclusive folgas? Os horários personalizados serão preservados.'
                            : 'Fechar todos os dias selecionados?'}
                        </p>
                        <div className="period-buttons">
                          <button disabled={action.busy} onClick={apply}>
                            Confirmar {confirming ? 'abertura' : 'fechamento'}
                          </button>
                          <button disabled={action.busy} onClick={() => setConfirming(null)}>
                            Voltar
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : diaSel ? (
              <>
                <h3 className="font-display font-bold text-xl uppercase tracking-tighter mb-2">
                  {diaSel.split('-').reverse().join('/')}
                </h3>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest mb-8 flex items-center gap-2 ${dayInfo?.disponivel ? 'text-emerald-400' : 'text-red-400'}`}
                >
                  {dayInfo?.disponivel ? (
                    <>
                      <Unlock size={12} /> Aberto para Reservas
                    </>
                  ) : (
                    <>
                      <Lock size={12} /> Fechado — {dayInfo?.motivo || 'Motivo não especificado'}
                    </>
                  )}
                </p>
                <button
                  disabled={action.busy}
                  onClick={() => toggleDia(diaSel, dayInfo?.disponivel)}
                  className={`w-full py-4 font-display font-bold uppercase text-xs tracking-[0.3em] mb-8 flex items-center justify-center gap-3 transition-colors ${
                    dayInfo?.disponivel
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                  }`}
                >
                  {dayInfo?.disponivel ? (
                    <>
                      <Lock size={14} /> Fechar Dia
                    </>
                  ) : (
                    <>
                      <Unlock size={14} /> Abrir Dia
                    </>
                  )}
                </button>

                {dayInfo?.disponivel && dayInfo?.faixas?.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        Horários
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                        {dayInfo.faixas.filter((f) => f.disponivel).length} de {dayInfo.faixas.length} liberados
                      </span>
                    </div>
                    <div className="slot-grid">
                      {dayInfo.faixas.map((f) => (
                        <button
                          key={f.id}
                          aria-label={(f.disponivel ? 'Fechar ' : 'Abrir ') + f.inicio + ' até ' + f.fim}
                          aria-pressed={!f.disponivel}
                          disabled={action.busy}
                          onClick={() =>
                            action.execute(() =>
                              f.disponivel
                                ? availabilityStore.blockSlot(diaSel, f.id)
                                : availabilityStore.unblockSlot(diaSel, f.id),
                            )
                          }
                        >
                          {f.inicio}
                          {!f.disponivel && <Lock size={12} />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <DayOverrideEditor
                  key={diaSel + JSON.stringify(availabilityStore.getOverride(diaSel))}
                  date={diaSel}
                  config={config}
                  action={action}
                />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-16 opacity-50">
                <Calendar size={48} className="text-zinc-600 mb-6" strokeWidth={1} />
                <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">
                  Selecione uma data no calendário
                  <br />
                  para gerenciar a agenda.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="max-w-2xl bg-black border border-white/5 p-8">
          <div className="space-y-12">
            {/* Dias e Horários de Operação */}
            <section>
              <h3 className="font-display font-bold text-lg uppercase tracking-widest border-b border-white/10 pb-4 mb-6">
                Dias de Funcionamento
              </h3>
              <div className="flex gap-3 flex-wrap mb-8">
                {DIAS_SEMANA.map((d, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      setConfig((previous) => {
                        const c = previous || config
                        return {
                          ...c,
                          diasFuncionamento: c.diasFuncionamento.includes(i)
                            ? c.diasFuncionamento.filter((x) => x !== i)
                            : [...c.diasFuncionamento, i],
                        }
                      })
                    }
                    className={`w-12 h-12 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest transition-all ${config.diasFuncionamento.includes(i) ? 'bg-primary text-black shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'bg-white/[0.02] text-zinc-500 border border-white/10 hover:border-white/30 hover:text-white'}`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <h3 className="font-display font-bold text-lg uppercase tracking-widest border-b border-white/10 pb-4 mb-6">
                Expediente
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <InputField
                  label="Abertura"
                  value={config.horarioInicio}
                  onChange={(v) =>
                    setConfig((previous) => {
                      const c = previous || config
                      return { ...c, horarioInicio: v }
                    })
                  }
                  type="time"
                />
                <InputField
                  label="Fechamento (outros dias)"
                  value={config.horarioFim}
                  onChange={(v) =>
                    setConfig((previous) => {
                      const c = previous || config
                      return { ...c, horarioFim: v }
                    })
                  }
                  type="time"
                />
                {[5, 6].map((weekday) => (
                  <InputField
                    key={weekday}
                    label={`Fechamento ${weekday === 5 ? 'sexta-feira' : 'sábado'}`}
                    type="time"
                    value={config.horarioFimPorDia?.[weekday] || config.horarioFim}
                    onChange={(v) =>
                      setConfig((previous) => {
                        const c = previous || config
                        return { ...c, horarioFimPorDia: { ...c.horarioFimPorDia, [weekday]: v } }
                      })
                    }
                  />
                ))}
                <InputField
                  label="Pausa Início"
                  value={config.intervaloAlmoco.inicio}
                  onChange={(v) =>
                    setConfig((previous) => {
                      const c = previous || config
                      return { ...c, intervaloAlmoco: { ...c.intervaloAlmoco, inicio: v } }
                    })
                  }
                  type="time"
                />
                <InputField
                  label="Pausa Fim"
                  value={config.intervaloAlmoco.fim}
                  onChange={(v) =>
                    setConfig((previous) => {
                      const c = previous || config
                      return { ...c, intervaloAlmoco: { ...c.intervaloAlmoco, fim: v } }
                    })
                  }
                  type="time"
                />
              </div>

              <h3 className="font-display font-bold text-lg uppercase tracking-widest border-b border-white/10 pb-4 mb-6">
                Regras de Agendamento
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <p className="text-sm text-zinc-400">
                  Inícios a cada 15 minutos. Sem limite artificial de clientes por dia ou turno.
                </p>
              </div>

              <button
                disabled={action.busy}
                onClick={salvarConfig}
                className="w-full bg-primary text-black py-4 font-display font-bold uppercase text-xs tracking-[0.3em] flex items-center justify-center gap-3 hover:bg-white transition-colors"
              >
                <Save size={16} /> Salvar Regras Globais
              </button>
            </section>

            {/* Bloqueios Especiais */}
            <section className="pt-8 border-t border-white/5">
              <h3 className="font-display font-bold text-lg uppercase tracking-widest mb-6">
                Fechamentos globais
              </h3>
              <p className="text-zinc-500 font-modern text-[11px] uppercase tracking-widest mb-6 leading-relaxed">
                Fechamentos manuais. Exceções individuais de data têm prioridade sobre estes bloqueios.
              </p>

              {config.bloqueiosEspeciais?.length > 0 && (
                <div className="space-y-2 mb-6">
                  {config.bloqueiosEspeciais.map((b) => (
                    <div
                      key={b.data}
                      className="flex items-center justify-between py-4 px-4 bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors"
                    >
                      <span className="font-display font-bold text-white uppercase tracking-wider text-sm">
                        {b.data.split('-').reverse().join('/')}{' '}
                        <span className="text-zinc-500 text-xs ml-2">— {b.motivo}</span>
                      </span>
                      <button
                        disabled={action.busy}
                        onClick={() =>
                          action.execute(async () => {
                            await availabilityStore.removeBloqueioEspecial(b.data)
                            setConfig(null)
                          })
                        }
                        className="text-red-500/50 hover:text-red-400 p-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-4">
                <CalendarInput
                  label="Data do bloqueio"
                  value={bloqData}
                  onChange={setBloqData}
                  className="flex-1"
                />
                <input
                  type="text"
                  value={bloqMotivo}
                  onChange={(e) => setBloqMotivo(e.target.value)}
                  placeholder="Justificativa (OPCIONAL)"
                  className="bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none flex-[2] transition-colors"
                />
                <button
                  onClick={addBloqueio}
                  className="bg-primary/10 text-primary px-8 font-bold hover:bg-primary/20 transition-colors flex items-center justify-center min-h-[50px]"
                >
                  <Plus size={16} />
                </button>
              </div>
            </section>

            {/* Férias */}
            <section className="pt-8 border-t border-white/5">
              <h3 className="font-display font-bold text-lg uppercase tracking-widest mb-6">Recesso / Férias</h3>

              {config.ferias?.length > 0 && (
                <div className="space-y-2 mb-6">
                  {config.ferias.map((f) => (
                    <div
                      key={f.inicio}
                      className="flex items-center justify-between py-4 px-4 bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors"
                    >
                      <span className="font-display font-bold text-white uppercase tracking-wider text-sm">
                        {f.inicio.split('-').reverse().join('/')} <span className="text-zinc-500">→</span>{' '}
                        {f.fim.split('-').reverse().join('/')}
                      </span>
                      <button
                        disabled={action.busy}
                        onClick={() =>
                          action.execute(async () => {
                            await availabilityStore.removeFerias(f.inicio)
                            setConfig(null)
                          })
                        }
                        className="text-red-500/50 hover:text-red-400 p-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-4">
                <CalendarInput
                  label="Início das férias"
                  value={feriaInicio}
                  onChange={setFeriaInicio}
                  className="flex-1"
                />
                <CalendarInput
                  label="Fim das férias"
                  value={feriaFim}
                  onChange={setFeriaFim}
                  minDate={feriaInicio || undefined}
                  className="flex-1"
                />
                <button
                  onClick={addFerias}
                  className="bg-primary/10 text-primary px-8 font-bold hover:bg-primary/20 transition-colors flex items-center justify-center min-h-[50px]"
                >
                  <Plus size={16} />
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}

function InputField({ label, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 block mb-3">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-black border border-white/10 px-4 py-4 text-white font-modern focus:border-primary focus:outline-none transition-colors [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
      />
    </div>
  )
}
