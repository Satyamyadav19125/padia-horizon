/* The satellite map: drawn on a canvas, only when something changes. The same drawing as Sat.kt of the Android app. */
import { clamp, RAD, wx, wy } from './data.js'
import { D } from './icons.js'
import { art, h, moves } from './ui.js'

const INK = '#17231d', WHITE = '#fff'
const live = new Set()
const again = () => live.forEach((m) => m.invalidate())

/* ---------- the satellite pictures ---------- */
// a little lighter than the original (the soft light of the design), worked out once for each of the 256 steps
const LIGHT = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255, d = v <= 0.25 ? ((16 * v - 12) * v + 4) * v : Math.sqrt(v); return Math.round(((v + d) / 2) * 255) })
const tiles = new Map(), asked = new Set()
let noNet = false
function ask(key, z, x, y) {
  if (asked.has(key)) return
  asked.add(key)
  const i = new Image()
  i.crossOrigin = 'anonymous'
  i.onload = () => {
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height)
    for (let k = 0; k < d.data.length; k += 4) { d.data[k] = LIGHT[d.data[k]]; d.data[k + 1] = LIGHT[d.data[k + 1]]; d.data[k + 2] = LIGHT[d.data[k + 2]] }
    g.putImageData(d, 0, 0)
    tiles.set(key, c); asked.delete(key); noNet = false
    if (tiles.size > 500) tiles.delete(tiles.keys().next().value)
    again()
  }
  i.onerror = () => { noNet = true; again(); setTimeout(() => { asked.delete(key); again() }, 4000) }
  i.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
}

