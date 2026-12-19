import { gsap } from 'gsap'
export function mountWeather(root,paused,seasonal){
 const $=s=>root.querySelector(s), vp=document.documentElement; let lastY=vp.scrollTop, drift=0;
  function scroll() {
    const y = vp.scrollTop
    drift = Math.max(-6, Math.min(6, drift + (y - lastY) * 0.043))
    lastY = y
}
  const snow = $('#snow'),
    ctx = snow.getContext('2d'),
    flier = $('#sleigh')
  let W,
    H,
    particles = [],
    cycle = 0,
    trip = null,
    raf = 0,
    prevTime = 0
  function resize() {
    if (!ctx || paused || !seasonal) return
    W = innerWidth
    H = innerHeight
    let dpi = Math.min(1.25, devicePixelRatio || 1)
    snow.width = Math.floor(W * dpi)
    snow.height = Math.floor(H * dpi)
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    particles = Array.from({ length: Math.min(94, Math.round(20 + (W * H) / 16800)) }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      z: Math.random(),
      seed: Math.random() * 6.28,
      gift: i < 2,
    }))
  }
  function present(x, y, a, s) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.scale(s, s)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.15
    ctx.strokeRect(-6, -2, 12, 9)
    ctx.strokeRect(-7, -5, 14, 3)
    ctx.beginPath()
    ctx.moveTo(0, -5)
    ctx.bezierCurveTo(-9, -5, -4, -14, 0, -5)
    ctx.bezierCurveTo(9, -5, 4, -14, 0, -5)
    ctx.lineTo(0, 7)
    ctx.stroke()
    ctx.restore()
  }
  function weather(now) {
    if (now - prevTime < 30) {
      raf = requestAnimationFrame(weather)
      return
    }
    const dt = prevTime ? Math.min(0.06, (now - prevTime) / 1000) : 0.016
    prevTime = now
    cycle += dt
    drift *= Math.pow(0.12, dt)
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'white'

    for (let p of particles) {
      p.y += dt * (11 + 23 * p.z + drift * 13)
      p.x += dt * (Math.sin(p.seed + cycle * 0.64) * 8 + 3 + drift * 4)
      if (p.y > H + 14) p.y = -13
      if (p.y < -16) p.y = H + 10
      if (p.x > W + 12) p.x = -11
      if (p.x < -12) p.x = W + 11
      ctx.globalAlpha = (0.12 + 0.55 * p.z) * (0.78 + 0.22 * Math.sin(cycle + p.seed))
      if (p.gift) {
        ctx.globalAlpha = 0.33
        const edge = p.x < W / 2 ? p.x * 0.17 : W - (W - p.x) * 0.17
        present(edge, p.y, Math.sin(cycle + p.seed) * 0.42, 0.74 + 0.28 * p.z)
      } else {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 0.4 + 1.13 * p.z, 0, 6.3)
        ctx.fill()
      }
    }
    raf = requestAnimationFrame(weather)
  }
  function flight() {
    cancelAnimationFrame(raf)
    trip?.kill()
    flier.style.opacity = 0
    prevTime = 0
    if (!ctx) return
    ctx.clearRect(0, 0, W || 0, H || 0)
    if (!seasonal || paused || document.hidden) return
    raf = requestAnimationFrame(weather)
    flier.style.filter = ''
    trip = gsap.timeline({ repeat: -1, repeatDelay: 48, delay: 0.45 })
    const duration = W < 700 ? 7 : 11
    trip
      .fromTo(flier, { x: () => -flier.clientWidth - 5, y: 0 }, { x: () => W + 10, duration, ease: 'none' }, 0)
      .to(flier, { opacity: 0.54, duration: 1 }, 0)
      .to(flier, { y: -14, repeat: 3, yoyo: true, duration: duration / 4, ease: 'sine.inOut' }, 0)
      .to(flier, { opacity: 0, duration: 1 }, duration - 1)
  }
  let timer
  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      resize()
      flight()
    }, 130)
  }
  const visibility = () => {
    cancelAnimationFrame(raf)
    trip?.pause()
    if (ctx && !document.hidden && seasonal && !paused) {
      prevTime = 0
      raf = requestAnimationFrame(weather)
      trip?.resume()
    }
  }
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('resize', refresh)
  document.addEventListener('visibilitychange', visibility)
  const context = gsap.context(() => {
    resize()
    flight()
  }, root)
return ()=>{

    clearTimeout(timer)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('resize', refresh)
    document.removeEventListener('visibilitychange', visibility)
    cancelAnimationFrame(raf)
    trip?.kill()
    context.revert()
  }
}