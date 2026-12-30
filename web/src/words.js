/* What the helper says. It looks at the work that is really open. Every sentence is recorded: change a sentence here and it has no voice any more (npm test tells you). The same as Words.kt of the Android app. */
import { S, VILLAGE, KINDS, RK, REP, agents, cntF, count, inOrder, isClient, isOpen, lastText, level, listOfKind, live7, mapF, modN, nf, open3, pct, toDo, todo, total, typeOf, verdict } from './data.js'
import { ready, sections } from './form.js'
import { Nav } from './nav.js'

const st = (pic, t, s) => ({ pic, t, s })
const lesson = (t, k, w, s, more = {}) => ({ t, k, w, s, ...more })
export const RULES = [
  lesson("Let the field dry", "project", "This is the heart of the project. The rice field does not stand in water all the time. It dries, and then it gets water again.", [st("wet", "Water in the field", "The farmer gives water until it stands up to 5 cm above the ground."), st("dry", "The field dries", "Now nobody gives water. It goes down into the ground, and you see it in the pipe."), st("call", "Water again", "At 10 cm below the ground the farmer irrigates again. This saves water and makes less methane.")]),
  lesson("Read every field twice a week", "visit", "These are your scheduled readings. You go there even when the farmer does not call.", [st("ruler", "Put the ruler in the pipe", "Push it down until it touches the bottom. Hold it straight."), st("camera", "Take a photo", "The number at the water must be easy to read. The app adds the place and the time."), st("number", "Set the number", "Move the water in the app to the same number. Then save.")]),
  lesson("First measure, then water", "demand", "When a farmer wants to irrigate, we need proof that the field was dry before. After the water comes, it is too late.", [st("phone", "The farmer calls", "Go there on the same day, before the water comes."), st("ruler", "You measure", "The water must be 10 cm below the ground, or lower."), st("call", "The farmer irrigates", "Is the water higher than that? Then the farmer waits and calls again.")]),
  lesson("Not more than 5 cm", "after", "More water does not help the rice. It only costs more, and the field needs longer to dry.", [st("call", "The farmer gives water", "This happens after your dry down reading, never before."), st("ruler", "You measure again", "The water stands up to 5 cm above the ground, not more."), st("camera", "Take a photo and save", "This is the after irrigating reading. Every dry down needs one.")]),
  lesson("Help on the same day", "help", "A farmer who gets no help stops using the pipe. So these farmers always come first.", [st("phone", "Call the farmer", "Ask what happened. Sometimes you can already help on the phone."), st("pin", "Go there today", "Look at the pipe and the field together with the farmer."), st("team", "Fix it or tell the team", "You cannot fix it? Choose: The team must help. Then take the reading as always.")]),
  lesson("The farmer must agree", "enroll", "Nobody has to join. A farmer who understands the project stays in the project.", [st("talk", "Ask the questions", "Write what the farmer says, not what you think."), st("read", "Read the agreement aloud", "Read every line slowly. Ask if everything is clear."), st("sign", "The farmer signs", "Only a farmer who wants to join signs. Never push anybody.")]),
  lesson("Never guess", "never", "The team checks every number against its photo. A wrong number comes back to you as a correction.", [st("nonumber", "Never guess a number", "You cannot read the ruler? Clean it and measure again."), st("nophoto", "Never use another field", "The photo must show the pipe of this field. The app knows the place."), st("nomoney", "Never promise money", "Nobody knows the amount today. Say: the team will explain it.")])]
