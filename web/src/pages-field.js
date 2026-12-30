/* Sign in and the pages of the field agent. */
import * as D from './data.js'
import { S, ac, clock, cmt, km, level, mins } from './data.js'
import { ground, logoView, pipe } from './draw.js'
import { Nav } from './nav.js'
import { camera, sheet } from './overlay.js'
import { Sat, ball, drop, fieldPic, road, shape } from './sat.js'
import { badge, bi, box, choose, demo, err, go, h, h3, head, hint, ib, icon, input, link, mapPage, moves, opt, p, page, pic, pickRow, words } from './ui.js'
import { LESSONS, RULES, tryText } from './words.js'

/* ---------- sign in ---------- */
export function login() {
  let pw = S.user ? 'padia-example' : ''
  const error = h('div'), no = (t) => error.replaceChildren(err(t))
  const pass = input(pw, 'Password', (v) => (pw = v), { type: 'password' })
  const show = h('button.show', { onclick: () => { const hid = pass.type === 'password'; pass.type = hid ? 'text' : 'password'; show.textContent = hid ? 'Hide' : 'Show' } }, 'Show')
  const enter = () => {
    if (!S.user) return no('Choose the username.')
    if (pw !== 'padia-example') return no(pw ? 'The password is wrong.' : 'Write your password.')
    S.role = S.user === D.AGENT ? 'field' : 'client'; Nav.open('home', null, 'root')
  }
  const user = choose(S.user || 'Choose', () => { S.drop = !S.drop; Nav.draw() })
  user.setAttribute('aria-label', `Username: ${S.user || 'Choose'}`); user.setAttribute('aria-expanded', String(S.drop))
  const list = S.drop && h('.drop', [D.AGENT, 'Demo client'].map((d) => h('button', { onclick: () => { S.user = d; S.drop = false; Nav.draw() } }, d)), h('button', { disabled: true }, 'Demo team', h('small', 'Under development')))
  return h('section.login',
    h('.loginart', pic('g_project')),
    h('form.loginform', { onsubmit: (e) => { e.preventDefault(); enter() } }, (Nav.logo = logoView(200)), h('h1', D.hello()), h('p.lead', 'Sign in with the access we gave you.'),
      h('label', 'Username'), h('.dropbox', user, list), h('label', 'Password'), h('.passbox', pass, show), error, go('Sign in', enter),
      link('No access yet?', () => sheet('How to get access', p('Nobody can register here. We give access only to the people who work with us.'), h('ol.how', ['Contact us and give us your email.', 'We approve your email.', 'We give you a password. It is only for you. Do not share it.'].map((t) => h('li', t))), p('**Lost your password?** Contact us. We give you a new one.'))),
      h('button.hidden', { type: 'submit', tabindex: '-1', 'aria-hidden': 'true' })))
}

