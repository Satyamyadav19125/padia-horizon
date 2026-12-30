/* Drawings: the pipe in the ground, the logo, the opening, the water line. */
import { clamp, cmt, dayShort } from './data.js'
import { h, svg } from './ui.js'

const INK = '#17231d', GO = '#1d6c94', WATER = '#3f93bd'
/** A canvas that is always as sharp as the screen. draw(g, width, height) */
export function canvas(cls, draw, props = {}) {
  const el = h('canvas.' + cls, props)
  el.redraw = () => { const w = el.clientWidth, hi = el.clientHeight, k = window.devicePixelRatio || 1; if (!w || !hi) return; el.width = w * k; el.height = hi * k; const g = el.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; draw(g, w, hi) }
  new ResizeObserver(() => el.redraw()).observe(el)
  return el
}

/** The pipe in the ground. 0 = the ground. With move it can be changed with the mouse, a finger or the arrow keys. */
export function pipe(cm, { marks, move, at = 0.5 }) {
  const el = canvas('pipe', (g, w, H) => {
    const u = H / 37, y0 = H / 2, x = w * at, r = 40, y = (n) => y0 - n * u, top = y(Math.max(-15, cm))
    const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }, rect = (c, a, b, d, e) => { g.fillStyle = c; g.fillRect(a, b, d, e) }
    rect('#ffffffcc', 0, 0, w, H); rect('#ecd9b8', 0, y0, w, H - y0); if (cm > 0) rect(WATER, 0, top, w, y0 - top)
    g.strokeStyle = INK; g.lineWidth = 2.4
    for (const k of [0.07, 0.19, 0.81, 0.93]) { const a = w * k; line(a, y0, a, y0 - 11 * u); line(a, y0 - 3 * u, a - 8, y0 - 8 * u); line(a, y0 - 3 * u, a + 8, y0 - 8 * u) }
    line(0, y0, w, y0)
    const tube = () => { g.beginPath(); g.roundRect(x - r, y(15), 2 * r, 30 * u, 6) }
    tube(); g.fillStyle = '#fff'; g.fill(); if (cm > -15) { g.save(); g.clip(); rect(WATER, x - r, top, 2 * r, y(-15) - top); g.restore() } tube(); g.stroke()
    g.fillStyle = INK; for (const k of [3, 6, 9, 12]) for (const q of [-1, 0, 1]) { g.beginPath(); g.arc(x + q * 0.55 * r, y(-k), 2.6, 0, 7); g.fill() }
    for (const [n, t, col] of marks(cm)) { g.strokeStyle = col || INK; g.lineWidth = 3.5; g.lineCap = 'butt'; g.setLineDash(col ? [] : [6, 6]); line(x - r - 8, y(n), x + r + 8, y(n)); g.setLineDash([]); g.lineCap = 'round'; g.font = '500 16px Padia'; g.textAlign = 'left'; g.fillText(t, x + r + 14, n ? y(n) + (n > 0 ? -7 : 6) : y0 + 21) }
    if (move) { g.fillStyle = '#f0b557'; g.fillRect(x - r - 12, top - 2.5, 2 * r + 24, 5); g.beginPath(); g.roundRect(x + r + 12, top - 21, 86, 42, 12); g.fill(); g.fillStyle = INK; g.font = '500 19px Padia'; g.textAlign = 'center'; g.fillText(cmt(cm), x + r + 55, top + 7) }
  }, move ? { tabindex: 0, role: 'slider', 'aria-label': 'Water in cm', 'aria-valuemin': -15, 'aria-valuemax': 14, 'aria-valuenow': cm, 'aria-valuetext': cmt(cm) } : { role: 'img', 'aria-label': `The pipe, water ${cmt(cm)}` })
  if (move) {
    const set = (n) => { n = clamp(n, -15, 14); if (n === cm) return; cm = n; el.setAttribute('aria-valuenow', cm); el.setAttribute('aria-valuetext', cmt(cm)); el.redraw(); move(cm) }
    const to = (e) => { const r = el.getBoundingClientRect(); set(Math.round((r.height / 2 - (e.clientY - r.top)) / (r.height / 37))) }
    el.classList.add('move'); el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); to(e) }; el.onpointermove = (e) => { if (el.hasPointerCapture(e.pointerId)) to(e) }
    el.onkeydown = (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(cm + d) } }
  }
  return el
}
export const ground = (cm) => [[0, cm > -1 || cm < -5 ? '0, ground' : '', '']]

