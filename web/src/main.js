/* Opening pages, going back, the menu on the left. Every page has a name, see PAGES. */
import './style.css'
import * as D from './data.js'
import { S } from './data.js'
import { logoView, splash } from './draw.js'
import { Nav } from './nav.js'
import { camera, closeSheet, helpClose, helpOpen, over, sheet } from './overlay.js'
import * as C from './pages-client.js'
import * as E from './pages-enroll.js'
import * as W from './pages-field.js'
import { h, icon, moves, opt, p, pic } from './ui.js'

const PAGES = {
  login: W.login, home: () => (D.isClient() ? C.home() : W.home()), me: () => (D.isClient() ? C.me() : W.me()),
  daily: W.daily, helps: W.helps, fix: W.fix, fixe: W.fixe, train: W.train, guide: W.guide, photo: W.photoPage, monitor: W.monitor, spot: W.spot, way: W.way, help: W.help, read: W.read, proof: W.proof,
  enroll: E.enroll, farmer: E.farmer, parts: E.parts, ask: E.ask, sent: E.sent, plan: C.plan, agent: C.agent, live: C.live, rec: C.rec, paddy: C.paddy, plot: C.plot, report: C.report,
}
/** The menu: page, words, picture. */
const MENU = {
  field: [['home', 'Home', 'a_agent'], ['daily', 'Daily tasks', 'a_daily'], ['monitor', 'Monitoring', 'a_monitor'], ['enroll', 'Enrollment', 'a_enroll'], ['helps', 'Help a farmer', 'a_help'], ['fix', 'Corrections', 'a_fix'], ['plan', 'Daily plan', 'a_plan'], ['guide', 'Project guidelines', 'a_guide'], ['train', 'AWD training', 'a_train']],
  client: [['home', 'Home', 'f_10'], ['plan', 'Daily plan', 'a_plan'], ['live', 'Live data', 'a_live'], ['paddy', 'Paddy polygons', 'a_paddy'], ['report', 'Report', 'a_report']],
}
const root = document.getElementById('root'), side = h('nav.side', { 'aria-label': 'Menu' }), main = h('main')
root.append(side, main)

function menu() {
  const l = MENU[S.role], here = [Nav.now, ...[...Nav.stack].reverse()].find((n) => n.k === 'me' || l?.some((m) => m[0] === n.k))?.k ?? 'home'
  root.classList.toggle('signed', !!l)
  if (!l) return side.replaceChildren()
  const item = (k, t, img, n) => h('button', { onclick: () => { if (k === 'paddy') S.pf = null; Nav.open(k, null, 'root') }, class: k === here ? 'on' : '', 'aria-current': k === here ? 'page' : null }, pic(img), h('span', t), n > 0 && h('b.n', n))
  side.replaceChildren(logoView(150), h('.items', l.map(([k, t, img]) => item(k, t, img, S.role === 'field' && k !== 'home' ? D.modN(k) : 0))), h('.foot', item('me', S.role === 'field' ? S.agent : 'Demo client', S.role === 'field' ? 'a_agent' : 'f_10'), h('button', { onclick: () => Nav.signOut() }, icon('back', 24), h('span', 'Sign out'))))
}

/** Puts the page on the screen. A new page comes in softly; the same page is only replaced and keeps its place. */
function show(y, fresh) {
  const can = 'button,input,canvas[tabindex],svg[tabindex]', at = fresh ? -1 : [...root.querySelectorAll(can)].indexOf(document.activeElement)
  menu()
  const el = PAGES[Nav.now.k](Nav.now.a)
  if (fresh && moves()) el.classList.add('soft')
  main.replaceChildren(el)
  if (Nav.scroll) Nav.scroll.scrollTop = y
  if (at >= 0) root.querySelectorAll(can)[at]?.focus({ preventScroll: true }); else if (fresh) el.querySelector('h1[tabindex]')?.focus({ preventScroll: true })
  guard()
}
/* The Back button of the browser does the same as Back on the page. */
let armed = false
const first = () => !Nav.stack.length && (Nav.now.k === 'login' || Nav.now.k === 'home')
function guard() { if (!armed && !first()) { history.pushState({ padia: 1 }, ''); armed = true } }
addEventListener('popstate', () => { armed = false; if (!first()) Nav.back() })

