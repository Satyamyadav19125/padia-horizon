/* What opens on top of a page: small windows, the example camera, and the helper that speaks. */
import { isClient } from './data.js'
import { Nav } from './nav.js'
import { bar, h, h3, icon, opt, pic } from './ui.js'
import { asks, says, vkey } from './words.js'

/* ---------- a small window ---------- */
export const over = { sheet: null, cam: null, talk: null }
function dialog(slot, cls, ...kids) {
  over[slot]?.close()
  const d = h('dialog.' + cls, kids)
  d.onclose = () => { d.remove(); if (over[slot] === d) over[slot] = null }
  over[slot] = d; document.body.append(d); d.showModal()
  return d
}
export const closeSheet = () => over.sheet?.close()
export function sheet(title, ...kids) {
  const d = dialog('sheet', 'sheet', h('.sheethead', h('h2', title), h('button.ib', { onclick: closeSheet, 'aria-label': 'Close' }, icon('bad', 22))), kids)
  d.onclick = (e) => { if (e.target === d) d.close() }
  d.setAttribute('aria-label', title)
}
export const chooser = (t, l, now, f) => sheet(t, h('.opts', l.map(([id, x]) => opt(x, id === now, () => { closeSheet(); f(id) }, { line: true }))))
/** The camera of the demo: a frame, or the example photo. */
export function camera(what, tall, photo, done) {
  const take = () => { d.classList.add('flash'); setTimeout(() => { if (over.cam === d) { d.close(); done() } }, 220) }
  const d = dialog('cam', 'cam', h('button.back', { onclick: () => d.close() }, icon('back', 26), 'Back'), photo ?? h('.frame', { class: tall ? 'tall' : '' }, h('p', `${what} inside the frame.`), h('p', 'The camera opens here in the app.')), h('button.shutter', { onclick: take, 'aria-label': 'Take the photo', autofocus: true }))
}

/* ---------- the helper: speaks line by line and shows the same words ---------- */
const audio = new Audio()
function pageKey(x) { const n = Nav.now; return x ? ['field', x] : n.k === 'monitor' && n.a ? ['field', n.a] : n.k === 'home' && isClient() ? ['chome', null] : [n.k, n.a] }
export function helpClose() { const t = over.talk; if (!t) return; over.talk = null; audio.pause(); t.el.remove() }
export function helpOpen(x) {
  helpClose()
  const [k, a] = pageKey(x), s = says(k, a), q = asks(k, a), l = [...s.slice(1), q.q]
  const t = { i: 0, on: false, end: false }
  const lines = l.map((w, n) => h('button', { onclick: () => at(n) }, w)), progress = bar(0), num = h('b'), play = h('button.play', { onclick: toggle }), next = h('button.go', { onclick: q.f }, h('span', q.b), icon('way'))
  t.el = h('aside.talk', { role: 'dialog', 'aria-label': 'Explanation' },
    h('.talkbox', h3(s[0]), h('.lines', lines), next),
    h('.talkbar', pic('a_helper'), play, h('.where', progress, num), h('button.round', { onclick: helpClose, 'aria-label': 'Close' }, icon('bad', 24))))
  const fill = (p) => (progress.firstChild.style.width = Math.min(1, p) * 100 + '%')
  function paint() {
    lines.forEach((b, n) => { b.classList.toggle('now', n === t.i); if (n === t.i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current') })
    num.textContent = `${t.i + 1} of ${l.length}`; play.replaceChildren(icon(t.on ? 'pause' : 'play', 30)); play.setAttribute('aria-label', t.on ? 'Pause' : 'Play'); next.classList.toggle('last', t.i === l.length - 1)
    const c = lines[t.i].parentElement; c.scrollTo({ top: lines[t.i].offsetTop - 50, behavior: 'smooth' })
  }
  const stop = () => { if (over.talk === t) { t.on = false; paint() } }
  function at(n) { t.i = n; t.end = false; t.on = true; fill(n / l.length); audio.src = `/voice/${vkey(l[n])}.mp3`; audio.play().catch(stop); paint() }
  function toggle() { if (t.on) { audio.pause(); t.on = false } else if (t.end) return at(0); else { t.on = true; audio.play().catch(stop) } paint() }
  audio.ontimeupdate = () => { if (over.talk === t && audio.duration) fill((t.i + audio.currentTime / audio.duration) / l.length) }
  audio.onended = () => { if (over.talk !== t) return; if (t.i < l.length - 1) at(t.i + 1); else { t.on = false; t.end = true; fill(1); paint() } }
  over.talk = t; document.body.append(t.el); at(0); play.focus({ preventScroll: true })
}