/* ---------- the logo ---------- */
/** The word padia in logo units: x 32 to 264, y 5 to 107. t from 0 to 1 draws it. */
function logo(g, color, second, t = 1, time = 0) {
  const part = (a, b) => 1 - (1 - clamp((t - a) / (b - a), 0, 1)) ** 3, circle = (x, y, r, p = 1) => { g.beginPath(); g.arc(x, y, r, Math.PI, Math.PI + 2 * Math.PI * p) }
  g.fillStyle = g.strokeStyle = color; g.lineWidth = 8; g.lineCap = 'butt'
  const b = part(0, 0.2); g.fillRect(32, 84 - 58 * b, 12, 58 * b)
  const c = part(0.08, 0.38); if (c > 0) { circle(57, 47, 18, c); g.stroke() }
  const up = part(0.3, 0.62)
  if (up > 0) { const y = 63 - 15.5 * up, hi = 1.6 + 2.6 * (1 - up); g.save(); circle(57, 47, 14.3); g.clip(); g.beginPath(); g.moveTo(42, 64); for (let x = 42; x <= 72; x += 1.5) g.lineTo(x, y + hi * Math.sin((x / 30) * 2 * Math.PI + time * 4)); g.lineTo(72, 64); g.fillStyle = '#3fa6d3'; g.fill(); g.restore() }
  for (let n = 0; n < 4; n++) {
    const p = part(0.5 + n * 0.07, 0.76 + n * 0.07)
    if (p <= 0) continue
    g.save(); g.globalAlpha = p; g.translate(-26 * (1 - p), 0)
    if (n === 2) { g.fillRect(197, 26, 12, 43); circle(203, 14, 7.2); g.fill() } else { const x = [109, 164, 0, 239][n]; circle(x, 47, 18); g.stroke(); const y = n === 1 ? 5 : 26; g.fillRect(x + 13, y, 12, 69 - y) }
    g.restore()
  }
  if (second) { g.save(); g.globalAlpha = part(0.8, 1); g.font = '500 27px Padia'; g.textAlign = 'right'; g.fillText('Horizon', 264, 101); g.restore() }
}
export const logoView = (width, second = true) => canvas('logo', (g, w) => { const k = w / 232; g.scale(k, k); g.translate(-32, -3); logo(g, INK, second) }, { role: 'img', 'aria-label': 'Padia Horizon', style: { width: width + 'px', height: (width * 104) / 232 + 'px' } })

