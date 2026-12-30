/* The small parts every page is made of. */
import { D } from './icons.js'
import { Nav } from './nav.js'

const SVG = 'http://www.w3.org/2000/svg'
/** Makes an element: h('button.big', { onclick }, 'text', child). false and null children are left out. */
export function h(sel, props, ...kids) {
  if (props == null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {} }
  const [tag, ...cls] = sel.split('.'), el = document.createElement(tag || 'div')
  if (cls.length) el.className = cls.join(' ')
  if (tag === 'button') el.type = 'button'
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el[k] = v
    else if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b)
    else if (k === 'class') el.className += ' ' + v
    else if (k === 'value') el.value = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false && x !== ''))
  return el
}
export function svg(tag, props, ...kids) { const el = document.createElementNS(SVG, tag); for (const k in props) if (props[k] != null) el.setAttribute(k, props[k]); el.append(...kids.flat(9).filter(Boolean)); return el }
/** "**Now:** dry down": the words between the stars are strong. */
export const rich = (s) => s.split('**').map((x, i) => (i % 2 ? h('b', x) : x))
export const moves = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

export const icon = (k, size = 24, turn = 0) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, class: 'icon', 'aria-hidden': 'true', style: turn ? `transform:rotate(${turn}deg)` : null }, svg('path', { d: D[k] }))
export const art = (name) => `/art/${name}.webp`
/** A picture that fills its place. */
export const pic = (name, cls = '') => h('img', { src: art(name), alt: '', class: cls, draggable: 'false' })
const SIGN = { done: 'var(--good)', bad: '#c8321f', phone: 'var(--ink)' }
export const bi = (k, size = 46) => h('span.bi', { style: { '--s': size + 'px' } }, pic('i_' + k))
/** The picture of a kind of task; done and not possible are simple signs. */
export const badge = (k, size = 46) => (SIGN[k] ? h('span.sign', { style: { '--s': size + 'px', color: SIGN[k] } }, icon(k, size * 0.6)) : bi(k, size))
export const dot = (c) => h('span.dot', { style: { background: c } })
export const bar = (part) => h('span.bar', h('span', { style: { width: Math.min(1, part) * 100 + '%' } }))

/** The main button. */
export const go = (t, onclick, o = {}) => h('button.go', { onclick, class: o.light ? 'light' : '' }, h('span', t), o.plain ? null : icon('way'))
export const link = (t, onclick) => h('button.link', { onclick }, t)
export const demo = (t, onclick) => h('button.link.demo', { onclick }, t)
export const opt = (t, on, onclick, o = {}) => h('button.opt', { onclick, class: (on ? 'on ' : '') + (o.line ? 'line ' : '') + (o.mid ? 'mid' : ''), 'aria-pressed': o.sign ? null : String(!!on) }, h('span', t), o.sign ? icon(o.sign, 22) : on ? icon('done') : o.many ? h('span.tick') : null)
export const ib = (k, name, onclick, dark) => h('button.ib', { onclick, class: dark ? 'dark' : '', title: name, 'aria-label': name }, icon(k, 22))
/** Two or three small buttons below a tile: [icon, words, f, dark]. */
export const words = (...l) => h('.words', l.filter(Boolean).map(([k, t, f, dark]) => h('button', { onclick: f, class: dark ? 'dark' : '' }, icon(k, 19), t)))
export const box = (color, ...kids) => h('.box', { class: color }, kids)
export const h3 = (t) => h('h3', t)
export const p = (t, cls = '') => h('p', { class: cls }, typeof t === 'string' ? rich(t) : t)
export const hint = (t) => h('p.hint', t)
export const err = (t) => h('p.err', { role: 'alert' }, t)
/** Name and value in one line; with f it can be tapped. */
export const line2 = (t, v, f) => h(f ? 'button.line2' : '.line2', { onclick: f }, h('span', t), h('b', v))
export const choose = (t, onclick) => h('button.field.choose', { onclick }, h('span', t), icon('down'))
export const input = (v, name, change, o = {}) => h('input.field', { value: v, 'aria-label': name, maxlength: o.max ?? 80, inputmode: o.num ? 'numeric' : null, type: o.type ?? 'text', autocomplete: 'off', oninput: (e) => change(e.target.value) })
export const toNum = (s) => (s.trim() === '' || Number.isNaN(+s) ? null : +s)
export function stepper(v, by, unit, name, set) {
  const e = h('input.field', { value: v, 'aria-label': `${name}, ${unit}`, inputmode: 'decimal', autocomplete: 'off', oninput: () => set(toNum(e.value)) })
  const move = (d) => { e.value = String(Math.round(Math.max(0, (toNum(e.value) ?? 0) + d * by) * 100) / 100); set(toNum(e.value)) }
  return h('.stepper', h('div', h('button', { onclick: () => move(-1), 'aria-label': 'Less' }, '\u2212'), e, h('button', { onclick: () => move(1), 'aria-label': 'More' }, '+')), hint(unit))
}
/** Choice buttons in one row. l: [key, content...] */
export const pickRow = (l, on, f, cls = '') => h('.pick', { class: cls }, l.map(([k, ...kids]) => h('button', { onclick: () => f(k), class: k === on ? 'on' : '', 'aria-pressed': String(k === on) }, kids)))
export const segments = (l, on, f) => h('.segments', l.map(([k, t]) => h('button', { onclick: () => f(k), class: k === on ? 'on' : '', 'aria-pressed': String(k === on) }, t)))

/* ---------- pages ---------- */
const backB = () => h('button.back', { onclick: () => Nav.back() }, icon('back', 26), 'Back')
export const helpB = () => h('button.helpb', { onclick: () => Nav.helpOpen() }, icon('ask', 24), 'Explain this page')
export const head = (title, sub, back = true) => h('header.head', back && backB(), h('.t', h('h1', { tabindex: '-1' }, title), sub && h('p', sub)), helpB())
/** A page that scrolls. width: narrow, normal, wide */
export const page = (title, o, ...kids) => { const el = h('section.page', { class: o.width ?? '' }, h('.inner', head(title, o.sub, o.back !== false), kids)); Nav.scroll = el; return el }
/** The map on the left, everything about it on the right. */
export function mapPage(title, o, ...kids) {
  const panel = h('.panel', kids)
  Nav.scroll = panel
  return h('section.mappage', h('.mapside', o.map.el, h('.mapbar', o.back !== false && backB(), h('h1.pill', { tabindex: '-1' }, title), o.all && h('button.back', { onclick: o.all }, 'See all')), o.over, h('span.credit', o.credit)), h('aside.panelside', h('.paneltop', helpB()), panel))
}
