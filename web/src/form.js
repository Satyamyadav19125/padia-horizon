/* The project enrollment: the same questions and the same names of the answers as Form.kt of the Android app. */
import { ac, PLACE } from './data.js'

export const season = (y, s) => ({ y, s, id: `${y}_${s}`, t: s === 'r' ? `Rabi ${y - 1}-${y % 100}` : s === 'k' ? `Kharif ${y}` : `Zaid ${y}` })
const asks = (k) => k !== 'head' && k !== 'known' && k !== 'note'
/** One question: name of the answer, kind, words, and the rest (hint, o: choices, bad: what is wrong, ...). */
const Q = (id, k, t, more = {}) => ({ id, k, t, hint: '', o: [], bad: null, from: 0, by: 0.5, unit: '', max: 80, digits: false, ex: null, what: '', cover: false, tall: false, all: false, free: false, s: null, copy: null, m: 0, after: null, c: '', l: [], asks: asks(k), ...more })

const NOW = new Date()
export const YEAR = NOW.getFullYear() + (NOW.getMonth() >= 9 ? 1 : 0)
export const MONTHS = { k: 'June to October', r: 'November to April', z: 'March to June' }
/** "a=First|b=Second" to a list of [name, words]. */
export const opts = (s) => s.split('|').map((x) => { const i = x.indexOf('='); return i < 0 ? [x, x] : [x.slice(0, i), x.slice(i + 1)] })
export const YESNO = opts('yes=Yes|no=No')
const CROPS = {
  k: 'paddy=Paddy|basmati=Basmati paddy|maize=Maize|cotton=Cotton|soybean=Soybean|pulses=Pulses|groundnut=Groundnut|sugarcane=Sugarcane|vegetables=Vegetables|fodder=Fodder',
  r: 'wheat=Wheat|mustard=Mustard|gram=Gram|potato=Potato|paddy=Paddy|maize=Maize|pulses=Pulses|sugarcane=Sugarcane|vegetables=Vegetables|fodder=Fodder',
  z: 'pulses=Pulses|maize=Maize|paddy=Paddy|vegetables=Vegetables|groundnut=Groundnut|sugarcane=Sugarcane|fodder=Fodder',
}
export const cropsOf = (s) => opts(CROPS[s] + '|other=Other|fallow=No crop|dk=The farmer does not know')
export const cropName = (c) => [...cropsOf('k'), ...cropsOf('r')].find((x) => x[0] === c)?.[1] ?? c
const VAR = {
  paddy: 'Swarna|MTU 1010|IR 64|BPT 5204|PR 126|PR 121|PR 131|Pusa 44|Hybrid', basmati: 'Pusa Basmati 1121|Pusa Basmati 1509|Pusa Basmati 1718|CSR 30', wheat: 'HD 2967|HD 3086|DBW 187|PBW 826|Lok 1',
  maize: 'PMH 1|DKC 9108|DHM 117|Hybrid', pulses: 'Green gram (moong)|Black gram (urad)|Pigeon pea (arhar)|Lentil (masoor)', mustard: 'Giriraj|RH 725|Pusa Bold|Varuna', potato: 'Kufri Jyoti|Kufri Pukhraj|Kufri Bahar', vegetables: 'Tomato|Onion|Chilli|Brinjal|Okra|Cauliflower|Peas',
}
export const varieties = (c) => opts((VAR[c] ? VAR[c] + '|' : '') + 'Local variety|dk=The farmer does not know')
export const FOOD = { urea: ['Urea', 45], dap: ['DAP', 50], ssp: ['Single super phosphate (SSP)', 50], mop: ['Potash (MOP)', 50], zinc: ['Zinc', 10] }
export const rice = (c) => c === 'paddy' || c === 'basmati'
export const foods = (c) => (rice(c) ? ['urea', 'dap', 'zinc', 'mop'] : ['pulses', 'soybean', 'gram', 'fodder'].includes(c) ? ['urea', 'dap', 'ssp'] : ['urea', 'dap', 'ssp', 'mop', 'zinc'])
const IDS = opts('aadhaar=Aadhaar card|farmer_id=Farmer ID (AgriStack)|voter=Voter card|kcc=Kisan Credit Card|ration=Ration card|licence=Driving licence|pan=PAN card|other=Other')
export const many = (v) => (Array.isArray(v) ? v : [])
export const dbl = (v) => (typeof v === 'number' ? v : 0)
export const grown = (a, k) => many(a[k]).filter((x) => x !== 'fallow' && x !== 'dk')