/* ---------- home ---------- */
export const NAME = { guide: 'Project guidelines', train: 'AWD training', daily: 'Daily tasks', plan: 'Daily plan', enroll: 'Enrollment', monitor: 'Monitoring', helps: 'Help a farmer', fix: 'Corrections' }
function sub(k) {
  const n = D.modN(k)
  if (!n) return 'All done'
  return k === 'monitor' ? `${D.count('call')} want to irrigate, ${D.count('reg')} scheduled` : k === 'enroll' ? `${n} ${n > 1 ? 'farmers' : 'farmer'} to visit` : k === 'helps' ? D.open3('help')[0].problem : 'Do it again'
}
/** A big tile with a picture and the red number. */
export const homeTile = (k, art, name, text, n, cls = '') => h('button.tile', { class: cls, onclick: () => Nav.open(k), 'aria-label': `${name}${n > 0 ? `, ${n} to do` : ''}. ${text}` }, h('.tilepic', pic(art), n > 0 && h('span.nr', n)), h('.tiletext', h('b', name), text && h('span', text)))
export const who = (img, name, text) => h('header.who', pic(img, 'face'), h('.t', h('p', D.hello().replace('.', ',')), h('h1', { tabindex: '-1' }, name), h('p', text)), h('button.helpb', { onclick: () => Nav.helpOpen() }, icon('ask', 24), 'Explain this page'))
export function home() {
  S.map = false
  const l = ['enroll', 'monitor', 'helps', 'fix'].sort((a, b) => D.modN(b) - D.modN(a)), wait = waiting(), el = h('section.page.wide')
  el.append(h('.inner', who('a_agent', S.agent, `${D.PROJECT}, ${D.today()}`),
    !S.net && h('button.box.gold.offline', { onclick: () => Nav.open('me') }, `No internet. ${wait ? `${wait} ${wait === 1 ? 'photo waits' : 'photos wait'} in the phone and ${wait === 1 ? 'is' : 'are'} sent later.` : 'You can work as always.'}`),
    h('.tiles.home', homeTile('daily', 'a_daily', NAME.daily, D.today(), D.modN('daily'), 'big'), l.map((k) => homeTile(k, 'a_' + (k === 'helps' ? 'help' : k), NAME[k], sub(k), D.modN(k)))),
    h('.tiles.three', homeTile('plan', 'a_plan', NAME.plan, 'What all 10 field agents do', 0, 'flat'), homeTile('guide', 'a_guide', NAME.guide, `${RULES.length} rules`, 0, 'flat'), homeTile('train', 'a_train', NAME.train, `${LESSONS.length} steps`, 0, 'flat'))))
  Nav.scroll = el
  return el
}
const waiting = () => D.shots().filter((x) => !x.shot.sent).length
export function me() {
  const nm = h('b', S.agent), wait = waiting()
  const tool = (t, f) => h('button.line2', { onclick: f }, h('b', t), icon('way', 20)), root = () => Nav.open('home', null, 'root')
  return page('Profile', { width: 'narrow', back: Nav.stack.length > 0 },
    h('.person', pic('a_agent', 'face'), h('.t', nm, h('p', D.PROJECT))), h('label', 'Your name'), input(S.agent, 'Your name', (v) => { S.agent = v.trim() || D.AGENT; nm.textContent = S.agent }, { max: 24 }),
    h('button.net', { role: 'switch', 'aria-checked': String(S.net), onclick: () => { S.net = !S.net; if (S.net) D.shots().forEach((x) => (x.shot.sent = true)); Nav.draw() } }, h('.t', h('b', `Internet ${S.net ? 'on' : 'off'}`), h('small', S.net ? 'Every photo is sent at once.' : `${wait} ${wait === 1 ? 'photo waits' : 'photos wait'} in the phone. GPS and camera still work.`)), h('span.switch', { class: S.net ? 'on' : '' })),
    h('h2.small', 'For demo'), tool('Finish all fields', () => { D.finishAll(); root() }), tool('Enroll all farmers', () => { S.farmers.forEach((f) => { if (!f.state) f.state = 'done' }); root() }), tool('Start the day again', () => { D.reset(); S.role = 'field'; S.user = D.AGENT; Nav.mapView = null; root() }),
    go('Sign out', () => Nav.signOut(), { light: true }))
}

