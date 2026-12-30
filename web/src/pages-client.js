/* The pages of the client: daily plan, live data, paddy polygons, report. The field agent sees the daily plan too. */
import * as D from './data.js'
import { S, ac, clock, cmt, level, nf, num, pct } from './data.js'
import { curve, outline } from './draw.js'
import { Nav } from './nav.js'
import { over, sheet } from './overlay.js'
import { homeTile, shot, who } from './pages-field.js'
import { Sat, ball, coin, fshape, road, stamp } from './sat.js'
import { badge, bar, bi, box, dot, go, h, h3, hint, link, mapPage, opt, p, page, pic, pickRow, segments } from './ui.js'

export function home() {
  S.map = false
  const el = h('section.page.wide', h('.inner', who('f_10', 'Demo client', `${D.PROJECT}, ${D.today()}`), h('.tiles.four', homeTile('plan', 'a_plan', 'Daily plan', `10 field agents, ${D.today()}`), homeTile('live', 'a_live', 'Live data', 'Readings from the fields, as they come in'), homeTile('paddy', 'a_paddy', 'Paddy polygons', 'All fields from above'), homeTile('report', 'a_report', 'Report', 'Day, week, quarter'))))
  Nav.scroll = el
  return el
}
export const me = () => page('Profile', { width: 'narrow', back: Nav.stack.length > 0 }, h('.person', pic('f_10', 'face'), h('.t', h('b', 'Demo client'), h('p', D.PROJECT))), go('Sign out', () => Nav.signOut(), { light: true }))

/* ---------- daily plan: map and team ---------- */
const face = (i) => (i === 6 ? 'a_agent' : `f_${i > 6 ? i - 1 : i}`)
function planMap(sel) {
  const l = sel ? [sel] : D.agents()
  const m = new Sat((g) => {
    l.forEach((a) => road(g, m, a.line, sel ? [[7, '#fffffff2'], [4.5, '#2f7de1']] : [[4.5, '#fffffff2'], [2.5, '#2f7de1']]))
    if (sel) { const d = D.doneOf(sel); sel.pts.forEach((q, j) => stamp(g, m, m.px(q.at), m.py(q.at), j < d ? 'done' : q.k, 12)) }
    l.forEach((a) => { const at = D.placeOf(a), r = sel ? 23 : 20, x = m.px(at), y = m.py(at); ball(g, x, y, r + 2.5, sel ? '#1d6c94' : '#fff', '#14201b8c', 1.5); coin(g, face(a.i), x, y, r) })
  })
  return m
}
export function plan() {
  const l = D.agents(), m = planMap(), every = l.flatMap((a) => a.line), see = (ms) => m.see(every, [100, 50, 40, 50], 18, ms)
  m.ready(() => see(0))
  m.tapAt = ([x, y]) => { const [a, d] = l.map((q) => { const at = D.placeOf(q); return [q, Math.hypot(m.px(at) - x, m.py(at) - y)] }).sort((q, r) => q[1] - r[1])[0]; if (d < 34) Nav.open('agent', a) }
  return mapPage('Daily plan', { map: m, credit: 'Esri, OpenStreetMap', back: Nav.stack.length > 0, all: () => see(700) }, h('h2', `${D.today()}, ${clock(D.nowT())}`), p(`10 field agents, ${D.total()} tasks, ${l.reduce((s, a) => s + D.doneOf(a), 0)} done`),
    h('.list', l.map((a) => { const d = D.doneOf(a); return h('.item', h('button.itemmain', { onclick: () => Nav.open('agent', a) }, pic(face(a.i), 'face mid'), h('.t', h('b', a.id), h('small', `${a.v}. ${D.doing(a)}.`), bar(d / a.size)), h('.count', h('b', d), h('small', `of ${a.size}`)))) })))
}
export function agent(a) {
  const m = planMap(a), d = D.doneOf(a), r = (k, t, n) => h('.line3', bi(k, 44), h('span', p(t)), n && h('b', n))
  m.ready(() => m.see(a.line, [110, 60, 50, 60], 17))
  return mapPage(a.id, { map: m, credit: 'Esri, OpenStreetMap', all: () => m.see(a.line, [110, 60, 50, 60], 17, 600) }, h('.card', pic(face(a.i), 'face mid'), h('.t', h('h2', a.id), h('p', `${a.v}, ${clock(a.start)} to ${clock(a.end)}`))), box('white', h3(D.doing(a)), bar(d / a.size), p(`${d} of ${a.size} tasks done`)),
    h('h3', 'Plan for today'), D.KINDS.filter((k) => a.cnt(k) > 0).map((k) => r(k, `**${D.T_[k][0]}**`, a.cnt(k))), h('h3', 'Needs today'), D.needs(a).map(([k, t, w]) => r(k, `**${t}** ${w}`)),
    D.live7(a) ? go('My daily tasks', () => Nav.open('daily')) : D.isClient() && go(`Live data of ${a.id.slice(6)}`, () => { S.la = a.i; S.lt = 'raw'; Nav.open('live') }))
}

