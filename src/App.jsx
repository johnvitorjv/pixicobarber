import { useLayoutEffect, useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUp, Menu, UserRound, Pause, Play } from 'lucide-react'
import { useAuth } from './context/auth'
import { useSupabaseServices } from './hooks/useSupabase'
import { useStoreSync } from './hooks/useStore'
import settingsStore from './stores/settingsStore'
import { gerarLinkWhatsApp } from './data/whatsappTemplates'
import { bahiaDate } from './lib/bookingRules'
import { mountFilm } from './lib/film'
import Winter from './components/Winter'
import Drawer from './components/Drawer'

const chapters = [
  ['home', 'Home'],
  ['sobre', 'Sobre'],
  ['servicos', 'Serviços'],
  ['galeria', 'Galeria'],
  ['contato', 'Contato'],
]
const shots = [
  [3, 'Platinado'],
  [5, 'Freestyle'],
  [1, 'Desenho lateral'],
  [2, 'Acabamento'],
  [0, 'Pixico Barber'],
]
const portrait = '/pixico_owner_about_20261008.jpg'
const bench = '/hero_bg.png'
const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
function Kicker({ children }) {
  return (
    <div className="caps">
      <i />
      {children}
    </div>
  )
}
function Book({ children = 'Agendar horário' }) {
  return (
    <Link className="cta primary" to="/agendar">
      <span>{children}</span>
      <ArrowUpRight size={20} />
    </Link>
  )
}