Object.assign(Nav, {
  press(k) { Nav.hooks[k]?.() },
  /** how: '' = Back comes back here, 'swap' = instead of this page, 'root' = nothing to go back to. */
  open(k, a = null, how = '') { closeSheet(); Nav.now.y = Nav.scroll?.scrollTop ?? 0; if (how === '') Nav.stack.push(Nav.now); if (how === 'root') Nav.stack.length = 0; Nav.now = { k, a, y: 0 }; Nav.draw(true) },
  back() {
    if (over.sheet) return closeSheet(), guard()
    if (over.cam) return over.cam.close(), guard()
    if (over.talk) return helpClose(), guard()
    if (Nav.up?.()) return
    const n = Nav.stack.pop() ?? (first() ? null : { k: 'home', a: null, y: 0 })
    if (n) { Nav.now = n; Nav.draw(true, n.y) }
  },
  draw(fresh = false, y = -1) { if (fresh) helpClose(); const at = y >= 0 ? y : fresh ? 0 : Nav.scroll?.scrollTop ?? 0; Nav.leave?.(); Nav.leave = Nav.up = Nav.scroll = null; Nav.hooks = {}; show(at, fresh) },
  helpOpen, helpClose,
  signOut() { D.reset(); Nav.mapView = Nav.paddyView = null; Nav.open('login', null, 'root') },
  phoneTo: (x) => sheet(`Call ${x.first}`, p(`In the app this calls ${D.phone(x.phone)}. This number is only an example.`)),
  start(x, tour = false) { S.tour = tour; Nav.goAny(x) },
  goAny: (x, how = '') => (x.home ? fieldWay(x, how) : goTo(x, how)),
  startE(f) { if (!D.isOpen(f)) return Nav.open('farmer', f); f.state = 'started'; f.why = ''; Nav.open('parts', f) },
  homeWay(f) { S.goal = f.fix ? 'fix' : 'enroll'; const { line, turns, m, s, at } = f.house; Nav.open('way', new D.Way({ line, turns, m, s, to: at, poly: null, title: f.who, sub: `Home in ${D.VILLAGE}`, near: 'home', no: null, done: () => Nav.back() })) },
  trouble: (x) => sheet(`What is wrong at ${x.code}?`, h('.opts', ['The way is blocked', 'The pipe is broken', 'The pipe is gone', 'The farmer says no'].map((w) => opt(w, false, () => { closeSheet(); x.state = 'wrong'; x.why = w + '.'; D.progress(); Nav.leaveTask() }, { line: true })))),
  /** Back to the list this task came from. */
  leaveTask() { let n = Nav.stack.pop() ?? { k: 'monitor', a: null, y: 0 }; if (n.k === 'monitor' && n.a && Nav.stack.length > 1) n = Nav.stack.pop(); if (n.k === 'monitor' && n.a) n = { k: 'monitor', a: null, y: 0 }; Nav.now = n; Nav.draw(true, n.y) },
})
function route(to) { const line = D.Net.shortest(S.at ?? D.Route.start, to), m = D.cumOf(line).at(-1); return { line, turns: D.Net.turns(line), m, s: (m / D.Route.len) * D.Route.time } }
function goTo(x, how) { S.way = true; S.goal = x.type; Nav.open('way', new D.Way({ ...route(x.road), to: x.at, poly: x.poly, title: x.code, sub: `${x.who}. ${x.problem ?? x.fix ?? D.T_[x.type][0] + '.'}`, near: 'pipe', no: () => Nav.trouble(x), done: () => { S.at = x.road; Nav.open(x.problem && !x.solved ? 'help' : 'read', x, 'swap') } }), how) }
function fieldWay(f, how) { S.way = true; S.goal = f.fix ? 'fix' : 'enroll'; Nav.open('way', new D.Way({ ...route(f.road), to: f.c, poly: f.poly, title: f.code, sub: `${f.who}. ${D.sayOf(f)}.`.replace('..', '.'), near: 'field', no: null, done: () => { S.at = f.road; if (f.fix) Nav.open('fixe', f, 'swap'); else { f.state = 'started'; Nav.open('parts', f, 'swap') } } }), how) }

addEventListener('keydown', (e) => { if (e.key === 'Escape' && over.talk && !over.sheet && !over.cam) helpClose() })

async function begin() {
  const [r] = await Promise.all([fetch('/places.bin'), document.fonts.load('16px Padia'), document.fonts.load('500 16px Padia')])
  if (!r.ok) throw new Error('places.bin')
  D.readPlaces(await r.arrayBuffer()); D.reset()
  if (import.meta.env.DEV) Object.assign(window, { Nav, S, D, camera }) // to try things in the console while you develop
  Nav.draw()
  if (moves()) document.body.append(splash(() => Nav.logo, () => {}))
  setTimeout(D.Net.make, 500)
}
begin().catch((e) => { console.error(e); main.replaceChildren(h('p.fail', 'Padia Horizon could not be loaded. Check your internet and load the page again.')) })