/* ---------- live data: raw, process, clean ---------- */
export function live() {
  const nums = {}, made = {}, grid = h('.grid'), none = p('Nothing here now.'), more = link('Show more', () => { S.ln += 24; fill() })
  const tile = (r) => (made[`${r.id}${D.stage(r)}`] ??= (() => {
    const s = D.stage(r), k = S.lt
    return h('button.reading', { onclick: () => Nav.open('rec', r) }, h('span.readingpic', pic('p_' + r.img, r.blur ? 'blur' : '')), k !== 'raw' && (s === 'open' ? bi('flag', 44) : s === 'check' ? bi('process', 44) : badge('done', 44)), h('.t', h('b', cmt(k === 'clean' ? r.ok : r.cm)), h('small', `${clock(r.t)}, ${r.code}`), h('small', k === 'process' ? D.okText(r) : r.a.v)))
  })())
  const time = h('span')
  /** Only the tiles that are new are made; the others stay. */
  function fill() {
    const all = D.recs().filter((r) => S.la == null || r.a.i === S.la), l = all.filter((r) => D.inTab(r, S.lt)), show = l.slice(0, S.ln).map(tile), keep = new Set(show)
    for (const k in nums) nums[k].textContent = `${all.filter((r) => D.inTab(r, k)).length} readings`
    ;[...grid.children].forEach((c) => { if (!keep.has(c)) c.remove() }); show.forEach((v, i) => { if (grid.children[i] !== v) grid.insertBefore(v, grid.children[i] ?? null) })
    none.hidden = l.length > 0; more.hidden = l.length <= S.ln; time.textContent = `${D.today()}, ${clock(S.ct)}`
  }
  const el = page('Live data', { width: 'wide', back: Nav.stack.length > 0, sub: time }, pickRow(Object.entries(D.LT).map(([k, t]) => [k, bi(k, 52), h('b', t[0]), (nums[k] = h('small'))]), S.lt, (k) => { S.lt = k; S.ln = 24; Nav.draw() }), p(D.LT[S.lt][1]), S.la != null && opt(`Only ${D.agents()[S.la].id.toLowerCase()}`, false, () => { S.la = null; Nav.draw() }, { sign: 'bad' }), grid, none, more)
  fill()
  // one minute of the example day goes by every 5 seconds, only while the page can be seen
  const me = Nav.now, timer = setInterval(() => { if (Nav.now !== me || !el.isConnected) return clearInterval(timer); if (!over.talk && !over.sheet && !document.hidden) { D.liveStep(); fill() } }, 5000)
  return el
}
export function rec(r) {
  const s = D.stage(r), end = s === 'ok' || s === 'fixed', li = (k, a, b, c) => h('.stage', k ? bi(k, 60) : h('span.empty'), h('.t', h('small', a), h('b', b), c && h('p', c)))
  return page(r.code, { width: 'normal' }, h('.two', shot(r.img, r.blur, [`${r.code}, ${r.a.v}, ${D.STATE}`, `${D.deg(r.at[0], 'N', 'S')}, ${D.deg(r.at[1], 'E', 'W')}`, `${D.day()}, ${clock(r.t)}`], `Water ${cmt(r.cm)}`), h('.lessontext',
    li('raw', `Raw, ${clock(r.t)}`, `${cmt(r.cm)}, ${level(r.cm)}`, `Sent by ${r.a.id.toLowerCase()}. This stays as it is, forever.`), li(r.flag ? 'flag' : 'process', `Process, ${clock(r.t + 1)}`, r.flag?.[0] ?? (s === 'check' ? 'Number, photo, place and time are compared.' : 'Number, photo, place and time fit together.'), r.flag?.[1]),
    li(end && 'clean', 'Clean' + (s === 'fixed' ? `, ${clock(r.fixT)}` : s === 'ok' ? `, ${clock(r.t + 2)}` : ''), end ? `${cmt(r.ok)}, ${level(r.ok)}` : s === 'open' ? 'Waits for the correction' : 'Comes after the check', s === 'fixed' && `Corrected by ${r.a.id.toLowerCase()}.`))))
}

