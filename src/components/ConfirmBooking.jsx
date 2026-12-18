import { useLayoutEffect, useRef } from 'react'
import { formatDate } from '../lib/agenda'
import { CalendarDays } from 'lucide-react'

export default function ConfirmBooking({ item, close, confirm, action }) {
  const ref = useRef(null)
  const absent = item.kind === 'absent'
  const a = item.booking
  useLayoutEffect(() => {
    const el = ref.current
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.showModal()
    return () => {
      el.close()
      document.body.style.overflow = before
    }
  }, [])
  return (
    <dialog
      className="decision"
      ref={ref}
      aria-labelledby="decision-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!action.busy) close()
      }}
    >
      <CalendarDays size={24} />
      <h2 id="decision-title">{absent ? 'Registrar falta?' : 'Cancelar agendamento?'}</h2>
      <p>
        {item.admin && a._clienteNome + ' · '}
        {a.servicoNome}
      </p>
      <p>
        {formatDate(a.data)} às {a.faixaInicio}
      </p>
      {action.error && (
        <p role="alert" className="text-red-300">
          {action.error}
        </p>
      )}
      <div>
        <button disabled={action.busy} onClick={close}>
          Voltar
        </button>
        <button disabled={action.busy} onClick={confirm}>
          {absent ? 'Confirmar falta' : 'Confirmar cancelamento'}
        </button>
      </div>
    </dialog>
  )
}