/* ---------- the map ---------- */
export class Sat {
  /** over(g, map) draws on the pictures. touch: can be moved. */
  constructor(over, touch = true) {
    this.over = over; this.x = 0.5; this.y = 0.5; this.z = 14; this.w = 0; this.h = 0; this.tapAt = null; this.todo = []; this.fly = null; this.touch = touch
    this.c = h('canvas', { 'aria-hidden': 'true' })
    this.el = h('.sat', { class: touch ? 'touch' : '' }, this.c, touch && h('.zoom', h('button', { onclick: () => this.step(1), 'aria-label': 'Zoom in' }, '+'), h('button', { onclick: () => this.step(-1), 'aria-label': 'Zoom out' }, '\u2212')))
    new ResizeObserver(() => this.size()).observe(this.el)
    if (touch) this.hands()
  }
  get here() { return this.el.isConnected }
  size() {
    this.w = this.el.clientWidth; this.h = this.el.clientHeight
    if (!this.w || !this.h) { live.delete(this); return }
    live.add(this); this.k = window.devicePixelRatio || 1; this.c.width = this.w * this.k; this.c.height = this.h * this.k
    const l = this.todo; this.todo = null; l?.forEach((f) => f())
    this.draw()
  }
  /** Runs when the map knows its size. */
  ready(f) { this.todo ? this.todo.push(f) : f() }
  s() { return 256 * 2 ** this.z }
  px(a) { return (wx(a[1]) - this.x) * this.s() + this.w / 2 }
  py(a) { return (wy(a[0]) - this.y) * this.s() + this.h / 2 }
  un(p, q) { const s = this.s(), X = this.x + (p - this.w / 2) / s, Y = this.y + (q - this.h / 2) / s; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) / RAD, X * 360 - 180] }
  /** Shows all these places. pad: top, right, bottom, left. ms: fly there. */
  see(l, pad = [70, 70, 70, 70], max = 18, ms = 0) {
    const X = l.map((a) => wx(a[1])), Y = l.map((a) => wy(a[0])), low = (v) => v.reduce((a, b) => Math.min(a, b)), top = (v) => v.reduce((a, b) => Math.max(a, b))
    const x0 = low(X), x1 = top(X), y0 = low(Y), y1 = top(Y), [t, r, b, le] = pad
    const n = Math.min(max, Math.log2(Math.min(Math.max(20, this.w - r - le) / Math.max(x1 - x0, 1e-9), Math.max(20, this.h - t - b) / Math.max(y1 - y0, 1e-9)) / 256)), s = 256 * 2 ** n
    const to = [(x0 + x1) / 2 + (r - le) / 2 / s, (y0 + y1) / 2 + (b - t) / 2 / s, n]
    if (!ms || !moves()) { this.fly = null; [this.x, this.y, this.z] = to } else this.fly = { a: [this.x, this.y, this.z], b: to, t: performance.now(), ms }
    this.invalidate()
  }
  zoom(d, p, q) { const a = this.un(p, q); this.z = clamp(this.z + d, 11, 19.5); const s = this.s(); this.x = wx(a[1]) - (p - this.w / 2) / s; this.y = wy(a[0]) - (q - this.h / 2) / s; this.invalidate() }
  step(d) { const s = 256 * 2 ** clamp(this.z + d, 11, 19.5); this.fly = { a: [this.x, this.y, this.z], b: [this.x, this.y, Math.log2(s / 256)], t: performance.now(), ms: moves() ? 250 : 1 }; this.invalidate() }
  hands() {
    const down = new Map(), c = this.c
    let far = 0, gap = 0
    const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); if (!down.size) far = 0; else far = 99; gap = 0; down.set(e.pointerId, at(e)); this.fly = null }
    c.onpointermove = (e) => {
      const o = down.get(e.pointerId), n = at(e)
      if (!o) return
      const s = this.s()
      if (down.size > 1) {
        const other = [...down].find(([id]) => id !== e.pointerId)[1], g = Math.hypot(n[0] - other[0], n[1] - other[1])
        this.x -= (n[0] - o[0]) / 2 / s; this.y -= (n[1] - o[1]) / 2 / s
        if (gap > 10) this.zoom(Math.log2(g / gap), (n[0] + other[0]) / 2, (n[1] + other[1]) / 2)
        gap = g
      } else { if (far <= 6) far += Math.hypot(n[0] - o[0], n[1] - o[1]); if (far > 6) { this.x -= (n[0] - o[0]) / s; this.y -= (n[1] - o[1]) / s; this.invalidate() } }
      down.set(e.pointerId, n)
    }
    c.onpointerup = (e) => { if (down.delete(e.pointerId) && !down.size && far <= 6) this.tapAt?.(at(e)); gap = 0 }
    c.onpointercancel = (e) => down.delete(e.pointerId)
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.fly = null; this.zoom(clamp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0025), -0.6, 0.6), ...at(e)) }, { passive: false })
  }
  invalidate() { if (this.due) return; this.due = true; requestAnimationFrame(() => { this.due = false; if (this.here) this.draw(); else live.delete(this) }) }
  draw() {
    const { w, h: hi, fly: f } = this, g = this.c.getContext('2d')
    if (!w || !hi) return
    if (f) { const u = clamp((performance.now() - f.t) / f.ms, 0, 1), k = u < 0.5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2; [this.x, this.y, this.z] = f.a.map((a, i) => a + (f.b[i] - a) * k); if (u >= 1) this.fly = null; else this.invalidate() }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.fillStyle = '#4a5a4f'; g.fillRect(0, 0, w, hi); g.lineCap = g.lineJoin = 'round'
    const zi = clamp(Math.round(this.z + Math.log2(Math.min(2, this.k))), 2, 18), n = 2 ** zi, s = this.s() / n, x0 = this.x * n - w / 2 / s, y0 = this.y * n - hi / 2 / s
    for (let ty = Math.floor(y0); ty < y0 + hi / s; ty++) for (let tx = Math.floor(x0); tx < x0 + w / s; tx++) {
      const l = (tx - x0) * s, t = (ty - y0) * s, key = `${zi}/${tx}/${ty}`, b = tiles.get(key)
      if (b) { g.drawImage(b, l, t, s + 0.6, s + 0.6); continue }
      ask(key, zi, tx, ty)
      for (let u = 1; u < 6; u++) { const m = tiles.get(`${zi - u}/${tx >> u}/${ty >> u}`); if (m) { const k = 256 >> u, q = (1 << u) - 1; g.drawImage(m, (tx & q) * k, (ty & q) * k, k, k, l, t, s + 0.6, s + 0.6); break } }
    }
    if (noNet && this.touch) { g.fillStyle = WHITE; g.font = '16px Padia'; g.textAlign = 'center'; g.fillText('The satellite pictures need internet.', w / 2, hi * 0.3) }
    this.over(g, this)
  }
}