/** What the farmer already said alone. */
export const PRE = [
  { k: 'acres', t: 'Acres of paddy', o: null }, { k: 'water', t: 'Water comes from', o: opts('pump=Pump|canal=Canal|rain=Rain only') },
  { k: 'years', t: 'Years of paddy here', o: opts(`all=${YEAR - 3}, ${YEAR - 2}, ${YEAR - 1}|some=Not every year|none=In none of the last three years`) },
  { k: 'before', t: '10 years ago', o: opts('farm=Field|wild=Forest|wet=Wetland|dunno=Not known') }, { k: 'other', t: 'In another carbon project', o: opts('free=No|flag=Yes|dunno=Not known') },
  { k: 'did_awd', t: 'AWD done here before', o: opts('no=No|yes=Yes') }, { k: 'plant', t: 'Planting', o: opts('hand=By hand|mach=By machine|seed=Direct seeding') },
]
export const preText = (f, p) => (p.o ? p.o.find((x) => x[0] === f.pre[p.k])[1] : ac(f.acres))
export const ruledOut = (p) => [
  p.water === 'rain' && 'The field gets only rain water. AWD needs a pump or a canal.', p.years === 'none' && 'No paddy was grown here in the last three years.',
  (p.before === 'wild' || p.before === 'wet') && 'This land was forest or wetland 10 years ago.', p.other === 'flag' && 'This land is already in another carbon project.', p.did_awd === 'yes' && 'AWD is already done on this land.',
].filter(Boolean)

const pg = (who, ...qs) => ({ who, qs: qs.filter(Boolean) })
const id4 = (v) => (/^[A-Za-z0-9]{4}$/.test(v) ? '' : 'Write only the last 4 numbers or letters.')
const long = (v) => (v.trim().length > 2 ? '' : 'Write the full name.')
const tel = (v) => (/^\d{10}$/.test(v) ? '' : 'A mobile number has 10 numbers.')
const must = (w, t) => (v) => (v === w ? '' : t)

