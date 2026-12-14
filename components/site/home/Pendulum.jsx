'use client'
import { useEffect, useRef } from 'react'
import Image from 'next/image'

// Our take on the "logo on a rope" hero (Gaurav's reel, 14 Dec): the cord wipes the headline,
// question on one side, answer on the other. Every swing loads the next line on the hidden side.
// Grab the tile to throw it.
const lines = [
  'Need a website?', 'We build it.',
  'Need more leads?', 'We bring them.',
  'Not on Google?', 'We rank you.',
  'Selling online?', 'We set it up.',
  'Need software?', 'We code it.',
]
const isAnswer = (i) => i % 2 === 1
const MAX = (80 * Math.PI) / 180

export default function Pendulum() {
  const stage = useRef(null)
  const cord = useRef(null)
  const tile = useRef(null)
  const box = useRef(null)
  const left = useRef(null)
  const right = useRef(null)

  useEffect(() => {
    const st = stage.current, L = left.current, R = right.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let th = -0.35, w = 0, next = 1, dragging = false, last = null, raf = 0, visible = true
    let geo = null

    const measure = () => {
      const s = st.getBoundingClientRect(), b = box.current.getBoundingClientRect()
      const len = s.height * 0.8
      geo = { cx: s.width / 2, len, by: b.top - s.top, bh: b.height, bx: b.left - s.left, ox: s.left, oy: s.top, w0: Math.sqrt(9.81 / (len / 260)) }
    }
    // Amplitude that carries the cord past both text edges, so swaps happen out of sight.
    const target = () => {
      const half = Math.max(L.offsetWidth, R.offsetWidth) / 2 + 24
      return Math.min(MAX - 0.05, Math.atan(half / Math.max(geo.by, 1)) + 0.08)
    }
    const set = (el, i) => {
      el.textContent = lines[i]
      el.className = `pendulum-line ${isAnswer(i) ? 'text-brand-gradient' : 'text-ink'}`
    }

    const draw = () => {
      const { cx, len, by, bh, bx } = geo
      const tan = Math.tan(th)
      const xt = cx + by * tan - bx, xb = cx + (by + bh) * tan - bx
      L.style.clipPath = `polygon(-9999px 0, ${xt}px 0, ${xb}px 100%, -9999px 100%)`
      R.style.clipPath = `polygon(${xt}px 0, 9999px 0, 9999px 100%, ${xb}px 100%)`
      const tx = cx + len * Math.sin(th), ty = len * Math.cos(th)
      cord.current.setAttribute('x2', tx); cord.current.setAttribute('y2', ty)
      cord.current.setAttribute('x1', cx)
      tile.current.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -12%) rotate(${-th}rad)`
    }

    const step = (dt) => {
      const w0 = geo.w0, tgt = target()
      const amp = Math.acos(Math.max(-1, 1 - (0.5 * w * w) / (w0 * w0) - (1 - Math.cos(th))))
      let acc = -w0 * w0 * Math.sin(th)
      if (amp < tgt) acc += 1.4 * Math.sign(w || 1) * (tgt - amp) // pump energy back in
      else acc -= 0.9 * w * (amp - tgt) // calm a hard throw down
      const prev = w
      w += acc * dt; th += w * dt
      if (Math.abs(th) > MAX) { th = Math.sign(th) * MAX; w *= -0.4 }
      // Turning point: the side the cord is on now is fully covered, load the next line there.
      if (prev && Math.sign(prev) !== Math.sign(w)) {
        const hidden = th > 0 ? R : L
        set(hidden, next); next = (next + 1) % lines.length
      }
    }

    let t0 = performance.now()
    const loop = (t) => {
      const dt = Math.min((t - t0) / 1000, 1 / 30); t0 = t
      if (!dragging) for (let k = 0; k < 4; k++) step(dt / 4)
      draw()
      raf = visible ? requestAnimationFrame(loop) : 0
    }

    const angleAt = (e) => {
      const x = e.clientX - geo.ox - geo.cx, y = Math.max(e.clientY - geo.oy, 1)
      return Math.max(-MAX, Math.min(MAX, Math.atan2(x, y)))
    }
    const down = (e) => {
      measure(); dragging = true; last = { a: angleAt(e), t: e.timeStamp }
      tile.current.setPointerCapture(e.pointerId)
    }
    const move = (e) => {
      if (!dragging) return
      const a = angleAt(e), dt = Math.max((e.timeStamp - last.t) / 1000, 1 / 120)
      w = (a - last.a) / dt; th = a; last = { a, t: e.timeStamp }
      if (reduced) draw()
    }
    const up = () => { dragging = false; w = Math.max(-12, Math.min(12, w)) }

    measure(); set(L, 0); set(R, 0); draw()
    const ro = new ResizeObserver(() => { measure(); draw() }); ro.observe(st)
    if (reduced) return () => ro.disconnect()

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible && !raf) { t0 = performance.now(); raf = requestAnimationFrame(loop) }
    })
    io.observe(st)
    const tl = tile.current
    tl.addEventListener('pointerdown', down)
    tl.addEventListener('pointermove', move)
    tl.addEventListener('pointerup', up)
    tl.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      tl.removeEventListener('pointerdown', down); tl.removeEventListener('pointermove', move)
      tl.removeEventListener('pointerup', up); tl.removeEventListener('pointercancel', up)
    }
  }, [])

  return (
    <div ref={stage} className="pendulum-stage relative w-full" aria-hidden="true">
      <div ref={box} className="pendulum-box absolute inset-x-0 grid text-center">
        <span ref={left} className="pendulum-line text-ink" />
        <span ref={right} className="pendulum-line text-ink" />
      </div>
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <line ref={cord} x1="0" y1="0" x2="0" y2="0" className="stroke-ink" strokeWidth="1.5" />
      </svg>
      <div ref={tile} className="pendulum-tile absolute top-0 left-0">
        <Image src="/brand/mark-white.png" alt="" width={344} height={256} priority draggable={false} className="pointer-events-none h-auto w-[62%] select-none" />
      </div>
    </div>
  )
}
