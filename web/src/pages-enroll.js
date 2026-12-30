/* Enrollment: the farmers, the parts, one page of questions. */
import { S, PLACE, ac, acres, farmState, fix1, isOpen, km, num, phone, toDo } from './data.js'
import { canvas } from './draw.js'
import * as F from './form.js'
import { many, dbl } from './form.js'
import { Nav } from './nav.js'
import { camera, chooser, closeSheet, sheet } from './overlay.js'
import { Sat, area, ball, fieldPic } from './sat.js'
import { bar, box, choose, demo, err, go, h, h3, hint, icon, input, line2, link, opt, p, page, stepper, words } from './ui.js'

const ORDER = { '': 0, started: 0, again: 1, no: 2, done: 3 }
export function enroll() {
  const n = toDo()
  return page('Enrollment', { width: 'wide', back: Nav.stack.length > 0, sub: n ? `${n} ${n > 1 ? 'farmers' : 'farmer'} to enroll` : 'All farmers are done.' }, h('.tasks', [...S.farmers].sort((a, b) => ORDER[a.state] - ORDER[b.state]).map((f) =>
    h('article.task', h('button.farmmain', { onclick: () => Nav.open('farmer', f) }, h('.farmpic', fieldPic(f.poly)), h('.row', h('b', f.code), h('span', farmState(f) || f.who), h('small', ac(f.acres)))),
      words(['phone', 'Call', () => Nav.phoneTo(f)], ['pin', 'Field', () => Nav.open('spot', f)], isOpen(f) && ['enroll', 'Enroll', () => Nav.startE(f), true])))))
}
export function farmer(f) {
  const no = () => sheet('Why not today?', h('.opts', [`${f.first} is not at home`, `${f.first} wants another day`, `${f.first} does not want to join`].map((w, i) => opt(w, false, () => { f.state = i === 2 ? 'no' : 'again'; f.why = w + '.'; Nav.open('enroll', null, 'root') }, { line: true }))))
  return page(f.code, { width: 'normal' }, h('.two', h('.lessontext', h('.farmpic.big', fieldPic(f.poly)), box('', h3(f.who), p(farmState(f) || 'Pre-enrolled yesterday'), p(`${ac(f.acres)} of paddy, ${km(f.house.m)} away`), p(phone(f.phone))), f.why && box('gold', h('b', f.why)), h('.pair', go('Call', () => Nav.phoneTo(f), { light: true, plain: true }), go('Route', () => Nav.homeWay(f), { light: true, plain: true }))),
    h('.lessontext', h('h2', `What ${f.first} said`), F.PRE.map((x) => line2(x.t, F.preText(f, x))), isOpen(f) ? [go(f.state === 'started' ? 'Continue the enrollment' : 'Start the enrollment', () => Nav.startE(f)), link('Not possible today', no)] : go('Back to the farmers', () => Nav.open('enroll', null, 'root')))))
}
const cannot = (l) => l.length > 0 && box('gold', h3('This field cannot join'), l.map((t) => p(t)))
export function parts(f) {
  const l = F.sections(f), ok = l.map((s) => F.open1(f, s)), next = ok.findIndex((i) => i >= 0), no = f.a.consent === 'no', rule = F.ruledOut(f.pre)
  const send = () => { f.state = 'done'; Nav.open('sent', f, 'root') }
  if (next < 0) Nav.hooks.main = send
  return page(f.who, { width: 'narrow', sub: next >= 0 ? 'Do the parts one after the other. You can stop and go on later.' : no ? `${f.first} does not agree.` : 'All parts are complete.' }, cannot(rule),
    l.map((s, k) => h('button.partb', { class: k === next ? 'next' : '', onclick: () => { f.pos[s.id] = Math.max(0, ok[k]); Nav.open('ask', { f, id: s.id }) } }, h('.t', h('b', s.t), h('small', { class: ok[k] < 0 ? 'good' : '' }, ok[k] < 0 ? 'Complete' : ok[k] > 0 ? `Page ${ok[k] + 1} of ${s.p.length}` : `${s.p.length} pages`)), icon(ok[k] < 0 ? 'done' : 'way'))),
    !no && h('.partb.later', h('.t', h('b', 'End of season survey'), h('small', 'Opens after the harvest'))),
    rule.length || no ? go('Finish', () => { f.state = 'no'; f.why = rule[0] ?? `${f.first} did not agree.`; Nav.open('enroll', null, 'root') }) : next >= 0 ? demo('For demo: fill in everything', () => { F.fillAll(f); Nav.draw() }) : go('Send to the team', send))
}
export function sent(f) { const n = toDo(); return page(`${f.first} is enrolled.`, { width: 'narrow', back: false }, h('p.lead', `Everything is sent to the team. They check it and say yes. ${n ? `${n} more today.` : ''}`), go(n ? 'Next farmer' : 'Back to the home page', () => Nav.open(n ? 'enroll' : 'home', null, 'root'))) }