/* ---------- what is drawn on the map ---------- */
export function ball(g, x, y, r, fill, edge = WHITE, w = 3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = edge; g.stroke() } }
/** The red pin. */
export function drop(g, x, y, r, col = '#b8321c') {
  g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - r * 0.4, y - r * 0.9, x - r, y - r * 1.2, x - r, y - r * 1.95); g.arc(x, y - r * 1.95, r, Math.PI, 0); g.bezierCurveTo(x + r, y - r * 1.2, x + r * 0.4, y - r * 0.9, x, y); g.closePath()
  g.fillStyle = col; g.fill(); g.strokeStyle = WHITE; g.lineWidth = Math.max(1.5, r * 0.18); g.stroke(); g.beginPath(); g.arc(x, y - r * 1.95, r * 0.36, 0, 7); g.fillStyle = WHITE; g.fill()
}
/** A road, drawn once for every [width, colour]. */
export function road(g, m, l, lines, dots) {
  g.beginPath()
  let lx, ly
  l.forEach((a, i) => { const x = m.px(a), y = m.py(a); if (!i) g.moveTo(x, y); else if (i === l.length - 1 || Math.abs(x - lx) + Math.abs(y - ly) >= 2.2) g.lineTo(x, y); else return; lx = x; ly = y })
  g.setLineDash(dots ? [2, 8] : []); for (const [w, c] of lines) { g.lineWidth = w; g.strokeStyle = c; g.stroke() } g.setLineDash([])
}
/** A field outline as the path. Gives its size on the screen, or -1 when it is outside. */
function ring(g, m, poly) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  g.beginPath(); poly.forEach((a, i) => { const x = m.px(a), y = m.py(a); i ? g.lineTo(x, y) : g.moveTo(x, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }); g.closePath()
  return x1 < -60 || y1 < -60 || x0 > m.w + 60 || y0 > m.h + 60 ? -1 : Math.max(x1 - x0, y1 - y0)
}
function edge(g, w1, c1, w2, dash = []) { g.lineWidth = w1; g.strokeStyle = c1; g.stroke(); g.lineWidth = w2; g.strokeStyle = WHITE; g.setLineDash(dash); g.stroke(); g.setLineDash([]) }
function label(g, t, x, y, s) { g.font = `500 ${s}px Padia`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = WHITE; g.fillText(t, x, y) }
export function shape(g, m, poly, c, sel, code, kind) {
  const w = ring(g, m, poly)
  if (w < 0) return
  g.fillStyle = '#ffffff33'; g.fill(); edge(g, sel ? 7 : w > 40 ? 5.5 : 3.6, '#17231dcc', sel ? 4 : w > 40 ? 3 : 1.8)
  if (sel || !code) return
  const x = m.px(c), y = m.py(c)
  stamp(g, m, x, y, kind, clamp(w * 0.32, 14, 24)); if (w > 74) label(g, code, x, y + 37, 14)
}
export function fshape(g, m, f, color, sel) {
  if (ring(g, m, f.poly) < 0) return
  const big = m.z > 14.6, join = f.st === 'join'
  g.globalAlpha = join ? 0.25 : big ? 0.6 : 0.95; g.fillStyle = color; g.fill(); g.globalAlpha = 1
  edge(g, sel ? 8 : big ? 4.5 : 3, '#14201bd9', sel ? 4.5 : big ? 2.5 : 1.6, join ? [5, 4] : [])
  if (sel || m.z > 16) label(g, f.code, m.px(f.c), m.py(f.c) + 5, 15)
}
export function area(g, m, l, fill, line, w, close) { if (!l.length) return; ring(g, m, l); if (close) { g.fillStyle = fill; g.fill() } else { g.beginPath(); l.forEach((a, i) => (i ? g.lineTo(m.px(a), m.py(a)) : g.moveTo(m.px(a), m.py(a)))) } g.strokeStyle = line; g.lineWidth = w; g.stroke() }
const pics = {}
/** A round picture. */
export function coin(g, name, x, y, r, zoom = 1) {
  const i = (pics[name] ??= Object.assign(new Image(), { onload: again, src: art(name) }))
  if (!i.complete || !i.naturalWidth) return
  const k = (2 * r * zoom) / i.naturalWidth
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(i, x - r * zoom, y - r * zoom, i.naturalWidth * k, i.naturalHeight * k); g.restore()
}
const SIGN = { done: '#1d7a4c', bad: '#c8321f' }
export function stamp(g, m, x, y, k, r) {
  ball(g, x, y, r + 1.5, '#14201b8c', '', 0); ball(g, x, y, r, WHITE, '', 0)
  if (!SIGN[k]) return coin(g, 'i_' + k, x, y, r - 1.8, 1.2)
  const s = (r * 1.3) / 12
  g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); g.strokeStyle = SIGN[k]; g.lineWidth = 3; g.stroke(new Path2D(D[k])); g.restore()
}
/** A small map of one field that cannot be moved. */
export const fieldPic = (poly) => { const m = new Sat((g) => shape(g, m, poly, poly[0], true), false); m.ready(() => m.see(poly, [20, 20, 20, 20], 17.6)); return m.el }
