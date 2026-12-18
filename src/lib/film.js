import { gsap } from 'gsap'
export function mountFilm(root, paused, seasonal) {
  const $ = (s) => root.querySelector(s),
    $$ = (s) => Array.from(root.querySelectorAll(s)),
    vp = document.documentElement
  const sat = (x) => Math.max(0, Math.min(1, x)),
    smooth = (x, a = 0, b = 1) => {
      let n = sat((x - a) / (b - a))
      return n * n * (3 - 2 * n)
    }
  const tr = (e, t) => {
      e.style.transform = t
    },
    op = (e, o) => {
      e.style.opacity = o
    }
  let scene = null,
    paintToken = 0,
    lastY = 0,
    drift = 0,
    drawn = 0,
    lastFrame = 0
  function setupFilm(intro) {
    cancelAnimationFrame(paintToken)
    paintToken = 0
    scene = null

    root.classList.toggle('short', vp.clientHeight < 500)
    const chapter = $('.chapter'),
      stage = $('.stage'),
      gallery = $('.reel'),
      foot = $('.finale'),
      menu = $('.paper')
    const width = vp.clientWidth,
      height = vp.clientHeight,
      small = width <= 800,
      tiny = height < 500
    const at = (node) => node.getBoundingClientRect().top + vp.scrollTop
    const menuRows = $$('.service'),
      frames = $$('.track figure'),
      portraits = $$('.negative img')
    const track = $('.track'),
      first = frames[0].offsetWidth,
      advance = frames[1].offsetLeft - frames[0].offsetLeft
    const dim = stage.offsetHeight
    const finalW = small ? width * 0.886 : Math.min(width * 0.383, dim * 0.738),
      finalH = small ? dim * 0.476 : dim * 0.81
    const finalX = small ? (width - finalW) / 2 : width * 0.075,
      finalY = small ? dim * 0.046 : (dim - finalH) * 0.5
    const nodes = {
      frame: $('.aperture'),
      barber: $('.innerFrame'),
      portrait: $('.innerFrame img'),
      photo: $('.coverPhoto'),
      hero: $('.hero'),
      about: $('.biog'),
      shade: $('.shade'),
      header: $('.head'),
      label: $('.heroText .tag'),
      bottom: $('.heroFloor'),
      links: $('.heroActions'),
      mark: $$('.mainlogo>span'),
      bio: $$('.biog .caps,.biog h2 span,.biog p'),
      art: $('.menuArt'),
      mi: $('.menuArt img'),
      px: $('.monogram'),
      paperTitle: $('.menuBody h2'),
      ghead: $('.rollHead'),
      number: $('.reelNo strong'),
      rail: $('.perforation'),
      footer: $('.finalPhoto'),
      bottomTitle: $('.footCopy h2'),
      footerBtns: $('.endActions'),
      giant: $$('.endMark span'),
    }
    const end = at(chapter) + chapter.offsetHeight - dim,
      gy = at(gallery),
      span = gallery.offsetHeight - $('.reelStage').offsetHeight,
      fy = at(foot),
      my = at(menu),
      max = vp.scrollHeight - height
    const rowY = menuRows.map((e) => at(e)),
      top = at(nodes.paperTitle),
      readMode = paused || tiny
    const height0 = small ? dim * 0.8 : dim,
      w0 = small ? width : width * 0.77
    const aimX = width - w0,
      aimY = 0
    let prevIndex = -1
    scene = {
      end,
      gy,
      fy,
      my,
      max,
      span,
      readMode,
      paint(y) {
        root.style.setProperty('--scroll', sat(y / max))
        flier.style.filter = 'opacity(' + (1 - smooth(y, height * 0.12, height * 0.8)) + ')'
        if (readMode) return
        let p = sat(y / Math.max(1, end))
        if (y < end + dim + 60) {
          const a = smooth(p, 0.025, 0.72),
            b = smooth(p, 0.27, 0.8),
            c = smooth(p, 0.03, 0.345),
            bg = smooth(p, 0.12, 0.76)
          const x = aimX + (finalX - aimX) * a,
            yy = aimY + (finalY - aimY) * a
          const w = w0 + (finalW - w0) * a,
            h = height0 + (finalH - height0) * a
          const f = nodes.frame
          f.style.width = w + 'px'
          f.style.height = h + 'px'
          tr(f, 'translate3d(' + x + 'px,' + yy + 'px,0)')
          if (!small) nodes.photo.style.maskImage = 'linear-gradient(90deg,rgba(0,0,0,' + a + '),#000 18%)'
          tr(nodes.photo, 'translate3d(' + (small ? 0 : 9) * (1 - a) + '%,0,0) scale(' + (1.035 + a * 0.14) + ')')
          op(nodes.shade, 1 - smooth(p, 0.085, 0.56))
          f.style.maskImage = small
            ? 'linear-gradient(#000 ' + (58 + 41 * a) + '%,rgba(0,0,0,' + a + ') 100%)'
            : 'linear-gradient(90deg,rgba(0,0,0,' + a + '),#000 ' + (46 - 45 * a) + '%)'
          nodes.barber.style.clipPath =
            'inset(' +
            45 * (1 - b) +
            '% ' +
            50 * (1 - Math.pow(b, 0.7)) +
            '% ' +
            55 * (1 - b) +
            '% ' +
            50 * (1 - Math.pow(b, 0.7)) +
            '%)'
          tr(
            nodes.portrait,
            'translate3d(' + (1 - b) * 14 + '%,' + (1 - b) * 43 + '%,0) scale(' + (1 + (1 - b) * 0.16) + ')',
          )
          op(nodes.photo, 1 - smooth(p, 0.64, 0.83))
          op(nodes.hero, 1 - c)
          nodes.hero.inert = p > 0.32
          tr(nodes.header, 'translateY(' + -c * 68 + '%)')
          tr(nodes.bottom, 'translateY(' + c * 56 + 'px)')
          nodes.mark.forEach((e, i) => tr(e, 'translate3d(' + (i ? -1 : 1) * c * 16 + '%,' + -c * 10 + '%,0)'))
          tr(nodes.links, 'translateY(' + c * 38 + 'px)')
          tr(nodes.label, 'translateY(' + -c * 40 + 'px)')
          nodes.bio.forEach((e, i) => {
            const k = smooth(p, 0.365 + i * 0.063, 0.67 + i * 0.063)
            op(e, k)
            tr(e, 'translate3d(0,' + (1 - k) * 45 + 'px,0)')
          })
          op(nodes.about, bg)
          nodes.about.setAttribute('aria-hidden', p < 0.39)
        }
        if (y > my - height - 60 && y < gy + 100) {
          const f = sat((y + height - my) / (gy - my + height)),
            m = smooth(y, my - 0.96 * height, my - 0.18 * height)
          nodes.art.style.clipPath = 'inset(' + (1 - m) * 21 + '% ' + (1 - m) * 18 + '%)'
          tr(nodes.mi, 'translate3d(0,' + (0.5 - f) * 16 + '%,0) scale(1.2)')
          tr(nodes.px, 'translate3d(' + (f * 24 + 13) + '%,0,0) skewY(-6deg)')
          const a = smooth(y, top - height, top - 0.62 * height)
          op(nodes.paperTitle, a)
          tr(nodes.paperTitle, 'translateY(' + (1 - a) * 45 + 'px)')
          menuRows.forEach((e, i) => {
            const k = smooth(y, rowY[i] - height - 12, rowY[i] - 0.74 * height),
              h =
                smooth(y, rowY[i] - 0.84 * height, rowY[i] - 0.55 * height) *
                (1 - smooth(y, rowY[i] - 0.49 * height, rowY[i] - 0.23 * height))
            e.style.setProperty('--lit', h)
            tr(e, 'translateX(' + (1 - k) * 44 + 'px)')
            op(e, k)
            e.style.setProperty('--rule', k)
          })
        }
        if (y > gy - height - 90 && y < fy + 120) {
          const q = sat((y - gy) / span),
            t = sat((q - 0.025) / 0.95) * (frames.length - 1),
            entrance = smooth(y, gy - height * 0.85, gy - 0.05 * height)
          tr(nodes.ghead, 'translate3d(0,' + (1 - entrance) * 74 + 'px,0)')
          op(nodes.ghead, entrance)
          tr(
            track,
            'translate3d(' + (width * 0.5 - first * 0.5 - advance * t + (1 - entrance) * width * 0.28) + 'px,0,0)',
          )
          frames.forEach((e, i) => {
            let d = i - t,
              k = smooth(Math.abs(d), 0, 1.15)
            tr(
              e,
              'translate3d(0,' +
                k * 7 +
                '%,0) scale(' +
                (1 - 0.145 * k) +
                ') rotate(' +
                Math.sign(d) * k * 2.25 +
                'deg)',
            )
            op(e, 1 - k * 0.59)
            tr(
              portraits[i],
              'translateX(' + Math.max(-6, Math.min(6, -d * 6)) + '%) scale(' + (1.14 + k * 0.13) + ')',
            )
            portraits[i].style.filter = 'grayscale(' + (0.18 + k * 0.82) + ')'
          })
          tr(nodes.rail, 'translateX(' + -q * width * 0.4 + 'px)')
          const idx = Math.round(t)
          if (idx !== prevIndex) {
            nodes.number.textContent = '0' + (idx + 1)
            if (prevIndex !== -1)
              gsap.fromTo(
                nodes.number,
                { y: idx > prevIndex ? 10 : -10, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.24, overwrite: true },
              )
            prevIndex = idx
          }
        }
        if (y >= fy - height - 80) {
          const q = sat((y - fy + height) / (max - fy + height)),
            u = smooth(q, 0.05, 0.56),
            v = smooth(q, 0.21, 0.64)
          tr(nodes.footer, 'translate3d(0,' + (q - 1) * 14 + '%,0) scale(' + (1.22 - q * 0.16) + ')')
          tr(nodes.bottomTitle, 'translateY(' + (1 - u) * 70 + 'px)')
          op(nodes.bottomTitle, u)
          tr(nodes.footerBtns, 'translateY(' + (1 - v) * 40 + 'px)')
          op(nodes.footerBtns, v)
          nodes.giant.forEach((e, i) => {
            const r = smooth(q, 0.59 + i * 0.034, 0.825 + i * 0.034)
            tr(e, 'translateY(' + (1 - r) * 115 + '%)')
          })
        }
      },
    }
    drawn = vp.scrollTop
    lastY = drawn
    scene.paint(drawn)
    if (intro && !readMode && drawn < 30) {
      gsap.from('.hero h1 em', { yPercent: 114, stagger: 0.085, duration: 0.9, ease: 'power4.out' })
      gsap.from('.hero .tag,.heroFloor,.hero .head', {
        opacity: 0,
        y: 14,
        stagger: 0.055,
        duration: 0.65,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
      gsap.from('.coverPhoto', { opacity: 0.2, duration: 1.18, ease: 'power2.out' })
    }
  }
  function update(now) {
    paintToken = 0
    if (!scene) return
    const target = vp.scrollTop
    const diff = target - drawn,
      dt = Math.max(8, Math.min(68, now - lastFrame || 16))
    lastFrame = now
    drawn += diff * (1 - Math.exp(-dt / 53))
    if (Math.abs(diff) > vp.clientHeight * 0.68 || Math.abs(diff) < 0.28 || scene.readMode) drawn = target
    scene.paint(drawn)
    if (drawn !== target) paintToken = requestAnimationFrame(update)
  }
  function scroll() {
    const y = vp.scrollTop
    drift = Math.max(-6, Math.min(6, drift + (y - lastY) * 0.043))
    lastY = y
    if (scene && !paintToken) paintToken = requestAnimationFrame(update)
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
  let timer,
    alive = true
  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      resize()
      flight()
      setupFilm(false)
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
    setupFilm(true)
  }, root)
  document.fonts.ready.then(() => {
    if (alive) setupFilm(false)
  })
  const ro = new ResizeObserver(() => setupFilm(false))
  ro.observe($('.paper'))
  ro.observe($('.menuRows'))
  ro.observe($('.finale'))
  return () => {
    alive = false
    ro.disconnect()
    clearTimeout(timer)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('resize', refresh)
    document.removeEventListener('visibilitychange', visibility)
    cancelAnimationFrame(raf)
    cancelAnimationFrame(paintToken)
    trip?.kill()
    gsap.killTweensOf($('.reelNo strong'))
    context.revert()
  }
}