/** The opening: the P is drawn, water fills it, the name comes out of it, and it moves to its place on the first page. A click ends it. */
export function splash(place, done) {
  const born = performance.now()
  let over = false
  const end = () => { if (!over) { over = true; el.remove(); done() } }
  const el = h('canvas.splash', { onclick: end, 'aria-hidden': 'true' }), mix = (a, b, k) => Math.round(a + (b - a) * k)
  const step = () => {
    if (over) return
    const ms = performance.now() - born, t = Math.min(1, ms / 2300), o = clamp((ms - 2650) / 750, 0, 1), out = o < 0.5 ? 2 * o * o : 1 - (2 - 2 * o) ** 2 / 2
    if (ms > 3420) return end()
    const w = innerWidth, hi = innerHeight, d = devicePixelRatio || 1, g = el.getContext('2d')
    el.width = w * d; el.height = hi * d; g.scale(d, d); g.fillStyle = `rgba(20,32,27,${1 - out})`; g.fillRect(0, 0, w, hi)
    const q = clamp((t - 0.45) / 0.35, 0, 1), s = q * q * (3 - 2 * q), to = place()?.getBoundingClientRect()
    let k = 2.6 + (1.7 - 2.6) * s, x = w / 2 - (55.5 + 92.5 * s) * k, y = hi * 0.46 - 52 * k
    if (out > 0 && to?.width) { const z = to.width / 232; x += (to.left - 32 * z - x) * out; y += (to.top - 3 * z - y) * out; k += (z - k) * out }
    g.translate(x, y); g.scale(k, k); logo(g, `rgb(${mix(255, 23, out)},${mix(255, 35, out)},${mix(255, 29, out)})`, true, t, (ms / 1000) * (1 - out))
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  setTimeout(end, 3700)
  return el
}

/** Water in the pipe over time: the ground and the line for irrigating are marked. Point at a reading to see it. */
export function curve(s, pick, say) {
  const W = 640, x = (i) => 14 + (i * (W - 110)) / Math.max(1, s.length - 1), y = (v) => 16 + ((7 - v) * 170) / 22, R = W - 82
  const el = svg('svg', { viewBox: `0 0 ${W} 216`, class: 'curve', tabindex: 0, role: 'img', 'aria-label': `Water in the pipe, ${s.length} readings, from ${cmt(Math.min(...s.map((p) => p.cm)))} to ${cmt(Math.max(...s.map((p) => p.cm)))}. Arrow keys move between readings.` })
  const text = (a, b, t, anchor) => svg('text', { x: a, y: b, 'text-anchor': anchor }, t), line = (x1, y1, x2, y2, o) => svg('line', { x1, y1, x2, y2, ...o })
  const show = (i) => {
    pick = i; say(s[i], i)
    el.replaceChildren(
      svg('rect', { x: 0, y: y(5), width: R, height: y(0) - y(5), fill: '#dcecf3' }), line(0, y(0), R, y(0), { stroke: INK, 'stroke-width': 1.5 }), line(0, y(-10), R, y(-10), { stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }),
      text(R + 8, y(0) + 5, 'Ground'), text(R + 8, y(-10) + 5, '\u221210 cm'), line(x(i), y(5), x(i), y(-15), { stroke: GO }), svg('polyline', { points: s.map((p, j) => `${x(j)},${y(p.cm)}`).join(' '), fill: 'none', stroke: GO, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
      ...s.map((p, j) => svg('circle', { cx: x(j), cy: y(p.cm), r: j === i ? 6 : 4, fill: GO, stroke: '#fff', 'stroke-width': 2 })), text(8, 211, dayShort(s[0].d)), text(x(s.length - 1), 211, dayShort(s.at(-1).d), 'end'))
  }
  const near = (e) => { const r = el.getBoundingClientRect(), q = ((e.clientX - r.left) * W) / r.width; let b = 0; s.forEach((_, i) => { if (Math.abs(x(i) - q) < Math.abs(x(b) - q)) b = i }); if (b !== pick) show(b) }
  el.onpointermove = near; el.onpointerdown = near
  el.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(clamp(pick + d, 0, s.length - 1)) } }
  show(pick ?? s.length - 1)
  return el
}
/** The outline of a field as a small drawing. */
export function outline(poly, wx, wy) {
  const X = poly.map((a) => wx(a[1])), Y = poly.map((a) => wy(a[0])), x = Math.min(...X), y = Math.min(...Y), k = 44 / Math.max(Math.max(...X) - x, Math.max(...Y) - y)
  return svg('svg', { viewBox: '0 0 52 52', width: 52, height: 52, 'aria-hidden': 'true' }, svg('polygon', { points: X.map((a, i) => `${(a - x) * k + 4},${(Y[i] - y) * k + 4}`).join(' '), fill: '#cfe8d8', stroke: INK, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }))
}