/** The parts of the enrollment, with their pages. They depend on the answers so far. */
export function sections(f) {
  const n = f.first, a = f.a, helper = a.respondent != null && a.respondent !== 'farmer', yes = a.consent !== 'no', holder = a.land_holder, rent = holder != null && holder !== 'owner'
  const r = helper ? (a.resp_name || 'the helper').split(' ')[0] : n, land = dbl(a.project_land) > 0 ? dbl(a.project_land) : f.acres
  const ident = (p, w) => [
    pg('ask', Q(p + 'id_type', 'list', `Which ID card does ${w} have?`, { o: IDS }), Q(p + 'id_last4', 'text', 'Last 4 numbers or letters of the card', { hint: 'Never write the full number.', max: 4, bad: id4, ex: '4821' })),
    pg('do', Q(p + 'id_photo', 'photo', `Take a photo of the ID card of ${w}`, { what: 'ID card', cover: a[p + 'id_type'] === 'aadhaar' })),
  ]
  const crops = (y, key, plan) => ['k', 'r', 'z'].map((s, i) => season(plan && i > 0 ? y + 1 : y, s)).map((s) => [s, key + s.id])
  const each = (l, one, two) => l.flatMap(([s, k]) => [pg('ask', one(s, k)), ...grown(a, k).flatMap((c) => two(s, c))])
  const l = [
    { id: 'reg', t: 'The farmer', p: [
      pg('do', Q('', 'known', 'Compare the name and the phone number'), Q('met', 'yes', `Is this ${f.who}?`, { bad: must('yes', 'Find the right farmer first. Go back to the list.') })),
      pg('do', Q('spot', 'place', `Stand at the home of ${n}`, { hint: 'Press the button. The phone fills in the village.' }), Q('state', 'text', 'State', { max: 40 }), Q('district', 'text', 'District', { max: 40 }), Q('block', 'text', 'Block', { max: 40 }), Q('village', 'text', 'Village', { max: 40 })),
      pg('read', Q('pre', 'pre', `${n} answered this alone. Is it still right?`, { hint: 'Read each line aloud. Tap a line to correct it.' })),
    ] },
    { id: 'project', t: 'Project KYC', p: [
      pg('do', Q('respondent', 'pick', 'Who is answering you?', { o: [['farmer', f.who], ['family', 'Family member'], ['manager', 'Farm manager'], ['other', 'Another person']] })),
      helper && pg('ask', Q('resp_name', 'text', 'Name of this person', { bad: long, ex: 'Anil ' + f.who.slice(f.who.indexOf(' ') + 1) }), Q('resp_phone', 'phone', 'Mobile number of this person', { bad: tel, ex: '5500000002' })),
      ...(helper ? ident('resp_', r) : ident('', n)),
      pg('read', Q('carbon_note', 'note', 'About the AWD project', { l: ['You are joining an AWD project. AWD means: the paddy field dries a little before you give water again.', 'This saves water. It also reduces methane, a gas that warms the earth.', 'The saved gas is measured and checked. It can then be sold as carbon credits, and you get a part of the money.', 'The amount of money is not fixed. It is paid only after the check and the sale.'] }), Q('understood', 'yes', `Did ${r} understand this?`, { bad: must('yes', 'Explain it again before you go on.') })),
      pg('ask', Q('project_land', 'count', `How many acres does ${n} want to put in the project?`, { hint: `${n} grows paddy on ${ac(f.acres)}.`, unit: 'acres', from: f.acres })),
      pg('read', Q('consent_note', 'note', 'The consent', { l: ['We ask about you, your farm and your crops, and we mark your field on a map.', 'During the season our team visits the field and measures the water.', 'We use this information only for the project. Your name and your ID are kept private.', 'The programme is completely voluntary.'] }), Q('consent', 'yes', `Does ${r} agree?`)),
      !yes && pg('ask', Q('refusal_reason', 'pick', `Why does ${r} not agree?`, { o: opts('not_interested=Does not want to join|family=Will ask the family first|data_worry=Does not want to share details|trust=Needs more information|other=Another reason') })),
      yes && pg('ask', Q('data_sharing', 'yes', 'An independent auditor checks the project. May the auditor see the records of the farm?', { bad: must('yes', 'Without this permission the farm cannot join the project.') })),
      yes && pg('give', Q('agree_steps', 'many', 'Read each point and tick it', { hint: `If ${r} cannot read, read each point aloud.`, all: true, o: opts('awd=I will do AWD on this farm|pipes=AWD pipes may be put in my field|visits=The team may visit, measure and take photos|training=I will take the AWD training|credits=The carbon credits of this land go to the project|one_project=This land will not join another carbon project'), bad: (v) => (many(v).length > 5 ? '' : 'All points must be ticked. Without them the farm cannot join.') })),
      yes && pg('give', Q('agreement_note', 'note', 'The agreement', { l: ['This agreement is between you and ____________ (project developer).', '1. I join by my own choice and do AWD on the land in this form.', '2. AWD pipes, visits, measuring and photos are allowed on this land.', '3. The carbon credits of this land go to the project developer. The land joins no other carbon project.', '4. The project developer gives training and help, and pays me the agreed part of the money.', '5. What I have written here is true.'] }), Q('agree_sign', 'sign', `${r} signs here`)),
    ].filter(Boolean) },
    { id: 'farm', t: 'Farmer and farm KYC', p: [
      pg('ask', Q('gender', 'pick', `Is ${n} a man or a woman?`, { o: opts('m=Man|f=Woman|o=Other') }), Q('age', 'count', `How old is ${n}?`, { unit: 'years', from: 40, by: 1, bad: (v) => (dbl(v) >= 18 && dbl(v) <= 100 ? '' : 'The age must be from 18 to 100.') })),
      ...(helper ? ident('', n) : []),
      pg('ask', Q('bank_holder', 'text', 'Name on the bank account', { hint: 'The project money comes to this account.', bad: long, ex: f.who }), Q('bank_account', 'text', 'Bank account number', { max: 20, digits: true, bad: (v) => (/^\d{6,20}$/.test(v) ? '' : 'Write only the numbers of the account.'), ex: '000000001234' }), Q('bank_ifsc', 'text', 'IFSC code', { hint: 'It is in the passbook.', max: 11, bad: (v) => (/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(v) ? '' : 'An IFSC code has 11 letters and numbers. The fifth is 0.'), ex: 'DEMO0001234' })),
      pg('do', Q('bank_photo', 'photo', 'Take a photo of the passbook', { what: 'Passbook' })),
      pg('ask', Q('parcel_acres', 'count', 'How many acres is this land in all?', { hint: `In the project: ${ac(land)}`, unit: 'acres', from: land, bad: (v) => (dbl(v) >= dbl(a.project_land) ? '' : 'This is less than the land in the project.') })),
      pg('do', Q('map', 'map', `Mark the field with ${n}`, { hint: 'Walk around it together, or tap the corners on the map.' })),
      pg('ask', Q('land_holder', 'pick', 'Whose land is it?', { o: [['owner', `${n}\u2019s own land`], ['family', 'Family land, in another name'], ['tenant', 'Rented or shared land'], ['mixed', 'Some own, some rented']] })),
      rent && pg('ask', Q('landowner_name', 'text', 'Name of the land owner', { bad: long, ex: 'Hari Mishra' }), Q('landowner_phone', 'phone', 'Mobile number of the land owner', { bad: tel, ex: '5500000003' })),
      (holder === 'tenant' || holder === 'mixed') && pg('ask', Q('lease_season', 'yes', `Will ${n} farm this land for the whole season?`)),
      rent && pg('ask', Q('carbon_to', 'pick', 'Who gets the project money?', { o: [['farmer', n], ['owner', 'The land owner'], ['shared', 'Both']] })),
      rent && pg('read', Q('noc_note', 'note', 'Letter of the land owner (NOC)', { l: ['I own this land. This land may join the AWD project.', 'AWD pipes and visits of the team are allowed on it.', 'The project money is paid as written in this form. I will not ask for anything more.'] }), Q('noc_agrees', 'pick', 'Does the land owner agree?', { o: opts('yes=Yes|no=No|later=Not asked yet') })),
      rent && a.noc_agrees === 'yes' && pg('give', Q('noc_sign', 'sign', 'The land owner signs here')),
      pg('ask', Q('land_record_type', 'list', 'Name of the land record', { o: opts('khatian=Khatian (Record of Rights)|patta=Patta or Chitta|khatauni=Khatauni|khasra=Khasra Girdawari|jamabandi=Jamabandi (Fard)|satbara=7/12 extract (Satbara)|rtc=RTC (Pahani)|adangal=Adangal or 1-B|registry=Registry (sale deed)|other=Other') }), Q('land_record_no', 'text', 'Number of the land record', { hint: 'Khasra, khata, khewat or plot number', max: 60, ex: '214/3' }), Q('land_record_name', 'text', 'Whose name is on it?', { bad: long, ex: f.who })),
      pg('do', Q('land_record_photo', 'photo', 'Take a photo of the land record', { what: 'Land record', tall: true })),
    ].filter(Boolean) },
    { id: 'awd', t: 'AWD training', p: [
      pg('do', Q('lesson', 'many', `Show ${n} these on the field`, { all: true, o: opts('pipe=Where the pipe goes and how deep|ruler=How to read the ruler in the pipe|dry=When the field may dry|wet=When it must have water: at flowering'), bad: (v) => (many(v).length > 3 ? '' : 'Show every point.') })),
      pg('ask', Q('quiz', 'pick', `Ask ${n}: when do you give water again?`, { hint: 'The ruler stands in the pipe. The soil is at 15.', o: [['15', 'When the ruler says 15'], ['10', 'When the ruler says 10'], ['5', 'When the ruler says 5']], bad: must('5', 'Explain it again: water again when the ruler says 5. The water is then 10 cm below the soil.') })),
    ] },
    { id: 'five', t: 'Crops of the last 5 years', p: [1, 2, 3, 4, 5].flatMap((i) => ['k', 'r', 'z'].map((s) => season(YEAR - i, s))).map((s) => pg('ask', Q('crops_' + s.id, 'crops', `${s.t}: which crops did ${n} grow?`, { s }))) },
    { id: 'last', t: 'Last year', p: each(crops(YEAR - 1, 'last_', false), (s, k) => Q(k, 'crops', `${s.t}: which crops did ${n} grow?`, { s, copy: 'crops_' + s.id }), (s, c) => {
      const d = `last_${s.id}_${c}`, head = () => Q('', 'head', `${cropName(c)}, ${s.t}`)
      return [
        pg('ask', head(), Q(d + '_sown', 'date', `When did ${n} sow?`, { s, m: 0 }), rice(c) && Q(d + '_planted', 'date', `When did ${n} transplant?`, { s, m: 1, after: d + '_sown' }), Q(d + '_cut', 'date', `When did ${n} harvest?`, { s, m: 4, after: d + (rice(c) ? '_planted' : '_sown') }), Q(d + '_yield', 'count', 'Harvest from one acre', { hint: '1 quintal is 100 kg. An estimate is enough.', unit: 'quintal per acre', from: 18, by: 1, bad: (v) => (!rice(c) || dbl(v) <= 60 ? '' : 'This is too much. Please correct it.') })),
        pg('ask', head(), Q(d + '_food', 'food', `Which fertilisers did ${n} give?`, { c })),
      ]
    }) },
    { id: 'coming', t: 'Coming year', free: true, p: each(crops(YEAR, 'crops_', true), (s, k) => Q(k, 'crops', `${s.t}: which crops will ${n} grow?`, { hint: 'Fill in only what is known today.', s, free: true }), (s, c) => {
      const d = `plan_${s.id}_${c}`, head = () => Q('', 'head', `${cropName(c)}, ${s.t}`)
      return [
        pg('ask', head(), Q(d + '_planted', 'date', rice(c) ? `When will ${n} transplant?` : `When will ${n} sow?`, { s, m: 1, free: true }), rice(c) && Q(d + '_flower', 'date', 'When will it flower?', { s, m: 3, free: true, after: d + '_planted' }), Q(d + '_cut', 'date', `When will ${n} harvest?`, { s, m: 4, free: true, after: d + '_planted' })),
        pg('ask', head(), Q(d + '_food', 'food', `Which fertilisers will ${n} give?`, { c, free: true }), Q(d + '_yield', 'count', 'Expected harvest from one acre', { unit: 'quintal per acre', from: 18, by: 1, free: true })),
      ]
    }) },
  ]
  return yes ? l : l.slice(0, 2)
}