/* ---------- daily tasks: folders with tiles ---------- */
/** One tile for every kind of task; the colour, the picture and the words are different. */
function taskTile(x) {
  const t = D.typeOf(x), k = t === 'done' || t === 'bad' ? t : x.home ? (x.fix ? 'fix' : 'enroll') : x.type
  const line = k === 'help' ? x.problem : k === 'fix' ? x.fix : k === 'call' ? 'Wants to irrigate today' : k === 'reg' ? 'Scheduled reading' : k === 'enroll' ? D.farmState(x) || 'Wants to join' : ''
  const s = k === 'call' || k === 'reg' ? `Last ${cmt(x.last.cm)}, ${x.last.days} days ago` : k === 'fix' ? (x.home ? 'Enrollment' : 'Monitoring') : k === 'enroll' ? ac(x.acres) : ''
  const art = k === 'enroll' ? fieldPic(x.poly) : pic(k === 'help' ? 'i_help' : k === 'call' ? (x.last.cm > 0 ? 'i_wet' : 'i_dry') : x.home ? 'i_fix' : `p_${x.last.img}`)
  return h('article.task', h('button.taskmain', { onclick: () => (x.home && !x.fix ? Nav.open('farmer', x) : Nav.open('monitor', x)) }, h('.taskpic', { class: k }, art), h('.t', h('small', x.code), h('b', line), h('small', x.who), s && h('small', s))),
    words(['phone', 'Call', () => Nav.phoneTo(x)], k === 'enroll' ? ['enroll', 'Enroll', () => Nav.startE(x), true] : ['way', 'Go there', () => Nav.start(x), true], ['sound', 'Listen', () => Nav.helpOpen(x)]))
}
export function daily() {
  S.map = false
  const ks = D.KINDS.filter((k) => D.count(k) > 0)
  return page('Daily tasks', { sub: `${D.today()}, ${D.modN('daily')} to do`, width: 'wide' }, !ks.length && p('Everything is done.'), ks.map((k) => {
    const on = S.open.has(k)
    return h('section.folder', { class: on ? 'on' : '' }, h('button.folderhead', { 'aria-expanded': String(on), onclick: () => { on ? S.open.delete(k) : S.open.add(k); Nav.draw() } }, badge(k, 50), h('b', D.T_[k][0]), h('span.n', D.count(k)), icon(on ? 'up' : 'down', 26)), on && h('.tasks', D.listOfKind(k).map(taskTile)))
  }))
}
const only = (k, title, s) => { S.map = false; const l = D.listOfKind(k); return page(title, { sub: l.length ? s(l.length) : 'All done.', width: 'wide' }, h('.tasks', l.map(taskTile))) }
export const helps = () => only('help', 'Help a farmer', (n) => `${n} ${n > 1 ? 'farmers need' : 'farmer needs'} help`)
export const fix = () => only('fix', 'Corrections', (n) => `${n} ${n > 1 ? 'things' : 'thing'} to correct`)
export function fixe(f) {
  let v = ''
  const error = h('div'), i = input('', 'Right phone number, 10 digits', (x) => (v = x), { max: 11, num: true })
  return page(f.code, { width: 'narrow' }, badge('fix', 84), h('h2', f.fix), p(`${f.who}, enrolled on ${D.dayLong(3)}.`), box('', h3('Now it says'), h('p.big', `${f.phone.slice(0, 5)} ${f.phone.slice(5, 9)}`)), h('label', 'Right phone number, 10 digits'), i, error, demo('For demo: fill in', () => { i.value = v = f.phone }),
    go('Save', () => { const n = v.replace(/\D/g, ''); if (n.length !== 10) error.replaceChildren(err(`This number has ${n.length} digits. It must have 10.`)); else { f.phone = n; f.state = 'done'; Nav.back() } }))
}

/* ---------- guidelines and training ---------- */
function lesson(x, i, n, art, body, next, f) {
  const el = h('section.page.lesson', h('.inner', head(x.t), h('.dots', { role: 'img', 'aria-label': `${i + 1} of ${n}` }, Array.from({ length: n }, (_, k) => h('span', { class: k === i ? 'on' : '' }))), h('.two', h('.lessonart', art), h('.lessontext', body, go(next, f)))))
  Nav.scroll = el
  return el
}
const steps = (l) => h('.steps', l.map((x) => h('div', bi(x.pic, 66), h('.t', h('b', x.t), h('p', x.s)))))
export function guide() {
  const x = RULES[S.rule], end = S.rule === RULES.length - 1
  Nav.up = () => { if (!S.rule) return false; S.rule--; Nav.draw(true); return true }
  return lesson(x, S.rule, RULES.length, pic('g_' + x.k), [p(x.w), steps(x.s)], end ? 'I understand' : 'Next', () => { if (end) { S.rule = 0; Nav.open('home', null, 'root') } else { S.rule++; Nav.draw(true) } })
}
export function train() {
  const x = LESSONS[S.les], end = S.les === LESSONS.length - 1
  Nav.up = () => { if (!S.les) return false; S.les--; S.quiz = null; Nav.draw(true); return true }
  let art, body
  if (x.move) {
    const a = h3(''), b = h('p'), say = (n) => ([a.textContent, b.textContent] = tryText(n))
    say(-4); art = pipe(-4, { marks: ground, move: say, at: 0.42 }); body = [p('Move the water with the mouse, your finger or the arrow keys.'), h('.box.pale', { 'aria-live': 'polite' }, a, b)]
  } else if (x.quiz) {
    art = pipe(-6, { marks: () => [[0, '0, ground', ''], [-6, cmt(-6), '#f0b557']], at: 0.44 })
    body = [p('The water is 6 cm below the ground. Can the farmer irrigate now?'), h('.pair', ['Yes', 'No'].map((a) => opt(a, S.quiz === a, () => { S.quiz = a; Nav.draw() }, { mid: true }))), S.quiz && box(S.quiz === 'No' ? 'mint' : 'gold', h3(S.quiz === 'No' ? 'Right' : 'Not yet'), p('The farmer waits until the water is 10 cm below the ground.'))]
  } else { art = pic('g_' + x.k); body = [p(x.w), steps(x.s)] }
  return lesson(x, S.les, LESSONS.length, art, body, end ? 'Finish the training' : 'Next', () => { if (end) { S.les = 0; S.quiz = null; Nav.open('home', null, 'root') } else { S.les++; Nav.draw(true) } })
}