export default function App() {
  useStoreSync()
  const { user, isAdmin } = useAuth()
  const { nomeNegocio, endereco, whatsappNumero } = settingsStore.get()
  const whatsapp = gerarLinkWhatsApp('Olá! Quero agendar um horário na ' + nomeNegocio + '.')
  const { getVisiveis, error, loading, refetch } = useSupabaseServices()
  const services = getVisiveis('home')
  const [full, setFull] = useState(false)
  const displayed = full ? services : services.slice(0, 4)
  const [menu, setMenu] = useState(false)
  const [short, setShort] = useState(() => window.innerHeight < 500)
  useEffect(() => {
    const resize = () => setShort(window.innerHeight < 500)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const [paused, setPaused] = useState(() => reduced.matches)
  const seasonal = bahiaDate().slice(5, 7) === '12'
  const root = useRef(null)
  useLayoutEffect(() => mountFilm(root.current, paused), [paused, seasonal, short])
  useEffect(() => {
    const change = (e) => setPaused(e.matches)
    reduced.addEventListener('change', change)
    return () => reduced.removeEventListener('change', change)
  }, [])
  function jump(id) {
    const landing = document.getElementById(id)
    if (!landing) return
    let top = landing.getBoundingClientRect().top + window.scrollY
    if (id === 'sobre' && !paused && window.innerHeight >= 500)
      top = document.querySelector('.chapter').offsetHeight - document.querySelector('.stage').offsetHeight
    if (id === 'home') top = 0
    window.scrollTo({ top, behavior: paused ? 'instant' : 'smooth' })
  }
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (chapters.some(([key]) => id === key)) jump(id)
    else window.scrollTo({ top: 0, behavior: 'instant' })
    // Restore the destination only on entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const go = (id) => (event) => {
    event.preventDefault()
    setMenu(false)
    requestAnimationFrame(() => jump(id))
  }
  const links = chapters.map(([id, title]) => (
    <a key={id} className="ink" href={'#' + id} onClick={go(id)}>
      {title}
    </a>
  ))
  const account = isAdmin ? '/admin' : user ? '/painel' : '/login'
  return (
    <div className="px">
      <main className="film" ref={root} key={String(paused) + short}>
        <div className={paused ? 'paused' : ''}>
          <section className="chapter" id="home">
            <div className="stage">
              <div className="aperture">
                <img className="coverPhoto" src="/fachada.webp" fetchPriority="high" alt="Pixico em frente à sua barbearia" />
                <div className="shade" />
                <div className="innerFrame">
                  <img src={portrait} alt="Barbeiro da PIXICO em Itacaranha" />
                </div>
              </div>
              <div className="hero cinema">
                <header className="head">
                  <a href="#home" onClick={go('home')} className="logo" aria-label="Pixico Barber">
                    <span>pixico</span>
                    <span>barber</span>
                  </a>
                  <nav aria-label="Navegação">{links.slice(1)}</nav>
                  <div className="hgroup">
                    <Link className="account" to={account} aria-label="Minha conta">
                      <UserRound size={18} />
                      <span>{user ? 'Meu painel' : 'Minha conta'}</span>
                    </Link>
                    <button
                      type="button"
                      className="motion-switch"
                      aria-label={paused ? 'Ativar animações' : 'Pausar animações'}
                      onClick={() => setPaused(!paused)}
                    >
                      {paused ? <Play size={15} /> : <Pause size={15} />}
                    </button>
                    <button className="mob" aria-label="Abrir menu" onClick={() => setMenu(true)}>
                      <Menu />
                    </button>
                  </div>
                </header>
                <div className="heroText">
                  <div className="caps tag">
                    <i />
                    {seasonal ? 'Edição de Natal' : 'Barbearia'}
                    <b />
                    Salvador, BA
                  </div>
                  <h1 className="mainlogo hero-title-anim" aria-label="Pixico Barber">
                    <span>
                      <em>PIXICO</em>
                    </span>
                    <span>
                      <em>BARBER</em>
                    </span>
                  </h1>
                  <div className="heroActions">
                    <Book />
                    <a href="#servicos" onClick={go('servicos')} className="ink">
                      Ver serviços
                    </a>
                  </div>
                </div>
                <div className="heroFloor">
                  <div className="place caps">
                    Itacaranha <b /> Salvador
                  </div>
                  <div className="scrollcue caps">
                    Role para explorar
                    <span />
                  </div>
                </div>
              </div>
              <div className="biog" id="sobre">
                <img src={portrait} className="fallbackPic" alt="Barbeiro da PIXICO" />
                <Kicker>A barbearia</Kicker>
                <h2>
                  <span>Feito em</span>
                  <span>
                    Itacaranha<em>.</em>
                  </span>
                </h2>
                <p>
                  Na cadeira da PIXICO, o corte começa na conversa. Do primeiro risco ao acabamento na navalha, a
                  escolha é sua.
                </p>
              </div>
            </div>
          </section>
          <section className="paper" id="servicos">
            <div className="menuArt">
              <img src={bench} alt="Máquinas e tesoura sobre a bancada" />
              <div className="monogram">PX</div>
            </div>
            <div className="menuBody">
              <Kicker>Menu da casa</Kicker>
              <h2>
                Serviços<em>.</em>
              </h2>
              <div className="menuRows">
                {displayed.map((s, i) => (
                  <Link
                    key={s.id}
                    to="/agendar"
                    state={{ service: s.visivelAgendamento ? s.id : null }}
                    className="service"
                  >
                    <small>{String(i + 1).padStart(2, '0')}</small>
                    <strong>{s.nome}</strong>
                    <span>{s.confirmacaoManual ? 'Variável' : s.duracao + ' min'}</span>
                    <b>{currency.format(s.precoPromocional ?? s.preco)}</b>
                    <ArrowUpRight />
                  </Link>
                ))}
              </div>
              {error ? (
                <button className="ink" onClick={refetch}>
                  Tentar carregar os serviços novamente
                </button>
              ) : loading && !displayed.length ? (
                <p>Carregando serviços…</p>
              ) : null}
              {services.length > 4 ? (
                <button className="account allServices" aria-expanded={full} onClick={() => setFull(!full)}>
                  {full ? 'Mostrar menos' : 'Catálogo completo'} <ArrowUpRight size={18} />
                </button>
              ) : (
                <Link className="account allServices" to="/agendar">
                  Consultar horários <ArrowUpRight size={18} />
                </Link>
              )}
            </div>
          </section>
          <section id="galeria" className="reel">
            <div className="reelStage">
              <div className="rollHead">
                <Kicker>Galeria</Kicker>
                <h2>
                  Na cadeira<em>.</em>
                </h2>
                <div className="reelNo">
                  <strong>01</strong>
                  <i />
                  05
                </div>
              </div>
              <div className="track">
                {shots.map(([n, label], i) => (
                  <figure key={n}>
                    <div className="negative">
                      <img src={n ? '/galeria/' + n + '.jpg' : '/fachada.webp'} alt={label} decoding="async" />
                    </div>
                    <figcaption>
                      <span>
                        0{i + 1} &nbsp; / &nbsp; {label}
                      </span>
                      <i />
                    </figcaption>
                  </figure>
                ))}
              </div>
              <div className="perforation" />
            </div>
          </section>
          <footer className="finale" id="contato">
            <div className="finalPhoto">
              <img src={bench} alt="" />
            </div>
            <div className="footCopy">
              <Kicker>Itacaranha · Salvador, BA</Kicker>
              <h2>
                Seu horário<em>.</em>
              </h2>
              <div className="endActions contact-cta">
                <Book>Agendar pelo Site</Book>
                <a
                  className="account"
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Falar pelo WhatsApp"
                >
                  <span>WhatsApp</span>
                  <ArrowUpRight size={18} />
                </a>
              </div>
              <div className="directions">
                <a
                  href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(endereco)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {endereco} ↗
                </a>
                <a href={whatsapp}>{whatsappNumero}</a>
                <a href="https://www.instagram.com/pixicobarber02/" target="_blank" rel="noopener noreferrer">
                  @pixicobarber02
                </a>
              </div>
            </div>
            <div className="footline">
              <span>PIXICO BARBER © {bahiaDate().slice(0, 4)}</span>
              <a href="#home" onClick={go('home')} className="account">
                Voltar ao topo <ArrowUp size={16} />
              </a>
            </div>
            <div className="endMark" aria-label="Pixico">
              {Array.from('PIXICO', (l, i) => (
                <span key={i} aria-hidden="true">
                  {l}
                </span>
              ))}
            </div>
          </footer>
          <Winter paused={paused} />
        </div>
      </main>
      {menu && (
        <Drawer close={() => setMenu(false)} label="PIXICO BARBER">
          {links}
          <Book />
          <Link className="account" to={account}>
            Minha conta <ArrowUpRight size={18} />
          </Link>
        </Drawer>
      )}
    </div>
  )
}
