/* The example day: real places and roads, example farmers and numbers. The same as Data.kt and Geo.kt of the Android app. No page code in this file. */

/* ---------- places on the earth: a place is [latitude, longitude] ---------- */
export const RAD = Math.PI / 180
export const wx = (lo) => (lo + 180) / 360
export const wy = (la) => (1 - Math.asinh(Math.tan(la * RAD)) / Math.PI) / 2
export const dist = (a, b) => Math.hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * 111320 * Math.cos(a[0] * RAD))
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function acres(p) {
  const k = 111320 * Math.cos(p[0][0] * RAD)
  let s = 0
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += (a[1] - p[0][1]) * k * ((b[0] - p[0][0]) * 110540) - (b[1] - p[0][1]) * k * ((a[0] - p[0][0]) * 110540) })
  return Math.abs(s) / 2 / 4046.86
}
export function hit(p, q) {
  let r = false
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[0] > q[0] !== b[0] > q[0] && q[1] < ((b[1] - a[1]) * (q[0] - a[0])) / (b[0] - a[0]) + a[1]) r = !r })
  return r
}
export function square(c, m) {
  const k = 111320 * Math.cos(c[0] * RAD), t = 0.18
  return [[-0.6, -0.42], [0.6, -0.42], [0.6, 0.42], [-0.6, 0.42]].map(([x, y]) => [c[0] + ((x * Math.sin(t) + y * Math.cos(t)) * m) / 110540, c[1] + ((x * Math.cos(t) - y * Math.sin(t)) * m) / k])
}
export function cumOf(l) { const c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + dist(l[i - 1], l[i])); return c }
export function spotOn(l, c, at) {
  const d = clamp(at, 0, c.at(-1))
  let lo = 0, hi = c.length - 1
  while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] >= d) hi = m; else lo = m + 1 }
  if (lo < 1) return l[0]
  const u = (d - c[lo - 1]) / Math.max(1e-6, c[lo] - c[lo - 1])
  return [l[lo - 1][0] + (l[lo][0] - l[lo - 1][0]) * u, l[lo - 1][1] + (l[lo][1] - l[lo - 1][1]) * u]
}

/** Everything from places.bin. */
export const Route = {}
export function readPlaces(buffer) {
  const v = new DataView(buffer)
  let i = 0
  const int = () => { i += 4; return v.getInt32(i - 4) }
  const num = () => { i += 8; return v.getFloat64(i - 8) }
  const word = () => { const n = v.getUint16(i); i += 2 + n; return new TextDecoder().decode(new Uint8Array(buffer, i - n, n)) }
  const p = () => [int() / 1e6, int() / 1e6]
  const l = (f) => { const n = int(), o = []; for (let k = 0; k < n; k++) o.push(f()); return o }
  const pts = () => l(p)
  const place = (call) => ({ poly: pts(), ac: num(), c: p(), road: p(), call: call ? int() === 1 : false })
  const R = Route
  R.start = p(); R.first = pts(); R.legs = l(() => ({ m: num(), s: num() })); R.plots = l(() => place(true))
  R.homes = l(() => ({ at: p(), m: num(), s: num(), line: pts(), turns: l(() => ({ at: num(), how: word() })) }))
  R.fields = l(() => place(false)); R.net = l(pts); R.order = l(int)
  const at = l(num)
  R.line = pts()
  const m = num()
  R.walkers = l(() => ({ v: word(), line: pts(), stops: l(int) }))
  R.more = l(() => { const poly = pts(), ac = num(), c = p(); return { poly, ac, c, road: c, call: false } })
  R.cum = cumOf(R.line); R.len = R.cum.at(-1)
  R.time = (R.legs.reduce((s, x) => s + x.s, 0) * R.len) / cumOf(R.first).at(-1)
  R.pos = at.map((x) => (x / m) * R.len)
}
export const cut = (a, b) => [spotOn(Route.line, Route.cum, a), ...Route.line.filter((_, i) => Route.cum[i] > a && Route.cum[i] < b), spotOn(Route.line, Route.cum, b)]