/* ---------- monitoring: all tasks on one map, one best route on real roads ---------- */
export const card = (sign, name, text, call) => h('.card', sign, h('.t', h('h2', name), h('p', text)), call && ib('phone', `Call ${call.first}`, () => Nav.phoneTo(call)))
function fieldCard(x) {
  const r = x.state === 'done' ? x.shot : x.last
  return [card(badge(D.typeOf(x), 52), x.code, `${x.who}, ${ac(x.ac)}`, x), p(x.state === 'wrong' ? x.why : x.state ? D.verdict(x)[1] : `**${x.problem ?? x.fix ?? (x.call ? 'Wants to irrigate today.' : 'Scheduled reading.')}**${x.fix ? ' ' + x.how : ''}`),
    h('button.last', { onclick: () => Nav.open('photo', { p: x, r }) }, pic('p_' + r.img), h('.t', h('small', r.days > 0 ? `${r.days} days ago, ${D.lastText(x)}` : `Today, ${clock(r.clock)}`), h('b', cmt(r.cm)), h('small', level(r.cm)))),
    !x.state && p(`**Now:** ${x.next === 'dry' ? 'dry down reading, before irrigating' : 'after irrigating reading'}`)]
}
const farmCard = (f) => [card(badge(D.typeOf(f), 54), f.code, `${f.who}, ${ac(f.acres)}`, f), h('p.strong', `${D.sayOf(f)}.`.replace('..', '.')), p(f.fix ? (f.state ? 'Corrected today.' : 'Go to the farmer and write the right number.') : D.isOpen(f) ? 'Pre-enrolled yesterday. Ask the questions at the field.' : f.why || 'Sent to the team.'), !f.fix && link(`What ${f.first} said`, () => Nav.open('farmer', f))]
let drawRoute = false
export function monitor(x) {
  S.map = true; D.progress(); S.pick = x
  const n = D.todo().length, l = D.all(), others = l.filter((t) => t !== x && (!S.only || D.typeOf(t) === S.only)), every = l.flatMap((t) => t.poly), { Route } = D
  const line = S.way && !x && n > 0, behind = line && S.pos > 0 && D.cut(0, S.pos), full = line && D.cut(S.pos, Route.len)
  let born = drawRoute && moves() ? performance.now() : 0
  drawRoute = false
  const m = new Sat((g) => {
    if (line) {
      if (behind) road(g, m, behind, [[3, '#ffffff99']])
      const u = born ? Math.min(1, (performance.now() - born) / 1900) : 1
      if (u < 1) m.invalidate(); else born = 0
      road(g, m, u < 1 ? D.cut(S.pos, S.pos + (Route.len - S.pos) * u) : full, [[7.5, '#fff'], [4.5, '#2f7de1']])
    }
    others.forEach((t) => shape(g, m, t.poly, t.c, false, t.code, D.typeOf(t)))
    if (x) { shape(g, m, x.poly, x.c, true); if (m.z > 14.5 && !x.home) drop(g, m.px(x.at), m.py(x.at), 12) }
    const at = S.at ?? Route.start; ball(g, m.px(at), m.py(at), 14, '#2f7de14d', '', 0); ball(g, m.px(at), m.py(at), 8, '#2f7de1')
  })
  const old = Nav.mapView, pad = [90, 50, 50, 50]
  m.ready(() => { if (old) [m.x, m.y, m.z] = old; else m.see(every, pad); if (x) m.see(x.poly, [120, 120, 120, 120], 17.4, old ? 700 : 0) })
  Nav.leave = () => (Nav.mapView = m.w ? [m.x, m.y, m.z] : old)
  m.tapAt = ([a, b]) => { const q = m.un(a, b), t = l.find((y) => D.hit(y.poly, q)) ?? l.map((y) => [y, Math.hypot(m.px(y.c) - a, m.py(y.c) - b)]).filter((y) => y[1] < 22).sort((c, d) => c[1] - d[1])[0]?.[0]; if (t && t !== x) Nav.open('monitor', t, x ? 'swap' : '') }
  const o = { map: m, credit: 'Esri, OpenStreetMap', back: !!x || Nav.stack.length > 0, all: () => m.see(every, pad, 18, 700) }
  if (x) return mapPage(x.code, o, x.home ? farmCard(x) : fieldCard(x), D.isOpen(x) && go('Go there', () => Nav.start(x, true)))
  const kinds = [...D.KINDS, 'done', 'bad'].map((k) => [k, l.filter((t) => D.typeOf(t) === k).length]).filter((k) => k[1] > 0), u = Math.max(0, Route.len - S.pos)
  return mapPage('Monitoring', o, h('.row', h('h2', n ? `${n} ${n > 1 ? 'tasks' : 'task'} to do` : 'All tasks are done'), S.way && n > 0 && h('b', `${km(u)}, ${mins((Route.time * u) / Route.len + n * 240)}`)),
    pickRow(kinds.map(([k, c]) => [k, badge(k, 40), h('b', c), h('small', D.T_[k][1])]), S.only, (k) => { S.only = S.only === k ? null : k; Nav.draw() }, 'wrap'),
    !n ? go('Back to the home page', () => Nav.open('home', null, 'root')) : S.way ? go(S.at ? 'Next task' : 'Start the route', () => Nav.start(D.todo()[0], true)) : go('Best route', () => { S.way = true; drawRoute = true; Nav.draw() }),
    h('.list', D.inOrder(l.filter((t) => !S.only || D.typeOf(t) === S.only)).sort((a, b) => D.isOpen(b) - D.isOpen(a)).map((t) => h('.item', h('button.itemmain', { onclick: () => Nav.open('monitor', t) }, badge(D.typeOf(t), 48), h('.t', h('b', t.code), h('small', D.sayOf(t)))), D.isOpen(t) && ib('way', `Go to ${t.code}`, () => Nav.start(t, true), true)))))
}
export function spot(f) {
  const m = new Sat((g) => shape(g, m, f.poly, f.poly[0], true)); m.ready(() => m.see(f.poly, [110, 90, 90, 90], 17.4))
  return mapPage(f.code, { map: m, credit: 'Esri' }, card(badge('enroll', 48), f.code, `${f.who}, ${ac(f.acres)}`, f), go('Route', () => Nav.homeWay(f), { light: true }), go('Enroll', () => Nav.open('farmer', f)))
}