/* ---------- one page of questions ---------- */
let bad = {}
const SAY = { read: 'Read aloud to ', ask: 'Ask ' }
export function ask({ f, id }) {
  const a = f.a, sec = () => F.sections(f).find((s) => s.id === id), s = sec(), i = Math.min(f.pos[id] ?? 0, s.p.length - 1), pg = s.p[i], real = pg.qs.filter((x) => x.asks), quick = real.length === 1 && (real[0].k === 'yes' || real[0].k === 'pick')
  f.pos[id] = i
  const who = (a.respondent && a.respondent !== 'farmer' && a.resp_name?.split(' ')[0]) || f.first
  function next() {
    bad = {}; sec().p[i].qs.forEach((x) => { const w = F.wrong(x, a); if (w) bad[x.id] = w })
    if (Object.keys(bad).length) { Nav.draw(); document.querySelector('.err')?.scrollIntoView({ block: 'center' }); return }
    f.seen[id] = Math.max(f.seen[id] ?? 0, i + 1)
    if (i + 1 < sec().p.length) { f.pos[id] = i + 1; return Nav.draw(true) }
    const k = Nav.stack.findLastIndex((x) => x.k === 'parts'); if (k >= 0) Nav.stack.length = k
    Nav.now = { k: 'parts', a: f, y: 0 }; Nav.draw(true)
  }
  function put(x, v, stay) { a[x.id] = v; delete bad[x.id]; const w = F.wrong(x, a); if (quick && !stay && !w) return next(); if (w && x.bad) bad[x.id] = w; Nav.draw() }
  Nav.up = () => { bad = {}; if (!i) return false; f.pos[id] = i - 1; Nav.draw(true); return true }
  return page(s.t, { width: 'narrow' }, bar((i + 0.5) / s.p.length), h('.row.asks', h('span.tag', SAY[pg.who] ? SAY[pg.who] + who : pg.who === 'give' ? 'Give the phone' : 'You do this'), h('small', `Page ${i + 1} of ${s.p.length}`)),
    pg.qs.map((x) => h('.question', question(f, x, put), bad[x.id] && err(bad[x.id]))), (!quick || a[real[0].id] != null) && go(i + 1 < s.p.length ? 'Next' : 'Save this part', next), demo('For demo: fill in this page', () => { F.fill(f, pg); F.fill(f, sec().p[i]); next() }))
}
let corner = null
function question(f, x, put) {
  const a = f.a, v = a[x.id], top = [h('h2.q', x.t), x.hint && hint(x.hint)], small = [h('label', x.t), x.hint && hint(x.hint)]
  switch (x.k) {
    case 'head': return h('p.crop', x.t)
    case 'known': return box('', h3(f.who), p(phone(f.phone)), p(`${ac(f.acres)} of paddy`))
    case 'note': return [top, box('', x.l.map((t) => p(t)))]
    case 'yes': return [top, h('.pair', F.YESNO.map(([k, t]) => opt(t, v === k, () => put(x, k), { mid: true })))]
    case 'pick': return [top, x.o.map(([k, t]) => opt(t, v === k, () => put(x, k)))]
    case 'many': { const n = many(v); return [top, x.o.map(([k, t]) => opt(t, n.includes(k), () => put(x, n.includes(k) ? n.filter((y) => y !== k) : [...n, k], true), { many: true })), x.all && n.length !== x.o.length && link('Tick all', () => put(x, x.o.map((y) => y[0]), true))] }
    case 'list': return [top, choose(x.o.find((y) => y[0] === v)?.[1] ?? 'Choose', () => chooser(x.t, x.o, v, (k) => put(x, k, true)))]
    case 'text': case 'phone': return [small, input(v ?? '', x.t, (t) => (a[x.id] = t.trim()), { max: x.k === 'phone' ? 10 : x.max, num: x.k === 'phone' || x.digits })]
    case 'count': if (v == null && !x.free) a[x.id] = x.from; return [top, stepper(a[x.id] == null ? '' : num(a[x.id]), x.by, x.unit, x.t, (n) => (a[x.id] = n))]
    case 'date': return [small, input(v ?? '', x.t, (t) => (a[x.id] = t || null), { type: 'date' })]
    case 'place': return [top, v ? box('mint', p('**The place is saved.** Check it below.')) : go('I am here', () => { Object.assign(a, PLACE); put(x, 'ok', true) }, { light: true })]
    case 'pre': a[x.id] ??= 'ok'; return [top, F.PRE.map((r) => line2(r.t, F.preText(f, r), () => { if (r.o) return chooser(r.t, r.o, f.pre[r.k], (k) => { f.pre[r.k] = k; Nav.draw() }); let n = f.acres; sheet(r.t, stepper(num(n), 0.5, 'acres', r.t, (y) => (n = y > 0 ? y : 1)), go('Save', () => { f.pre.acres = n; closeSheet(); Nav.draw() })) })), cannot(F.ruledOut(f.pre))]
    case 'photo': {
      const again = () => camera(x.what, x.tall, null, () => put(x, 'ok', true)), c = a[x.id + '_cover'] === 1
      if (!v) return [top, go('Open the camera', again)]
      return [top, h('.box.white.paper', h('b', x.what), h('p', 'Example photo'), x.cover && h('.digits', c ? h('span.black', { 'aria-label': 'covered' }) : '0000 0000', ' ', a[x.id.replace('photo', 'last4')] || '0000')), x.cover && !c && go('Cover the first 8 numbers', () => { a[x.id + '_cover'] = 1; put(x, 'ok', true) }, { light: true }), link('Take it again', again)]
    }
    case 'sign': return [top, sign(a, x), link('Clear', () => { a[x.id] = null; a[x.id + '_l'] = null; Nav.draw() })]
    case 'map': return [top, corners(f, x, a)]
    case 'crops': return [top, crops(f, x, a, put)]
    case 'food': return [top, food(x, a, put)]
  }
}
/** A place to sign with the mouse or a finger. */
function sign(a, x) {
  const l = (a[x.id + '_l'] ??= [])
  const el = canvas('sign', (g, w, hi) => {
    g.strokeStyle = '#17231d66'; g.lineWidth = 1; g.beginPath(); g.moveTo(24, hi - 40); g.lineTo(w - 24, hi - 40); g.stroke()
    if (!l.length && a[x.id]) { g.fillStyle = '#17231d'; g.font = '500 22px Padia'; g.fillText('Example signature', 28, hi - 52) }
    g.strokeStyle = '#17231d'; g.lineWidth = 2.6; l.forEach((s) => { g.beginPath(); s.forEach(([p, q], i) => (i ? g.lineTo(p, q) : g.moveTo(p, q))); g.stroke() })
  }, { role: 'img', 'aria-label': 'Signature' })
  const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); l.push([at(e)]) }
  el.onpointermove = (e) => { if (el.hasPointerCapture(e.pointerId)) { l.at(-1).push(at(e)); el.redraw() } }
  el.onpointerup = () => { if (l.some((s) => s.length > 4)) { a[x.id] = 'ok'; delete bad[x.id] } }
  return el
}
/** The field on the map: walk around it, or tap the corners. */
function corners(f, x, a) {
  const l = many(a[x.id]), m = new Sat((g) => { const q = many(a[x.id]); if (q.length > 1) area(g, m, q, '#3fa6d359', '#fff', 3, q.length > 2); q.forEach((c) => ball(g, m.px(c), m.py(c), 7, '#17231d')); if (!q.length) ball(g, m.px(f.poly[0]), m.py(f.poly[0]), 8, '#2f7de1') })
  const see = corner
  corner = null; m.ready(() => { if (see) [m.x, m.y, m.z] = see; else m.see(l.length > 2 ? l : f.poly, [50, 50, 50, 50], 18.4) })
  m.tapAt = (q) => { a[x.id] = [...many(a[x.id]), m.un(...q)]; delete bad[x.id]; corner = [m.x, m.y, m.z]; Nav.draw() }
  const n = l.length > 2 ? acres(l) : 0, text = h('p.strong', n > 0 ? `${fix1(n)} acres on the map. ${dbl(a.project_land) > 0 ? `${f.first} said ${num(a.project_land)}.` : ''}` : 'No corner yet')
  function walk() {
    text.textContent = 'Walking\u2026'; m.tapAt = null; m.see(f.poly, [50, 50, 50, 50], 18.4, 500)
    let i = 0
    const step = () => { if (!m.here) return; a[x.id] = f.poly.slice(0, ++i); m.invalidate(); if (i < f.poly.length) setTimeout(step, 650); else { delete bad[x.id]; setTimeout(() => m.here && Nav.draw(), 500) } }
    setTimeout(step, 600)
  }
  return [h('.mapbox', m.el, h('span.credit', 'Esri')), text, l.length ? link('Start again', () => { a[x.id] = null; Nav.draw() }) : go('Walk around the field', walk, { light: true })]
}
function crops(f, x, a, put) {
  const now = many(a[x.id]), s = x.s, before = F.season(s.y + 1, s.s), from = x.copy ?? `crops_${before.id}`, k = `${x.id}_a_`, w = `${x.id}_v_`, old = many(a[from]), none = (c) => c === 'fallow' || c === 'dk'
  return [hint(F.MONTHS[s.s]), !now.length && old.length > 0 && opt(`${x.copy ? 'As told before' : `Same as ${before.t}`}: ${old.map(F.cropName).join(', ')}`, false, () => { F.grown(a, from).forEach((c) => { a[k + c] = a[`${from}_a_${c}`]; a[w + c] = a[`${from}_v_${c}`] }); put(x, old, true) }),
    now.map((c) => box('mint', h('.row', h('b.big', F.cropName(c)), h('button.plain', { onclick: () => put(x, now.filter((y) => y !== c), true) }, 'Remove')), !none(c) && [stepper(a[k + c] == null ? '' : num(a[k + c]), 0.5, 'acres', 'Acres', (n) => (a[k + c] = n)), choose(F.varieties(c).find((y) => y[0] === a[w + c])?.[1] ?? 'Which variety?', () => chooser('Which variety?', F.varieties(c), a[w + c], (y) => { a[w + c] = y; Nav.draw() }))])),
    !now.some(none) && choose(now.length ? 'Add another crop' : 'Choose the crop', () => chooser('Choose the crop', F.cropsOf(s.s).filter(([c]) => !now.includes(c) && (!now.length || !none(c))), '', (c) => { a[k + c] ??= f.acres; put(x, [...now, c], true) }))]
}
function food(x, a, put) {
  const now = many(a[x.id])
  return [...F.foods(x.c).map((c) => [c, F.FOOD[c][0]]), ['none', 'No fertiliser']].map(([c, t]) => {
    const on = now.includes(c), n = `${x.id}_n_${c}`, g = `${x.id}_kg_${c}`, kg = h('p.strong'), say = () => (kg.textContent = `${num(dbl(a[n]) * dbl(a[g]))} kg for one acre`)
    const tap = () => { if (!on && c !== 'none') { if (dbl(a[n]) <= 0) a[n] = 1; a[g] ??= F.FOOD[c][1] } put(x, on ? now.filter((y) => y !== c) : c === 'none' ? ['none'] : [...now.filter((y) => y !== 'none'), c], true) }
    if (on && c !== 'none') say()
    return [opt(t, on, tap, { many: true }), on && c !== 'none' && box('mint', stepper(num(dbl(a[n])), 0.5, `bags for one acre, ${num(dbl(a[g]))} kg each`, 'Bags', (y) => { a[n] = y ?? 0; say() }), kg)]
  })
}