/** The roads as a net, for the shortest way. */
export const Net = (() => {
  const ids = new Map(), at = [], to = []
  let made = false
  const key = (a) => Math.round(a[0] * 1e5) + ',' + Math.round(a[1] * 1e5)
  const id = (a) => { const k = key(a); if (!ids.has(k)) { ids.set(k, at.length); at.push(a); to.push(new Map()) } return ids.get(k) }
  const join = (a, b) => { const i = id(a), j = id(b); if (i !== j) { const d = dist(a, b); to[i].set(j, d); to[j].set(i, d) } }
  function make() {
    if (made) return
    made = true
    for (const w of [Route.first, ...Route.net]) for (let i = 1; i < w.length; i++) join(w[i - 1], w[i])
    // a stop in the middle of a road is joined to both ends of that piece of road
    for (const q of [Route.start, ...Route.plots.map((x) => x.road), ...Route.fields.map((x) => x.road)]) {
      let b = 9, s0 = null, e0 = null
      const k = Math.cos(q[0] * RAD)
      for (const w of Route.net) for (let i = 1; i < w.length; i++) {
        const s = w[i - 1], e = w[i], dx = (e[1] - s[1]) * k, dy = e[0] - s[0], n = dx * dx + dy * dy
        const u = clamp(((q[1] - s[1]) * k * dx + (q[0] - s[0]) * dy) / (n || 1), 0, 1), d = dist(q, [s[0] + dy * u, s[1] + (e[1] - s[1]) * u])
        if (d < b) { b = d; s0 = s; e0 = e }
      }
      if (s0) { join(q, s0); join(q, e0) }
    }
  }
  const near = (a) => { let b = 0, m = 1e9; at.forEach((x, i) => { const d = dist(x, a); if (d < m) { m = d; b = i } }); return b }
  function shortest(a, b) {
    make()
    const s = near(a), e = near(b), d = at.map(() => 1e9), from = at.map(() => -1), done = new Set(), q = [[0, s]]
    d[s] = 0
    const push = (x) => { let k = q.push(x) - 1; while (k > 0) { const p = (k - 1) >> 1; if (q[p][0] <= x[0]) break; q[k] = q[p]; k = p } q[k] = x }
    const pop = () => { const top = q[0], x = q.pop(); if (q.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[c][0] >= x[0]) break; q[k] = q[c]; k = c } q[k] = x } return top }
    while (q.length) {
      const [m, k] = pop()
      if (done.has(k)) continue
      if (k === e) break
      done.add(k)
      for (const [n, w] of to[k]) if (m + w < d[n]) { d[n] = m + w; from[n] = k; push([d[n], n]) }
    }
    const l = []
    for (let k = e; k >= 0; k = from[k]) l.push(at[k])
    return l.reverse()
  }
  function turns(l) {
    const c = cumOf(l), o = []
    const b = (i) => Math.atan2((l[i + 1][1] - l[i][1]) * Math.cos(l[i][0] * RAD), l[i + 1][0] - l[i][0]) / RAD
    for (let i = 1; i < l.length - 1; i++) {
      if (to[ids.get(key(l[i]))].size < 3) continue
      const t = ((b(i) - b(i - 1) + 540) % 360) - 180, a = Math.abs(t)
      if (a > 30) o.push({ at: c[i], how: a > 165 ? 'uturn' : (a > 115 ? 'sharp ' : a < 50 ? 'slight ' : '') + (t > 0 ? 'right' : 'left') })
    }
    return o
  }
  return { make, shortest, turns }
})()