export const LESSONS = [
  lesson("What is AWD?", "project", "AWD means alternate wetting and drying.", [st("wet", "Wetting", "The rice stands in shallow water, up to 5 cm."), st("dry", "Drying", "The farmer stops the water for some days. The roots still find water in the ground."), st("plant", "The rice grows well", "The harvest stays about the same, with less water and less methane.")]),
  lesson("The pipe shows the water", "pipe", "Most of the water is under the ground, where you cannot see it. The pipe is your window into the ground.", [st("dry", "A pipe with holes", "It stands in the ground. The water comes in through the holes."), st("ruler", "Zero is the ground", "Above the ground is plus. Below the ground is minus."), st("number", "Read the water", "In the pipe the water stands as high as in the ground around it.")]),
  lesson("Move the water", "", "Try it. Move the water in the pipe with your finger, and see what you tell the farmer.", [], { move: true }),
  lesson("When the field stays wet", "after", "There are two times when the field must not dry. In these weeks the rice is weak.", [st("plant", "The first 3 weeks", "Young plants need water to grow roots. The water also stops the weeds."), st("flower", "While the rice flowers", "If the field is too dry now, there are fewer grains."), st("call", "After that, AWD again", "When the flowering is over, the farmer lets the field dry again.")]),
  lesson("One question", "", "The water is 6 cm below the ground. Can the farmer irrigate now? Think of the rule: 10 cm below the ground.", [], { quiz: true })]

export const tryText = (n) => (n <= -10 ? ['Irrigate now', 'The field is dry enough.'] : n < 0 ? ['Wait', 'The field must dry to 10 cm below the ground.'] : n <= 5 ? ['Enough water', 'Now let the field dry.'] : ['Too much water', 'Stop at 5 cm above the ground.'])

const one = (n, a, b) => (n === 1 ? `1 ${a}` : `${n} ${b}`)
const say = (k, n) => ({
  all: () => (n > 0 ? `You have ${one(n, 'task', 'tasks')} today.` : 'All tasks of today are done. Good work.'),
  help: () => one(n, 'farmer has a problem and waits for you.', 'farmers have a problem and wait for you.') + ' Go there as soon as possible.',
  call: () => one(n, 'farmer wants to irrigate today.', 'farmers want to irrigate today.') + ' Hurry. Measure the dry down before the water comes.',
  fix: () => one(n, 'thing was wrong at your last visits.', 'things were wrong at your last visits.') + ' Check and correct.',
  reg: () => one(n, 'scheduled reading is due today.', 'scheduled readings are due today.'),
  enroll: () => one(n, 'farmer wants to join the project.', 'farmers want to join the project.') + ' Go there and do the enrollment.',
})[k]()
const brief = (...ks) => ks.filter((k) => count(k) > 0).map((k) => say(k, count(k)))
const helpSay = (p) => (p.n === 21 ? `${p.who} says that the pipe is broken. Call first. Then go there, fix the pipe and take a reading.` : p.n === 25 ? `${p.who} says that the water does not go down. Go there. See if the holes of the pipe are blocked, or if water comes from the next field.` : `${p.who} does not know when to irrigate. Go there and show it at the pipe. When the water is 10 cm below the ground, it is time to irrigate.`)
const fixSay = (x) => (x.home ? `${x.who}: the phone number has only 9 digits. Ask for the right number and write all 10 digits.` : `${x.who}: ${x.fix[0].toLowerCase()}${x.fix.slice(1)} ${x.how}`)
const nowSay = (p) => (p.next === 'dry' ? 'Now you need a dry down reading. If the water is 10 cm below the ground or lower, the farmer can irrigate. If it is higher, the farmer has to wait.' : 'Now you need an after irrigating reading. The water should stand up to 5 cm above the ground, not more.')
function taskSay(x) {
  const k = typeOf(x)
  if (k === 'done') return ['This task is done. You can go on with the next one.']
  if (k === 'bad') return ['This task was not possible. The team sees the reason.']
  if (k === 'enroll') return [`${x.who} wants to join the project.`, 'The first questions were answered yesterday. Call first, so that the farmer is at the field.', 'At the field you ask the questions, read the agreement aloud, and the farmer signs.']
  if (k === 'fix') return [fixSay(x), 'The team checked your last visit and saw this. It counts only when it is right.']
  if (k === 'help') return [helpSay(x), 'If you cannot fix it, tell the team. Take a reading in any case.']
  return [k === 'call' ? `${x.who} wants to irrigate today. Be there before the water comes.` : `This is a scheduled reading at the field of ${x.who}.`, `The last reading was ${x.last.days} days ago, ${lastText(x)}. The water was ${level(x.last.cm)}.`, nowSay(x)]
}
const VSAY = {
  'The pipe is empty': 'The pipe is empty. Tell the farmer to irrigate today.', 'Dry enough': 'The field is dry enough. Tell the farmer to irrigate now.', 'Not dry enough yet': 'The field is not dry enough yet. The farmer waits until the water is 10 cm below the ground.',
  'Water at the ground': 'The water is exactly at the ground. The field is still drying, so nobody gives water now.', 'The field is filled': 'The field has enough water. The farmer can stop the pump and let the field dry.', 'Too much water': 'There is too much water. Tell the farmer to stop at 5 cm above the ground.',
}
const ASK = {
  reg: ['The farmer', 'First you write who the farmer is and how we can call.', 'Look at the identity card. The name must be the same, letter by letter.'],
  project: ['Project KYC', 'KYC means: know your customer. Here you make sure that the farmer understands the project and agrees.', 'Read every sentence aloud. The farmer can say no at any time.'],
  farm: ['Farmer and farm KYC', 'Now you write what belongs to the farm: the land, the water and the house.', 'Write what the farmer says. If the farmer does not know something, do not guess.'],
  awd: ['AWD training', 'Explain how the field dries and when the farmer irrigates again.', 'Then ask the farmer to explain it to you. So you see that it is clear.'],
  five: ['Crops of the last 5 years', 'We need to know what grew on this field in the last 5 years, season by season.', 'It helps the farmer to begin with last year and go back.'],
  last: ['Last year', 'Here you ask exactly how the field was farmed last year: water, fertilizer and harvest.', 'The project compares this with the new way. So the numbers must be right.'],
  coming: ['Coming year', 'Here you write what the farmer plans for the coming year.', 'A plan can change. Fill in only what the farmer already knows.'],
}
const GOAL = { call: 'The farmer wants to irrigate. Be there before the water comes.', reg: 'You are going to a scheduled reading.', help: 'The farmer has a problem and waits for you.', fix: 'Something was wrong last time. Now you do it again.', enroll: 'You are going to enroll this farmer.' }
const steps = (x) => [x.t, x.w, ...x.s.map((s) => `${s.t}. ${s.s}`)]
const if_ = (c, ...l) => (c ? l : [])