/** An example answer, only for the button "For demo". */
export function sample(x, f) {
  const a = f.a
  switch (x.k) {
    case 'yes': return 'yes'
    case 'pick': case 'list': return x.id === 'quiz' ? '5' : x.o[0][0]
    case 'many': return x.o.map((o) => o[0])
    case 'text': case 'phone': return x.ex ?? PLACE[x.id] ?? f.who
    case 'count': return x.from
    case 'photo': case 'place': case 'sign': case 'pre': return 'ok'
    case 'date': { const s = x.s, [y, m] = s.s === 'k' ? [s.y, 6] : s.s === 'r' ? [s.y - 1, 11] : [s.y, 3], q = m - 1 + x.m; return `${y + Math.floor(q / 12)}-${String((q % 12) + 1).padStart(2, '0')}-12` }
    case 'map': return f.poly
    case 'crops': { const c = { k: 'paddy', r: 'wheat' }[x.s.s] ?? 'fallow'; if (c !== 'fallow') { a[`${x.id}_a_${c}`] = f.acres; a[`${x.id}_v_${c}`] = c === 'paddy' ? 'PR 126' : 'HD 3086' } return [c] }
    case 'food': a[`${x.id}_n_urea`] = 2; a[`${x.id}_kg_urea`] = 45; return ['urea']
  }
  return null
}
/** What is wrong with an answer, or nothing. */
export function wrong(x, a) {
  if (!x.asks) return ''
  const v = a[x.id]
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return x.free ? '' : { photo: 'Take the photo first.', sign: 'The signature is missing.', map: 'Mark all corners of the field.' }[x.k] ?? 'Answer this first.'
  if (x.k === 'photo' && x.cover && a[x.id + '_cover'] !== 1) return 'Cover the first 8 numbers.'
  if (x.k === 'map' && many(v).length < 3) return 'Mark all corners of the field.'
  if (x.k === 'crops' && !x.free && grown(a, x.id).some((c) => dbl(a[`${x.id}_a_${c}`]) <= 0)) return 'Write the acres of each crop.'
  if (x.k === 'food' && !x.free && many(v).some((c) => c !== 'none' && dbl(a[`${x.id}_n_${c}`]) <= 0)) return 'Write the number of bags.'
  if (x.k === 'date' && x.after && a[x.after] && v <= a[x.after]) return 'This date must be later than the date before it.'
  return x.bad?.(v) ?? ''
}
/** The first page of a part that is not complete, or -1. */
export const open1 = (f, s) => s.p.findIndex((p, i) => p.qs.some((x) => wrong(x, f.a) !== '') || (s.free && (f.seen[s.id] ?? 0) <= i))
export const ready = (f, s) => open1(f, s) < 0
export function fill(f, p) {
  p.qs.forEach((x) => {
    if (wrong(x, f.a) === '' && !(x.free && f.a[x.id] == null)) return
    const v = x.asks ? sample(x, f) : null
    if (v != null) f.a[x.id] = v
    if (x.cover) f.a[x.id + '_cover'] = 1
    if (x.k === 'place') Object.assign(f.a, PLACE)
  })
}
/** The demo button: every answer of every part. */
export function fillAll(f) { for (let i = 0; i < 4; i++) sections(f).forEach((s) => { s.p.forEach((p) => fill(f, p)); f.seen[s.id] = s.p.length }) }
