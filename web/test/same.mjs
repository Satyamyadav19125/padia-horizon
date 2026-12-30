/* The website must say and count the same as the Android app. "npm test" checks that every sentence has a recorded voice.
   After "./gradlew testDebugUnitTest" there is also app/build/kotlin.txt with the numbers of the Android app; then they are compared line by line. */
import fs from 'node:fs'
import * as D from '../src/data.js'
import { fill, open1, sections } from '../src/form.js'
import { asks, LESSONS, RULES, says, vkey } from '../src/words.js'

const root = new URL('../../', import.meta.url), { S, Route, Net, num } = D
const bin = fs.readFileSync(new URL('app/src/main/assets/places.bin', root))
D.readPlaces(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length))
const load = () => { D.reset(); S.role = 'field'; S.user = D.AGENT }
let bad = 0

/* ---------- voices ---------- */
load()
const said = new Set(), put = (k, a) => { says(k, a).slice(1).forEach((s) => said.add(s)); said.add(asks(k, a).q) }
;['home', 'daily', 'monitor', 'helps', 'fix', 'enroll', 'me', 'plan'].forEach((k) => put(k))
D.all().forEach((x) => put('field', x))
RULES.forEach((_, i) => { S.rule = i; put('guide') }); LESSONS.forEach((_, i) => { S.les = i; put('train') })
;['call', 'reg', 'help', 'fix', 'enroll', ''].forEach((g) => { S.goal = g; put('way') })
S.pipes.forEach((p) => { put('read', p); if (p.problem) put('help', p); put('photo', { p, r: p.last }) })
put('fixe', S.fixer)
S.farmers.forEach((f) => { put('farmer', f); put('spot', f); put('parts', f); ['reg', 'project', 'farm', 'awd', 'five', 'last', 'coming'].forEach((id) => put('ask', { f, id })) })
D.agents().forEach((a) => put('agent', a))
S.pipes.slice(0, 17).forEach((p) => { for (const cm of [-15, -10, -5, 0, 4, 9]) { D.shoot(p).cm = cm; put('read', p); put('proof', p); p.shot.sent = true; put('proof', p); p.shot = null } })
for (let t; (t = D.todo()[0]); ) { t.state = 'done'; if (!t.home) D.shoot(t).cm = t.guess; ['home', 'daily', 'monitor', 'helps', 'fix', 'enroll'].forEach((k) => put(k)); put('field', t) }
S.role = 'client'
;['chome', 'plan', 'paddy'].forEach((k) => put(k)); D.agents().forEach((a) => put('agent', a))
for (const k in D.LT) { S.lt = k; put('live') }
D.recs().forEach((r) => put('rec', r)); D.fields().filter((f) => f.last).forEach((f) => put('plot', f))
for (const k in D.RK) for (const p in D.RP) { S.rk = k; S.rp = p; put('report') }
const miss = [...said].filter((s) => !fs.existsSync(new URL(`app/src/main/assets/voice/${vkey(s)}.mp3`, root)))
console.log(`sentences ${said.size}, without voice ${miss.length}`); miss.forEach((s) => console.log('  ' + s)); bad += miss.length

/* ---------- numbers ---------- */
const file = new URL('app/build/kotlin.txt', root)
if (fs.existsSync(file)) {
  load()
  const o = [`route ${Route.len.toFixed(3)} ${Route.time.toFixed(3)}`]
  D.all().forEach((t) => o.push([t.n, t.code, t.who, t.phone, t.type, t.next, t.guess, num(t.ac)].join('|')))
  S.pipes.forEach((p) => o.push(`${p.n}|${p.last.cm}|${p.last.days}|${p.last.img}|${p.at[0].toFixed(6)},${p.at[1].toFixed(6)}`))
  let at = Route.start
  D.todo().forEach((t) => { const l = Net.shortest(at, t.road); o.push(`way ${t.n} ${D.cumOf(l).at(-1).toFixed(1)} ${Net.turns(l).map((x) => `${x.at.toFixed(0)}:${x.how}`).join(' ')}`); at = t.road })
  S.role = 'client'
  D.agents().forEach((a) => o.push([a.id, a.v, a.start, a.end, a.size, D.doneOf(a), D.doing(a), a.pts.map((p) => p.k[0]).join('')].join('|')))
  D.recs().forEach((r) => o.push([r.code, r.t, r.cm, r.ok, r.img, D.stage(r)].join('|')))
  D.fields().forEach((f) => o.push(`${f.code}|${f.who}|${num(f.ac)}|${f.st}|` + (f.last ? [f.s.map((p) => p.cm).join(','), f.dd, num(f.low), f.time, f.cor].join('|') : '')))
  const f = S.farmers[0]
  for (let i = 0; i < 4; i++) sections(f).forEach((s) => { s.p.forEach((p) => fill(f, p)); f.seen[s.id] = s.p.length })
  sections(f).forEach((s) => { o.push(`part ${s.id} ${s.p.length} ${open1(f, s)}`); s.p.forEach((p) => o.push(p.who + '|' + p.qs.map((q) => `${q.id}:${q.k}:${q.t}`).join('|'))) })
  const k = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/), diff = Array.from({ length: Math.max(k.length, o.length) }, (_, i) => i).filter((i) => k[i] !== o[i])
  console.log(`numbers: ${o.length} lines, different from the Android app ${diff.length}`); diff.slice(0, 10).forEach((i) => console.log(`  app ${k[i]}\n  web ${o[i]}`)); bad += diff.length
}
process.exit(bad ? 1 : 0)