/** For every page: the title and the sentences. */
const SAYS = {
  field: (x) => [x.code, ...taskSay(x)],
  daily: () => ['Your tasks in brief', say('all', modN('daily')), ...brief('help'), ...open3('help').map(helpSay), ...if_(count('call') > 0, say('call', count('call')), 'The water must be 10 cm below the ground. If it is higher, the farmer has to wait.'), ...brief('fix'), ...if_(count('fix') > 0, 'Open Corrections to see what was wrong. Do it again at the same farmer.'), ...brief('reg'), ...if_(count('reg') > 0, 'These fields are on your plan, twice a week. The farmers do not call for this.'), ...brief('enroll'), ...if_(modN('daily') > 0, 'Best order: first the farmers with a problem, then the farmers who want to irrigate, then all others.')],
  monitor: () => ['All tasks on the map', say('all', todo().length), 'Every picture on the map is one task. The pump: the farmer wants to irrigate. The calendar: a scheduled reading.', 'The farmer with the red sign has a problem. The pencil is a correction. The card is an enrollment.', 'Tap Best route. Then the app brings you from one task to the next, without driving a road twice for nothing.', 'You want to see only one kind? Tap its picture below the map.'],
  helps: () => ['Help a farmer', ...(count('help') > 0 ? [say('help', count('help')), ...open3('help').map(helpSay), 'When you are there, say what you did. Then take a reading as always.'] : ['No farmer needs help now.'])],
  fix: () => ['Corrections', ...(count('fix') > 0 ? [say('fix', count('fix')), ...listOfKind('fix').map(fixSay), 'A wrong number is worse than no number. So take your time at the pipe.'] : ['Everything is corrected.'])],
  enroll: () => ['Enrollment', ...(toDo() > 0 ? [say('enroll', toDo()), 'They answered the first questions yesterday. The white line on each picture is their field.', 'Call first, so that the farmer is there. Then ask the questions, read the agreement aloud, and the farmer signs.', 'You can stop in the middle and go on later. Nothing gets lost.'] : ['All farmers are enrolled.'])],
  guide: () => steps(RULES[S.rule]),
  train: () => steps(LESSONS[S.les]),
  way: () => ['The way', GOAL[S.goal] ?? 'You are going to the next task.', 'Follow the blue line. The box on top shows the next turn and how far it is.', 'The red pin is where you go. When you are there, tap I am here.', 'You cannot get there? Tap I cannot reach it, and say why.'],
  read: (p) => (p.shot ? ['The number', 'Look at your photo. Which number on the ruler is at the water?', 'Move the water in the drawing up or down until the number is the same.', 'Zero is the ground. Below the ground is minus, above the ground is plus.', 'Then tap Save. The team compares your number with the photo.'] : ['The reading', nowSay(p), 'Push the ruler into the pipe until it touches the bottom, and hold it straight.', 'Then take the photo. The number at the water must be easy to read.', 'The app writes the place and the time on the photo by itself.']),
  proof: (p) => ['The result', VSAY[verdict(p)[0]], p.shot.sent ? 'The photo is sent to the team.' : 'There is no internet now. The photo waits in the phone and is sent later.', 'Tap Next task to go on.'],
  photo: () => ['A reading', 'This photo shows the pipe, the place, the date and how high the water was.', 'Minus means below the ground: the field was drying. Plus means above the ground: the farmer had irrigated.'],
  help: (x) => ['Help a farmer', helpSay(x), 'Say honestly what you did. If you choose The team must help, somebody from the team calls the farmer.', 'After that you take a reading as always.'],
  fixe: (x) => ['Correct the enrollment', fixSay(x), 'Without the right number we cannot call the farmer.'],
  me: () => ['Your profile', 'Here you can change your name.', 'Switch the internet off to see how the app works in a field without internet. Photos wait in the phone and are sent later.'],
  farmer: () => ['The farmer', 'This is what the farmer told us in the first questions.', 'Check it together at the field. Things like the size of the field are often wrong.', 'The farmer has no time today? Tap Not possible today, and say why.'],
  parts: () => ['The enrollment', 'The enrollment has several parts. Do them one after the other.', 'A part with a green tick is complete. You can stop at any time and go on later.', 'When all parts are complete, send it to the team. The team checks it.'],
  ask: (g) => ASK[g?.id] ?? ['The questions', 'Read the question to the farmer and tap the answer.'],
  spot: () => ['The field', 'The white line is the field that the farmer wants to bring into the project.', 'Look if it is the right field before you go. Tap Route to see the way.'],
  chome: () => ['Your project', 'Here you see the whole project, from the field to the report.', 'Daily plan shows what all 10 field agents do today.', 'Live data shows every reading in the moment it comes in.', 'Paddy polygons shows every field from above. Report shows the results.'],
  plan: () => ['Daily plan', `10 field agents work today. Together they have ${total()} tasks.`, `${total('help')} farmers have a problem. These farmers come first.`, `${total('call')} farmers want to irrigate today. The field agents measure before the water comes.`, `${total('enroll')} farmers join the project today.`, 'Every picture on the map is one person, at the place where they are now.'],
  agent: (a) => [a.id, `This field agent works in ${a.v} today and has ${a.size} tasks.`, `The way is ${Math.round(a.m / 1000)} km long. The plan is from ${Math.floor(a.start / 60)} in the morning until the afternoon.`, 'Below the map you see the plan and what this person needs today.'],
  live: () => ({
    raw: ['Raw data', 'This is the evidence. Every reading comes in with a photo, the place and the time.', 'Nobody can change it. Not the field agent, not the team, not you.'],
    process: ['Process', 'Here every reading is checked. Does the number fit the photo? Is it the right place?', 'A mistake gets a red flag and goes back to the field agent as a correction.'],
    clean: ['Clean data', 'These readings are checked and right. Mistakes are corrected.', 'The old number stays in the raw data, so you can always compare. The report uses only clean data.'],
  })[S.lt],
  rec: (r) => ['One reading', 'You see the photo, the place and the time.', r.flag ? 'This reading had a mistake. Below you see what was wrong and what happened then.' : 'Below you see the way of this reading, from raw to clean.'],
  paddy: () => ['Paddy polygons', `These are the fields in ${VILLAGE}. Every shape is one real field.`, 'Blue means water in the field. Gold means the field is drying. That is good, it saves water.', 'Red means that something needs attention. A field agent takes care of it.', 'Tap a field to see the farmer and the numbers.'],
  plot: (f) => [f.code, `This is the field of ${f.who}.`, 'The line shows the water in the pipe. When it goes down to 10 cm below the ground, the farmer irrigates again.', f.problem ? 'This farmer has a problem. A field agent goes there today.' : f.fix ? 'One reading was wrong. The field agent corrects it today.' : 'Everything is fine in this field.'],
  report: () => {
    const r = REP[S.rk][S.rp], n = nf(r.parts[1][1])
    return [RK[S.rk], ...{
      enroll: [`${nf(r.a)} of ${nf(r.b)} farmers enrolled.`, `${n} farmers do not join. Most of them do not want to change, or their field does not fit.`], monitor: [`${nf(r.a)} of ${nf(r.b)} readings are done.`, `${n} readings were missed.`],
      water: [`${pct(r.a, r.b)} of the fields got water at the right time.`, `${n} fields got water too early. There we train the farmer again.`], fix: [`${nf(r.a)} of ${nf(r.b)} mistakes are corrected.`, `${n} are still open. The field agents work on them.`],
    }[S.rk]]
  },
}
export const says = (k, a) => SAYS[k]?.(a) ?? ['Your day', say('all', modN('daily')), ...brief('help', 'call', 'reg', 'fix', 'enroll')]