/* ---------- paddy polygons: map and list ---------- */
const color = (f) => D.FST[f.st][1]
export function paddy() {
  const l = D.mapF(), f = S.pf, every = D.fields().flatMap((x) => x.poly), pad = [100, 50, 50, 50], old = Nav.paddyView
  const m = new Sat((g) => { l.forEach((x) => x !== f && fshape(g, m, x, color(x), false)); if (f) fshape(g, m, f, color(f), true) })
  m.ready(() => { if (old) [m.x, m.y, m.z] = old; else m.see(every, pad); if (f) m.see(f.poly, [150, 150, 150, 150], 17, old ? 600 : 0) })
  Nav.leave = () => (Nav.paddyView = m.w ? [m.x, m.y, m.z] : old)
  const list = () => { S.pf = null; Nav.draw(true, Nav.now.list) }, pick = (x) => { if (!S.pf) Nav.now.list = Nav.scroll.scrollTop; S.pf = x; Nav.draw(true) }
  Nav.up = () => { if (S.pf) { list(); return true } Nav.leave = () => (Nav.paddyView = null); return false }
  m.tapAt = ([a, b]) => { const q = m.un(a, b), t = l.find((x) => D.hit(x.poly, q)) ?? l.map((x) => [x, Math.hypot(m.px(x.c) - a, m.py(x.c) - b)]).filter((x) => x[1] < 24).sort((x, y) => x[1] - y[1])[0]?.[0]; if (t) pick(t); else if (S.pf) list() }
  const o = { map: m, credit: 'Esri', back: !!f || Nav.stack.length > 0, all: () => { S.pf = null; S.fk = null; Nav.leave = () => (Nav.paddyView = null); Nav.draw() } }
  if (f) return mapPage(f.code, o, h('.card', dot(color(f)), h('.t', h('h2', f.code), h('p', `${f.who}, ${ac(f.ac)}`))), p(`**${D.FST[f.st][0]}.** ${f.problem ?? f.fix ?? ''}`),
    f.st === 'join' ? p('The enrollment is planned for today.') : [h('.stats', [[f.dd, 'dry downs'], [cmt(f.last.cm), `${f.last.days} ${f.last.days > 1 ? 'days' : 'day'} ago`], [`${f.time} of 18`, 'readings on time']].map(([a, b]) => h('div', h('b', a), h('small', b)))), go('Full report of this field', () => Nav.open('plot', f))], link('Back to the list', list))
  return mapPage('Paddy polygons', o, h('h2', `${D.VILLAGE}, ${D.fields().length} fields`), pickRow(Object.entries(D.FST).map(([k, t]) => [k, dot(t[1]), h('b', D.cntF(k)), h('small', t[0])]), S.fk, (k) => { S.fk = S.fk === k ? null : k; Nav.draw() }),
    h('.list', l.map((x) => h('.item', h('button.itemmain', { onclick: () => pick(x) }, outline(x.poly, D.wx, D.wy), h('.t', h('b', x.code), h('small', `${x.who}, ${ac(x.ac)}`)), h('span.state', dot(color(x)), x.last ? cmt(x.last.cm) : 'New'))))))
}
export function plot(f) {
  const wk = S.fp === 'week', s = wk ? f.s.slice(-2) : f.s, m = new Sat((g) => fshape(g, m, f, color(f), true)), neg = (d) => num(d).replace('-', '\u2212') + ' cm'
  m.ready(() => m.see(f.poly, [110, 110, 90, 110], 17.6))
  const w = h('p', { 'aria-live': 'polite' }), l = f.s.slice(wk ? -3 : -18), low = (q) => cmt(Math.min(...q.map((x) => x.cm)))
  const rows = wk ? [['Readings', '2', '2'], ['Lowest water', low(s), cmt(-11)]] : [['Dry downs', f.dd, num(D.pavg((x) => x.dd))], ['Average dry down', neg(f.low), neg(D.pavg((x) => x.low))], ['Readings on time', `${f.time} of 18`, `${num(D.pavg((x) => x.time))} of 18`], ['Corrections', f.cor, num(D.pavg((x) => x.cor))]]
  const el = mapPage(f.code, { map: m, credit: 'Esri' }, h('.card', dot(color(f)), h('.t', h('h2', f.code), h('p', `${f.who}, ${ac(f.ac)}, ${D.VILLAGE}`))), (f.problem || f.fix) && box('gold', p(`**${f.problem ?? f.fix}** ${f.problem ? 'A field agent goes there today.' : 'The field agent corrects it today.'}`)),
    segments([['week', 'This week'], ['season', 'Since planting']], S.fp, (k) => { S.fp = k; S.dot = null; Nav.draw() }),
    box('white', h3('Water in the pipe'), curve(l, S.dot != null && S.dot < l.length ? S.dot : null, (q, i) => { if (i !== l.length - 1 || S.dot != null) S.dot = i; w.replaceChildren(h('b', `${D.dayShort(q.d)}: ${cmt(q.cm)}`), `, ${q.cm > 0 ? 'after irrigating' : q.cm <= -10 ? 'dry enough to irrigate' : 'still drying'}`) }), w),
    box('white', h('table', h('thead', h('tr', ['', 'This field', 'All fields'].map((t) => h('th', t)))), h('tbody', rows.map(([a, b, c]) => h('tr', h('td', a), h('td', h('b', b)), h('td', c)))))),
    box('white', h3('Last photo'), h('.lastphoto', pic('p_' + f.last.img), h('.t', h('b', cmt(f.last.cm)), h('p', level(f.last.cm)), h('p', D.day(f.last.days))))))
  el.classList.add('widepanel')
  return el
}