/* ---------- the way ---------- */
const ARROW = { 'slight right': 35, right: 90, 'sharp right': 140, uturn: 180, 'sharp left': -140, left: -90, 'slight left': -35 }
export function way(w) {
  const there = w.u >= 1, nose = new Path2D('M14 0L-9 10L-5 0L-9 -10Z')
  const m = new Sat((g) => {
    const d = w.u * w.len, at = w.at(w.u), l = [at, ...w.line.filter((_, i) => w.cum[i] > d)]
    if (w.poly) shape(g, m, w.poly, w.to, true)
    if (l.length > 1) road(g, m, l, [[13, '#fff'], [9, '#2f7de1']])
    road(g, m, [w.line.at(-1), w.to], [[3.5, '#fff']], true); drop(g, m.px(w.to), m.py(w.to), 13)
    const x = m.px(at), y = m.py(at), b = w.at(Math.min(1, w.u + 12 / Math.max(w.len, 13))), dx = m.px(b) - x, dy = m.py(b) - y
    if (Math.hypot(dx, dy) > 0.5) w.dir = Math.atan2(dy, dx)
    ball(g, x, y, 19, '#2f7de147', '', 0); g.save(); g.translate(x, y); g.rotate(w.dir); g.fillStyle = '#2f7de1'; g.fill(nose); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(nose); g.restore()
  })
  const slot = h('span.arrow'), a1 = h('b'), a2 = h('span'), far = h('b')
  const tell = () => { const [how, a, b] = D.wayText(w, w.u); slot.replaceChildren(...(how ? [icon('arrow', 44, ARROW[how] ?? 0)] : [])); a1.textContent = a; a2.textContent = b; far.textContent = w.u >= 1 ? '' : `${km(w.m * (1 - w.u))}, ${mins(w.s * (1 - w.u))}` }
  const arrive = () => { S.clock += w.s / 60; w.done() }
  function drive() {
    ride.disabled = true
    const ms = moves() ? Math.min(4200, 1600 + w.m * 0.8) : 1, x0 = m.x, y0 = m.y, z0 = m.z, z = D.clamp(m.z + 1, 15.6, 17), t0 = performance.now()
    m.fly = null
    const step = () => {
      if (!m.here) return
      const t = performance.now() - t0, k = Math.min(1, t / 900), e = k * k * (3 - 2 * k), u = D.clamp((t - 700) / ms, 0, 1)
      w.u = u * u * (3 - 2 * u)
      const at = w.at(w.u)
      m.x = x0 + (D.wx(at[1]) - x0) * e; m.y = y0 + (D.wy(at[0]) - y0) * e; m.z = z0 + (z - z0) * e; m.invalidate(); tell()
      if (w.u < 1) requestAnimationFrame(step); else setTimeout(() => { if (m.here) arrive() }, 900)
    }
    requestAnimationFrame(step)
  }
  const ride = go('I am here', () => (there ? arrive() : drive()))
  Nav.hooks.ride = () => ride.click()
  tell(); m.ready(() => (there ? m.see(w.poly ?? D.square(w.to, 60), [150, 90, 90, 90], 17.6) : m.see([...w.line, w.to], [240, 90, 90, 90], 17.2)))
  return mapPage('The way', { map: m, credit: 'Esri, OpenStreetMap', over: h('.turn', { 'aria-live': 'polite' }, slot, h('.t', a1, a2)) },
    h('.row', h('h2', w.title), far), p(w.sub), ride, hint(there ? 'GPS says you are 4 m away.' : `Demo: this drives you there. In the real app it opens only near the ${w.near}.`), w.no && link('I cannot reach it', w.no))
}