/* Every explanation ends with a question: what is the best thing to do now? { q: question, b: button, f: what it does } */
const act = (f) => () => { Nav.helpClose(); f() }
const go = (f) => () => { Nav.helpClose(); f(); Nav.helpOpen() }
const then = (q, b, f) => ({ q, b, f })
const goAsk = (x) => (x ? then(`Do you want to go to ${x.who} now?`, `Go to ${x.first}`, act(() => Nav.start(x, S.map))) : then('Do you want to go back to your day?', 'Back to my day', act(() => Nav.open('home', null, 'root'))))
const urgent = () => { const k = KINDS.find((x) => count(x) > 0); return k && (k === 'call' || k === 'reg' ? inOrder(open3(k))[0] : listOfKind(k)[0]) }
const first_ = () => then('Do you want to go back to the first page?', 'First page', act(() => Nav.open('home', null, 'root')))
const ASKS = {
  field: (x) => (isOpen(x) ? then('Do you want to go there now?', 'Show me the way', act(() => Nav.start(x, S.map))) : todo().length ? then('Do you want to go to the next task?', 'Next task', act(() => Nav.start(todo()[0], true))) : goAsk()),
  daily: () => goAsk(urgent()), helps: () => goAsk(listOfKind('help')[0]), fix: () => goAsk(listOfKind('fix')[0]), enroll: () => goAsk(listOfKind('enroll')[0]),
  monitor: () => (todo().length ? then('Do you want to start with the best route?', 'Start the best route', act(() => Nav.start(todo()[0], true))) : goAsk()),
  guide: () => (S.rule < RULES.length - 1 ? then('Do you want to hear the next rule?', 'Next rule', go(() => { S.rule++; Nav.draw(true) })) : then('Do you want to go on with the AWD training?', 'AWD training', go(() => { S.rule = 0; S.les = 0; Nav.open('train', null, 'swap') }))),
  train: () => {
    const x = LESSONS[S.les], n = go(() => { S.les++; S.quiz = null; Nav.draw(true) })
    return x.move ? then('Do you want to try it now, or go to the next step?', 'Next step', n) : x.quiz ? then('Do you want to see your tasks for today?', 'My daily tasks', go(() => { S.les = 0; Nav.open('daily', null, 'root') })) : then('Do you want to hear the next step?', 'Next step', n)
  },
  way: () => then('Do you want to start driving now?', 'Start', act(() => Nav.press('ride'))),
  read: (p) => (p.shot ? then('Is the number right?', 'Yes, save it', act(() => Nav.press('main'))) : then('Do you want to take the photo now?', 'Open the camera', act(() => Nav.press('main')))),
  proof: () => then('Do you want to go to the next task?', 'Go on', act(() => Nav.press('main'))),
  photo: (g) => then('Do you want to see this field on the map?', 'Show the field', act(() => Nav.open('monitor', g.p))),
  help: (x) => then('Do you want to call the farmer?', `Call ${x.first}`, act(() => Nav.phoneTo(x))),
  fixe: (x) => ASKS.help(x),
  me: () => (isClient() ? first_() : goAsk()),
  farmer: (x) => (isOpen(x) ? then('Do you want to start the enrollment now?', 'Start the enrollment', act(() => Nav.startE(x))) : goAsk()),
  parts: (f) => { const s = sections(f).find((x) => !ready(f, x)); return s ? then('Do you want to go on with the next part?', s.t, go(() => Nav.open('ask', { f, id: s.id }))) : then('Do you want to send it to the team now?', 'Send to the team', act(() => Nav.press('main'))) },
  ask: () => then('Are you ready for the questions?', 'Go to the question', act(() => {})),
  spot: (x) => then('Do you want to see the way to the farmer?', 'Show me the way', act(() => Nav.homeWay(x))),
  chome: () => then('Do you want to see what happens today?', 'Daily plan', go(() => Nav.open('plan'))),
  plan: () => then('Do you want to see the plan of the first field agent?', 'Field agent 001', go(() => Nav.open('agent', agents()[0]))),
  agent: (a) => (live7(a) ? then('Do you want to see your tasks for today?', 'My daily tasks', go(() => Nav.open('daily'))) : isClient() ? then('Do you want to see the live data of this field agent?', 'Live data', go(() => { S.la = a.i; S.lt = 'raw'; Nav.open('live') })) : then('Do you want to see the next field agent?', 'Next field agent', go(() => Nav.open('agent', agents()[(a.i + 1) % 10], 'swap')))),
  live: () => (S.lt === 'raw' ? then('Do you want to see how the data is checked?', 'Process', go(() => { S.lt = 'process'; Nav.draw(true) })) : S.lt === 'process' ? then('Do you want to see the clean data?', 'Clean', go(() => { S.lt = 'clean'; Nav.draw(true) })) : then('Do you want to see the report?', 'Report', go(() => Nav.open('report')))),
  rec: () => then('Do you want to see all readings again?', 'Back to live data', act(() => Nav.back())),
  paddy: () => (cntF('help') > 0 ? then('Do you want to see a field that needs attention?', 'Show me the field', act(() => { S.fk = 'help'; S.pf = mapF()[0]; Nav.draw(true) })) : first_()),
  plot: () => then('Do you want to see all fields again?', 'All fields', act(() => Nav.back())),
  report: () => { const ks = Object.keys(RK), i = ks.indexOf(S.rk); return i < 3 ? then('Do you want to hear the next report?', RK[ks[i + 1]], go(() => { S.rk = ks[i + 1]; Nav.draw(true) })) : first_() },
}
export const asks = (k, a) => ASKS[k]?.(a) ?? (modN('daily') > 0 ? then('Do you want to hear more about your tasks?', 'Listen to all my tasks', act(() => { S.map = false; Nav.open('daily'); Nav.helpOpen() })) : then('Do you want to repeat the AWD training?', 'AWD training', go(() => Nav.open('train'))))

/** The name of the recording of a sentence. */
export function vkey(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = (Math.imul(b, 31) + c) | 0 } return (a >>> 0).toString(36) + (b >>> 0).toString(36) }