/* ---------- report: one page with filters ---------- */
const COL = ['#1d6c94', '#e3a52f', '#9fb4bf'], RI = { enroll: 'enroll', monitor: 'ruler', water: 'call', fix: 'fix' }
function bars(l) { const m = Math.max(...l.map((x) => x[1])); return h('.bars', l.map(([t, n]) => h('div', h('span', t), h('b', nf(n)), h('i', { style: { width: Math.max(1, (n * 100) / m) + '%' } })))) }
function cols(l, lab, key) {
  const m = Math.max(...l), i = S.bar?.[0] === key ? S.bar[1] : l.length - 1 - (l.at(-1) > 0 ? 0 : 1)
  return h('.cols', l.map((n, j) => h('button', { onclick: () => { S.bar = [key, j]; Nav.draw() }, class: j === i ? 'on' : '', 'aria-label': `${lab[j]}: ${nf(n)}`, 'aria-pressed': String(j === i), title: `${lab[j]}: ${nf(n)}` }, h('b', j === i ? nf(n) : ''), h('i', { style: { height: (n * 170) / m + 2 + 'px' } }), h('small', lab[j]))))
}
export function report() {
  const k = S.rk, q = S.rp, r = D.REP[k][q]
  return page('Report', { width: 'wide', back: Nav.stack.length > 0, sub: D.RP[q][1] },
    h('.filters', pickRow(Object.entries(D.RK).map(([x, t]) => [x, bi(RI[x], 48), h('b', t)]), k, (x) => { S.rk = x; S.bar = null; Nav.draw() }), segments(Object.entries(D.RP).map(([x, t]) => [x, t[0]]), q, (x) => { S.rp = x; S.bar = null; Nav.draw() })),
    h('.headline', h('h2', D.rsay(k, r)), p(D.rs2(k, r))),
    h('.cards',
      box('white', h3({ monitor: 'Planned readings', water: 'Fields that got water', fix: 'Mistakes' }[k] ?? (q === 'quarter' ? 'All farmers' : 'Farmers visited')), h('.parts', r.parts.map(([, n], i) => h('i', { style: { flexGrow: Math.max(n, r.b * 0.012), background: COL[i] } }))), r.parts.map(([t, n], i) => h('.part', h('span.dot.flat', { style: { background: COL[i] } }), h('span', t), h('b', nf(n)), h('small', pct(n, r.b))))),
      r.why && box('white', h3(k === 'enroll' ? 'Why farmers do not join' : 'What was wrong'), bars((k === 'enroll' ? D.WHYN : D.WHYF).map((t, i) => [t, r.why[i]]))),
      r.run && box('white', h3(({ enroll: 'New farmers', monitor: 'Readings' }[k] ?? 'Mistakes') + (q === 'week' ? ' per day' : ' per week')), cols(r.run, q === 'week' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : r.run.map((_, i) => `W${i + 1}`), k + q)),
      r.dist && box('white', h3('Dry downs per field since planting'), bars(r.dist.map(([a, b]) => [`${a} dry downs`, b])), p('Average: 4.5 for each field.'))),
    hint('From clean data only. All numbers are examples.'), go('Save as PDF', () => sheet('Save as PDF', p('In the app this saves the report with all numbers and photos, ready to send.'))))
}
