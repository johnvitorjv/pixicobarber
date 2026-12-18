import { useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Drawer({ close, children, label = 'Menu' }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const modal = ref.current
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    modal.showModal()
    return () => {
      modal.close()
      document.body.style.overflow = old
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="px-drawer"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div>
        <div className="drawer-top">
          <span>{label}</span>
          <button onClick={close} aria-label="Fechar menu">
            <X />
          </button>
        </div>
        <nav data-testid="mobile-menu">{children}</nav>
      </div>
    </dialog>
  )
}