/* ---------- the reading: photo, number, proof ---------- */
/** A photo with the label everybody sees: place, date, water. */
export function shot(img, blur, l, water, x) {
  const m = x && new Sat((g) => { shape(g, m, x.poly, x.c, true); drop(g, m.px(x.at), m.py(x.at), 9) }, false)
  m?.ready(() => m.see(x.poly, [12, 8, 8, 8], 17.6))
  return h('figure.shot', pic('p_' + img, blur ? 'blur' : ''), h('figcaption', m?.el, h('.t', h('b', l[0]), l.slice(1).map((t) => h('span', t)), h('b.water', water))))
}
const photo = (x, r) => shot(r.img, false, [`${x.code}, ${D.VILLAGE}, ${D.STATE}`, `${D.deg(x.at[0], 'N', 'S')}, ${D.deg(x.at[1], 'E', 'W')}`, `${D.day(r.days)}, ${clock(r.clock)}`], r.cm == null ? 'Water not read yet' : `Water ${cmt(r.cm)}, ${D.kindOf(r.cm).toLowerCase().replace(' reading', '')}`, x)
export const photoPage = ({ p: x, r }) => page(x.code, { width: 'narrow' }, photo(x, r), h('p.strong', `The water is ${level(r.cm)}.`), p(`${D.kindOf(r.cm)}, ${r.days > 0 ? `${r.days} days ago` : 'today'} at ${clock(r.clock)}.`))
export const help = (x) => page(x.code, { width: 'narrow' }, badge('help', 84), h('h2', x.problem), p(`${x.who} told us yesterday.`), h('h3', 'What did you do?'), [['fixed', 'I fixed it'], ['team', 'The team must help']].map(([k, t]) => opt(t, false, () => { x.solved = k; Nav.open('read', x, 'swap') })), hint('Then take the reading as always.'))
function shutter(x) {
  const had = S.firstShot, r = D.shoot(x)
  x.shot = null; if (had == null) S.firstShot = null
  camera('', false, photo(x, r), () => { D.shoot(x); Nav.now = { k: 'read', a: x, y: 0 }; Nav.draw(true) })
}
export function read(x) {
  const r = x.shot
  if (!r) {
    const f = (Nav.hooks.main = () => shutter(x))
    return page(x.code, { width: 'normal' }, h('.two', h('.lessontext', x.fix && box('gold', h3(x.fix), p(x.how)), box('', h3(x.next === 'dry' ? 'Dry down reading' : 'After irrigating reading'), p(x.call ? `${x.first} irrigates today. The photo must show that the field dried down.` : `Last time it was ${D.lastText(x)}: ${cmt(x.last.cm)}, ${x.last.days} days ago.`)),
      h('h2', 'Put the ruler in the pipe and take a photo.'), hint('The ruler must touch the bottom. The photo must show the number at the water.'), go('Open the camera', f), link('Something is wrong here', () => Nav.trouble(x))), h('.lessonart', pipe(x.next === 'dry' ? -10 : 5, { marks: () => [[0, 'Ground', '']] }))))
  }
  Nav.up = () => { x.shot = null; Nav.draw(true); return true }
  r.cm ??= x.guess
  const a = h('p.strong'), b = h('p'), say = () => { const t = level(r.cm); a.textContent = `${t[0].toUpperCase()}${t.slice(1)}`; b.textContent = `${r.cm < 0 ? 'Dry down' : r.cm > 0 ? 'After irrigating' : 'At soil level'}. ${D.verdict(x)[0]}.` }
  const save = (Nav.hooks.main = () => { x.state = 'done'; D.progress(); r.sent = S.net; S.clock += 4; Nav.open('proof', x, 'swap') })
  say()
  return page(x.code, { width: 'normal' }, h('.two', h('.lessonart', pipe(r.cm, { marks: ground, at: 0.42, move: (n) => { r.cm = n; say() } })), h('.lessontext', h('h2', 'Where is the water?'), hint('Move the water. 0 is the ground. Minus is below the ground.'), h('.box', { 'aria-live': 'polite' }, a, b), h('.small-shot', photo(x, { ...r, cm: null })), go('Save', save), link('Take the photo again', () => { x.shot = null; shutter(x) }))))
}
export function proof(x) {
  const [a, b, c] = D.verdict(x), l = D.rest(x)
  const next = (Nav.hooks.main = () => { if (!l.length) Nav.leaveTask(); else if (l[0].home && l[0].fix && !S.tour) Nav.open('fixe', l[0], 'swap'); else Nav.goAny(l[0], 'swap') })
  return page(x.code, { width: 'normal' }, h('.two', photo(x, x.shot), h('.lessontext', box(c, h3(a), p(b)), hint(x.shot.sent ? 'Sent to the team.' : 'No internet. The photo waits in the phone and is sent later.'), go(l.length ? `Next task, ${l.length} left` : 'Done', next), link('Back to the list', () => Nav.leaveTask()))))
}