/* ---------- words and numbers ---------- */
export const AGENT = 'Field agent 007', PROJECT = 'AWD Janheri', VILLAGE = 'Janheri', STATE = 'Punjab'
export const PLACE = { state: STATE, district: 'Patiala', block: 'Sanaur', village: VILLAGE }
const two = (n) => String(n).padStart(2, '0'), five = (n) => String(n).padStart(5, '0')
export const num = (d) => String(Math.round(d * 100) / 100)
export const fix1 = (d) => d.toFixed(1)
export const nf = (n) => n.toLocaleString('en-GB')
export const ac = (n) => `${num(n)} ${n === 1 ? 'acre' : 'acres'}`
export const km = (m) => (m < 950 ? `${Math.round(m / 10) * 10} m` : m < 9500 ? `${fix1(m / 1000)} km` : `${Math.round(m / 1000)} km`)
export const mins = (s) => (s < 3570 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.trunc(s / 3600)} h ${two((Math.round((s % 3600) / 600) * 10) % 60)} min`)
export const clock = (m) => `${two(Math.trunc(m / 60) % 24)}:${two(Math.trunc(m % 60))}`
export const cmt = (d) => (d > 0 ? `+${num(d)} cm` : d < 0 ? `\u2212${num(-d)} cm` : '0 cm')
export const kindOf = (n) => (n < 0 ? 'Dry down reading' : n > 0 ? 'After irrigating reading' : 'At soil level')
export const level = (n) => (n < 0 ? `${-n} cm below the ground` : n > 0 ? `${n} cm above the ground` : 'exactly at the ground')
export const deg = (v, p, n) => `${Math.abs(v).toFixed(5)}\u00b0 ${v < 0 ? n : p}`
const MONTHS_ = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const cal = (back) => new Date(2026, 7, 10 - back)
export const day = (back = 0) => { const c = cal(back); return `${c.getDate()} ${MONTHS_[c.getMonth()].slice(0, 3)} ${c.getFullYear()}` }
export const dayShort = (back) => { const c = cal(Math.floor(back + 0.5)); return `${c.getDate()} ${MONTHS_[c.getMonth()].slice(0, 3)}` }
export const dayLong = (back) => { const c = cal(back); return `${c.getDate()} ${MONTHS_[c.getMonth()]}` }
export const today = () => 'Monday 10 August'
export const hello = () => { const h = S.clock / 60; return h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : 'Good evening.' }
export const phone = (p) => `${p.slice(0, 5)} ${p.slice(5)}`

/* ---------- farmers and fields ---------- */
export const shotOf = (img, clock, days, cm, sent = true) => ({ img, clock, days, cm, sent })
/** One task: a field with a pipe, or a farmer who wants to join (home). */
class Task {
  constructor(n, home, code, who, phone, place, ac) {
    Object.assign(this, { n, home, code, who, phone, poly: place.poly, c: place.c, road: place.road, ac })
    Object.assign(this, { first: who.split(' ')[0], type: home ? 'enroll' : 'reg', state: '', why: '', problem: null, fix: null, how: '', call: false, next: 'dry', guess: 0, last: null, shot: null, solved: null, house: null, pre: {}, a: {}, pos: {}, seen: {} })
  }
  get acres() { return this.pre.acres }
}
const names = (a, b) => { const s = b.split(' '); return a.split(' ').map((x, i) => `${x} ${s[i % s.length]}`) }
const FN = names('Ramandeep Simran Jasbir Kulwant Bikram Navjot Gurmeet Parveen Inderjit Rupinder', 'Singh Kaur Singh Kaur Gill Kaur Sandhu Kaur Singh Brar')
export const PN = names('Gurpreet Harpreet Baljit Manjit Sukhdev Kuldeep Amrik Jaswant Paramjit Ranjit Balwinder Surinder Karamjit Davinder Satnam Jagtar Lakhwinder Rajinder Avtar Mohinder Hardeep Nirmal Gurdev Tarsem Charanjit Harbans Sarabjit Malkit Joginder Darshan', 'Singh Kaur Singh Singh Sidhu Kaur Dhillon')
const HELP = { 21: 'The pipe is broken.', 25: 'The water does not go down.', 28: 'Does not know when to irrigate.' }
function inside(poly, to, c) {
  let u = 0.3
  const m = Math.min(1, 40 / Math.max(1, dist(c, to)))
  for (;;) { const q = [c[0] + (to[0] - c[0]) * m * u, c[1] + (to[1] - c[1]) * m * u]; u *= 0.8; if (hit(poly, q) || u <= 0.01) return q }
}
function mkPlots() {
  const l = Route.plots.map((p, i) => {
    const n = i + 1, wet = !p.call && i % 13 < 8, dry = [-10, -11, -10, -12, -13][i % 5]
    const t = new Task(n, false, 'PB-' + (((n * 7) % 31) + 100), PN[i], '55000' + five((20011 * n) % 100000), p, p.ac)
    return Object.assign(t, {
      call: p.call, type: p.call ? 'call' : HELP[n] ? 'help' : 'reg', problem: HELP[n] ?? null, at: inside(p.poly, p.road, p.c), next: p.call || !wet ? 'dry' : 'wet',
      guess: p.call ? (i === 3 ? -6 : dry) : wet ? 3 + (i % 3) : -4 - (i % 3),
      last: shotOf((wet ? 'dry' : 'wet') + ((i % 2) + 1), 425 + i * 17, p.call ? 4 + (i % 3) : 4, wet ? dry : 4 + (i % 2)),
    })
  })
  const reg = l.filter((x) => x.type === 'reg')
  Object.assign(reg[2], { type: 'fix', fix: 'The number does not fit the photo.', how: 'Read the pipe again and take a new photo.' })
  Object.assign(reg[6], { type: 'fix', fix: 'The photo is not clear.', how: 'Take a new photo. The number at the water must be easy to read.' })
  return l
}

/** Everything that can change while the page is open. Nothing is saved. */
export const S = {}
export function reset() {
  Object.assign(S, {
    role: '', user: '', drop: false, way: false, pos: 0, clock: 400, firstShot: null, net: true, agent: AGENT, goal: '', tour: false, map: false, at: null, pick: null, only: null,
    rule: 0, les: 0, quiz: null, open: new Set(), ct: 680, recs: null, lt: 'raw', la: null, ln: 24, pf: null, fk: null, fp: 'season', dot: null, rk: 'enroll', rp: 'quarter', bar: null,
  })
  const l = FN.map((name, i) => {
    const f = Route.fields[i], a = Math.round(f.ac * 2) / 2
    const t = new Task(31 + i, true, 'PB-' + (201 + ((i * 7) % 10) * 3), name, i === 9 ? '5500012008' : '55000' + five((10007 * (i + 3)) % 100000), f, a)
    return Object.assign(t, { house: Route.homes[i], at: f.c, pre: { acres: a, water: i % 4 > 0 ? 'pump' : 'canal', years: 'all', before: 'farm', other: 'free', did_awd: 'no', plant: i % 3 > 0 ? 'hand' : 'mach' } })
  })
  S.fixer = l.pop(); S.fixer.fix = 'The phone number has only 9 digits.'
  S.farmers = l; S.pipes = mkPlots()
}
export const T_ = { call: ['Monitoring on demand', 'On demand'], reg: ['Scheduled reading', 'Scheduled'], help: ['Help a farmer', 'Help'], fix: ['Corrections', 'Correct'], enroll: ['Enrollment', 'Enroll'], done: ['Done', 'Done'], bad: ['Not possible', 'Not possible'] }
export const KINDS = ['help', 'fix', 'call', 'reg', 'enroll']
export const typeOf = (p) => (p.home ? (p.state === 'done' ? 'done' : p.state === 'no' ? 'bad' : p.fix ? 'fix' : 'enroll') : p.state === 'done' ? 'done' : p.state === 'wrong' ? 'bad' : p.type)
export const isOpen = (x) => (x.home ? x.state !== 'done' && x.state !== 'no' : x.state === '')
export const open3 = (k) => S.pipes.filter((p) => p.state === '' && p.type === k)
export const isMon = (p) => p.call || p.type === 'reg'
export const left = () => S.pipes.filter((p) => p.state === '')
export const mon = () => left().filter(isMon)
export const toDo = () => S.farmers.filter(isOpen).length
const fixer1 = () => (S.fixer.state !== '' ? 0 : 1)
export const fixN = () => open3('fix').length + fixer1()
export const count = (k) => (k === 'enroll' ? toDo() : k === 'fix' ? fixN() : open3(k).length)
export const listOfKind = (k) => (k === 'enroll' ? S.farmers.filter(isOpen) : k === 'fix' ? [...open3('fix'), ...(fixer1() ? [S.fixer] : [])] : open3(k))
export const all = () => [...S.pipes, ...S.farmers, S.fixer]
export const inOrder = (l) => [...l].sort((a, b) => Route.order.indexOf(a.n) - Route.order.indexOf(b.n))
export const todo = () => inOrder(all().filter((x) => isOpen(x) && x.state !== 'again'))
export const rest = (p) => (S.tour ? todo() : isMon(p) ? inOrder(mon()) : p.fix ? listOfKind('fix') : open3(p.type))
export function progress() { const p = todo()[0]; S.pos = p ? Route.pos[Route.order.indexOf(p.n)] : Route.len }
export const modN = (k) => ({ daily: () => left().length + toDo() + fixer1(), monitor: () => mon().length, enroll: () => count('enroll'), helps: () => count('help'), fix: () => count('fix') })[k]?.() ?? 0
export const farmState = (f) => ({ done: 'Enrolled', no: 'Not joining', again: 'Come again', started: 'Started' })[f.state] ?? ''
export const lastText = (p) => (p.last.cm < 0 ? 'before irrigating' : 'after irrigating')
export const lastOf = (p) => (p.state === 'done' ? `Today ${cmt(p.shot.cm)}` : p.state !== '' ? p.why : `${cmt(p.last.cm)}, ${p.last.days} days ago`)
export const sayOf = (x) => (x.home ? farmState(x) || x.fix || 'Wants to join' : x.state !== '' ? lastOf(x) : x.problem ?? x.fix ?? (x.call ? 'Wants to irrigate today' : 'Scheduled reading'))
/** What the number means: title, sentence, colour. */
export function verdict(p) {
  const n = p.shot.cm
  if (n <= -15) return ['The pipe is empty', `${p.first} must irrigate today.`, 'gold']
  if (n <= -10) return ['Dry enough', `${p.first} can irrigate now.`, 'mint']
  if (n < 0) return p.call ? ['Not dry enough yet', `Tell ${p.first} to wait until \u221210 cm and to call again.`, 'gold'] : ['Not dry enough yet', 'The field is still drying. Next visit in 3 to 4 days.', 'mint']
  if (n === 0) return ['Water at the ground', 'The field is still drying.', 'mint']
  return n <= 5 ? ['The field is filled', 'Not more than 5 cm. Good.', 'mint'] : ['Too much water', '5 cm above the ground is enough.', 'gold']
}
export function shoot(p) { S.firstShot ??= S.clock; return (p.shot = shotOf((p.next === 'dry' ? 'dry' : 'wet') + ((p.n % 2) + 1), S.clock, 0, null, false)) }
export const shots = () => S.pipes.filter((p) => p.shot && p.state === 'done')
export function finishAll() {
  S.pipes.forEach((p) => { if (p.state === '') { S.clock += Math.min(20, Route.legs[p.n - 1].s / 60) + 4; Object.assign(shoot(p), { cm: p.guess, sent: S.net }); p.state = 'done' } })
  S.fixer.state = 'done'; S.at = S.pipes[29].road; progress(); S.way = true
}

/** The way to one place, as the page "way" shows it. */
export class Way {
  constructor(o) { Object.assign(this, o); this.u = o.m < 25 ? 1 : 0; this.cum = cumOf(o.line); this.len = this.cum.at(-1); this.dir = -Math.PI / 2 }
  at(u) { return spotOn(this.line, this.cum, u * this.len) }
}
/** The next turn: arrow, how far, words. */
export function wayText(w, u) {
  if (u >= 1) return ['', 'You have arrived', `The ${w.near} is at the red pin.`]
  const d = u * w.m, t = w.turns.find((x) => x.at > d + 4)
  if (t) return [t.how, km(Math.max(10, t.at - d)), t.how === 'straight' ? 'Go straight on' : t.how === 'uturn' ? 'Turn around' : `Turn ${t.how}`]
  return ['straight', km(Math.max(10, w.m - d)), 'Straight to the ' + (w.near === 'home' ? 'home' : 'field')]
}

/* ---------- the whole project: 10 field agents ---------- */
const lazy = (f) => { let v; return () => (v ??= f()) }
function agent(i, own, v, line, cum, pts) {
  const m = cum.at(-1), start = 420 + (i % 4) * 10, size = pts.length
  return { i, own, v, line, cum, pts, id: `Field agent ${String(i + 1).padStart(3, '0')}`, m, start, size, end: Math.round((start + (m / 1000) * 2.2 + size * 12) / 10) * 10, cnt: (k) => pts.filter((p) => p.k === k).length }
}
function mixOf(n, i) {
  const h = [1, 2, 0, 1, 2, 0, 3, 1, 0][i], f = [1, 0, 2, 1, 1, 0, 0, 2, 1][i], e = [6, 7, 5, 6, 7, 5, 4, 6, 6][i], r = Math.round((n - h - f - e) * 0.4), c = n - h - f - e - r
  const o = Array(h).fill('help'), q = [...Array(c).fill('call'), ...Array(r).fill('reg'), ...Array(e).fill('enroll'), ...Array(f).fill('fix')]
  for (let k = 0; q.length; k++) o.push(q.splice((k * 7 + i * 3) % q.length, 1)[0])
  return o
}
export const agents = lazy(() => Array.from({ length: 10 }, (_, i) => {
  if (i === 6) return agent(i, true, VILLAGE, Route.line, Route.cum, Route.order.map((n, j) => { const x = all().find((t) => t.n === n); return { at: x.c, k: x.home ? (x.fix ? 'fix' : 'enroll') : x.type, d: Route.pos[j] } }))
  const w = i > 6 ? i - 1 : i, a = Route.walkers[w], ks = mixOf(a.stops.length, w), c = cumOf(a.line)
  return agent(i, false, a.v, a.line, c, a.stops.map((s, j) => ({ at: a.line[s], k: ks[j], d: c[s] })))
}))
export const isClient = () => S.role === 'client'
export const nowT = () => (isClient() ? S.ct : S.clock)
export const live7 = (a) => a.own && !isClient()
export const prog = (a) => clamp(((nowT() - a.start) / (a.end - a.start)) * a.size, 0, a.size)
export const doneOf = (a) => (live7(a) ? all().filter((x) => !isOpen(x)).length : Math.floor(prog(a) + 1e-6))
export function placeOf(a) {
  if (live7(a)) return S.at ?? Route.start
  const p = prog(a), j = Math.floor(p), d0 = j > 0 ? a.pts[j - 1].d : 0, d1 = a.pts[Math.min(j, a.size - 1)].d
  return spotOn(a.line, a.cum, j >= a.size ? a.m : d0 + (d1 - d0) * Math.min(1, (p - j) * 2.2))
}
export function doing(a) {
  const d = doneOf(a)
  if (d >= a.size) return 'Finished for today'
  if (nowT() < a.start && !live7(a)) return `Starts at ${clock(a.start)}`
  const k = live7(a) ? (todo()[0] ? typeOf(todo()[0]) : 'enroll') : a.pts[d].k
  return { help: 'Helps a farmer now', call: 'Measures before irrigating now', reg: 'Takes a scheduled reading now', enroll: 'Enrolls a farmer now' }[k] ?? 'Corrects a reading now'
}
export const total = (k) => agents().reduce((s, a) => s + (k ? a.cnt(k) : a.size), 0)
export function needs(a) {
  const h = a.cnt('help'), e = a.cnt('enroll')
  return [['scooter', `${Math.round(a.m / 1000)} km`, 'to drive'], ['ruler', '1 ruler', 'for the readings'], h > 0 && ['pipe', `${h} spare ${h > 1 ? 'pipes' : 'pipe'}`, 'for the farmers who need help'], e > 0 && ['read', `${e} agreements`, 'to sign with new farmers']].filter(Boolean)
}

/* ---------- live data ---------- */
const FLAGS = [['The number does not fit the photo.', 'The field agent reads the photo again and corrects the number.'], ['The photo is not clear.', 'The field agent goes back and takes a new photo.'], ['The photo was taken 60 m away from the pipe.', 'The field agent goes back to the right pipe.'], ['Irrigated without a dry down reading before.', 'The team asks the farmer and the field agent.']]
function rec(a, j, t) {
  const z = a.i * 31 + j * 7, bad = (a.i * 5 + j * 3) % 17 === 5, w = bad ? (a.i + j) % 4 : 0, k = a.pts[j].k
  const dry = !(bad && w === 3) && (k === 'call' || k === 'help' || z % 3 === 0)
  const ok = bad && w === 3 ? 4 : dry ? -10 - (z % 4) : z % 3 === 1 ? 3 + (z % 3) : -4 - (z % 4)
  return { a, j, t, at: a.pts[j].at, ok, cm: bad && w === 0 ? ok + 5 : ok, code: 'PB-' + ((a.i + 3) * 100 + j * 3 + 1), img: (ok > 0 ? 'wet' : 'dry') + ((z % 2) + 1), flag: bad ? FLAGS[w] : null, fixT: bad && (a.i + j) % 3 > 0 ? t + 74 : 0, blur: bad && w === 1, id: a.i * 1000 + j }
}
const came = (a) => Array.from({ length: Math.floor(prog(a)) }, (_, j) => j).filter((j) => a.pts[j].k !== 'enroll')
export const recs = () => (S.recs ??= agents().flatMap((a) => came(a).map((j) => rec(a, j, Math.floor(a.start + ((j + 1) * (a.end - a.start)) / a.size + 0.5)))).sort((x, y) => y.t - x.t))
/** One minute later: the readings that came in. */
export function liveStep() { const have = new Set(recs().map((r) => r.id)); S.ct++; agents().forEach((a) => came(a).forEach((j) => { if (!have.has(a.i * 1000 + j)) S.recs.unshift(rec(a, j, S.ct)) })) }
export const stage = (r) => (r.flag ? (r.fixT > 0 && r.fixT <= S.ct ? 'fixed' : 'open') : S.ct - r.t < 2 ? 'check' : 'ok')
export function inTab(r, k) { const s = stage(r); return k === 'raw' || (k === 'process' ? s === 'open' || s === 'check' : s === 'ok' || s === 'fixed') }
export const okText = (r) => ({ open: r.flag?.[0], check: 'Is checked now', fixed: `Corrected at ${clock(r.fixT)}` })[stage(r)] ?? 'Checked, no mistake'
export const LT = { raw: ['Raw', 'Every reading as it came in, with place and time. Nobody can change it.'], process: ['Process', 'Every reading is checked. Mistakes get a flag and go back to the field agent.'], clean: ['Clean', 'Checked readings. Mistakes are corrected. The report uses only these.'] }

/* ---------- paddy polygons ---------- */
function fld(o, i) {
  const l = o.last, s = []
  if (l) {
    const q = l.cm > 0 ? 0 : l.cm > -9 ? 1 : 2
    for (let j = 0; j < 18; j++) { const b = 17 - j, c = (((q - b) % 3) + 3) % 3, z = (i * 5 + j * 3) % 4; s.push({ d: l.days + b * 3.5, cm: b === 0 ? l.cm : j < 6 || c === 0 ? 3 + (z % 3) : c === 1 ? -4 - z : -10 - z }) }
  }
  const lows = s.slice(6).filter((p) => p.cm <= -10), dd = lows.length
  return { ...o, s, dd, low: dd > 0 ? Math.floor((lows.reduce((t, p) => t + p.cm, 0) / dd) * 10 + 0.5) / 10 : 0, time: 18 - ((i % 4) % 3), cor: (o.st === 'help' && o.fix) || i % 11 === 4 ? 1 : 0 }
}
export const FST = { wet: ['Water in the field', '#3f93bd'], dry: ['Drying', '#e3a52f'], help: ['Needs attention', '#c8321f'], join: ['Joining soon', '#ffffff'] }
export const fields = lazy(() => [
  ...S.pipes.map((p) => ({ code: p.code, who: p.who, ac: p.ac, poly: p.poly, c: p.c, st: p.type === 'help' || p.type === 'fix' ? 'help' : p.last.cm > 0 ? 'wet' : 'dry', problem: p.problem, fix: p.fix, last: p.last })),
  ...Route.more.map((f, i) => { const k = i % 3 > 0 ? 'dry' : 'wet'; return { code: 'PB-' + (141 + i * 4), who: PN[(i * 5 + 3) % 30].split(' ')[0] + ' ' + ['Gill', 'Brar', 'Sandhu'][i % 3], ac: f.ac, poly: f.poly, c: f.c, st: k, problem: null, fix: null, last: shotOf(k + ((i % 2) + 1), 0, 1 + (i % 3), i % 3 > 0 ? -5 - (i % 7) : 4) } }),
  ...S.farmers.map((f) => ({ code: f.code, who: f.who, ac: f.ac, poly: f.poly, c: f.c, st: 'join', problem: null, fix: null, last: null })),
].map(fld))
export const cntF = (k) => fields().filter((f) => f.st === k).length
const FIRST = ['help', 'dry', 'wet', 'join'] // what needs attention comes first
export const mapF = () => fields().filter((f) => !S.fk || f.st === S.fk).sort((a, b) => FIRST.indexOf(a.st) - FIRST.indexOf(b.st))
export function pavg(k) { const l = fields().filter((f) => f.last); return Math.floor((l.reduce((s, f) => s + k(f), 0) / l.length) * 10 + 0.5) / 10 }

/* ---------- report ---------- */
export const RP = { day: ['Day', 'Saturday 8 August'], week: ['Week', '3 to 9 August'], quarter: ['Quarter', '1 June to 9 August'] }
export const RK = { enroll: 'Enrollment', monitor: 'Monitoring', water: 'Water', fix: 'Corrections' }
export const WHYN = ['Does not want to change', 'The field does not fit', 'Land papers are missing', 'No time'], WHYF = ['Number did not fit the photo', 'Photo was not clear', 'Too far from the pipe', 'No dry down reading before']
const rep = (a, b, yes, no, more = {}) => ({ a, b, parts: [[yes, a], ...no], ...more })
export const REP = {
  enroll: {
    day: rep(58, 71, 'Enrolled', [['Does not join', 8], ['Come again', 5]], { why: [3, 3, 1, 1] }),
    week: rep(318, 392, 'Enrolled', [['Does not join', 52], ['Come again', 22]], { why: [18, 16, 11, 7], run: [52, 55, 50, 48, 55, 58, 0] }),
    quarter: rep(3600, 5000, 'Enrolled', [['Does not join', 880], ['Not visited yet', 520]], { why: [310, 260, 190, 120], run: [150, 260, 350, 420, 450, 440, 430, 410, 372, 318] }),
  },
  monitor: {
    day: rep(206, 214, 'Readings done', [['Missed', 8]]),
    week: rep(1440, 1500, 'Readings done', [['Missed', 60]], { run: [207, 210, 204, 208, 201, 206, 204] }),
    quarter: rep(11020, 11480, 'Readings done', [['Missed', 460]], { run: [640, 790, 900, 1000, 1110, 1180, 1250, 1320, 1390, 1440] }),
  },
  water: {
    day: rep(69, 74, 'Dry enough', [['Too early', 5]]),
    week: rep(484, 520, 'Dry enough', [['Too early', 36]]),
    quarter: rep(3170, 3410, 'Dry enough', [['Too early', 240]], { dist: [['3', 90], ['4', 265], ['5', 290], ['6', 105]] }),
  },
  fix: {
    day: rep(8, 10, 'Corrected', [['Still open', 2]], { why: [4, 3, 2, 1], all: 206 }),
    week: rep(66, 69, 'Corrected', [['Still open', 3]], { why: [32, 21, 11, 5], run: [11, 9, 10, 12, 8, 10, 9], all: 1440 }),
    quarter: rep(493, 496, 'Corrected', [['Still open', 3]], { why: [229, 147, 81, 39], run: [42, 46, 50, 53, 52, 50, 47, 45, 42, 69], all: 11020 }),
  },
}
export const pct = (a, b) => `${Math.round((a * 100) / b)}%`
export const rsay = (k, r) => ({ enroll: `${nf(r.a)} of ${nf(r.b)} farmers enrolled`, monitor: `${nf(r.a)} of ${nf(r.b)} readings done`, water: `${pct(r.a, r.b)} irrigated at the right time`, fix: `${nf(r.a)} of ${nf(r.b)} mistakes corrected` })[k]
export const rs2 = (k, r) => (k === 'enroll' ? 'Every farmer is visited at home and can say yes or no.' : k === 'monitor' ? '750 fields have a pipe. Each one is read twice a week.' : k === 'water' ? 'The right time is when the water is 10 cm below the ground.' : `${nf(r.b)} mistakes in ${nf(r.all)} readings. That is ${fix1((r.b * 100) / r.all)}%.`)
