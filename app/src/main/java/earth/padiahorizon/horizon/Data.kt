package earth.padiahorizon.horizon

import java.io.DataInputStream
import java.util.*
import kotlin.math.*

/* The example day of the design: real places and roads, example farmers and numbers. No Android in this file, so it can be tested on a computer. */
class Leg(val m: Double, val s: Double); class Turn(val at: Double, val how: String)
class Place(val poly: List<At>, val ac: Double, val c: At, val road: At, val call: Boolean)
class Home(val at: At, val m: Double, val s: Double, val line: List<At>, val turns: List<Turn>)
class Walker(val v: String, val line: List<At>, val stops: IntArray)

object Route {
    lateinit var start: At; lateinit var first: List<At>; lateinit var legs: List<Leg>; lateinit var plots: List<Place>; lateinit var homes: List<Home>; lateinit var fields: List<Place>; lateinit var net: List<List<At>>
    lateinit var order: IntArray; lateinit var line: List<At>; lateinit var walkers: List<Walker>; lateinit var more: List<Place>
    lateinit var cum: DoubleArray; lateinit var pos: DoubleArray; var len = 0.0; var time = 0.0
    fun read(d: DataInputStream) { fun p() = doubleArrayOf(d.readInt() / 1e6, d.readInt() / 1e6)
        fun <X> l(f: () -> X) = List(d.readInt()) { f() }
        fun pts() = l { p() }
        fun num() = d.readDouble()
        start = p(); first = pts(); legs = l { Leg(num(), num()) }; plots = l { Place(pts(), num(), p(), p(), d.readInt() == 1) }; homes = l { Home(p(), num(), num(), pts(), l { Turn(num(), d.readUTF()) }) }; fields = l { Place(pts(), num(), p(), p(), false) }; net = l { pts() }
        order = l { d.readInt() }.toIntArray(); val at = l { num() }; line = pts(); val m = num(); walkers = l { Walker(d.readUTF(), pts(), l { d.readInt() }.toIntArray()) }; more = l { val a = pts(); val b = num(); val c = p(); Place(a, b, c, c, false) }
        cum = cumOf(line); len = cum.last(); time = legs.sumOf { it.s } * len / cumOf(first).last(); pos = DoubleArray(at.size) { at[it] / m * len } }
}
fun cumOf(l: List<At>): DoubleArray { val c = DoubleArray(l.size); for (i in 1 until l.size) c[i] = c[i - 1] + dist(l[i - 1], l[i]); return c }
fun spotOn(l: List<At>, c: DoubleArray, at: Double): At { val d = at.coerceIn(0.0, c.last()); var i = Arrays.binarySearch(c, d); if (i < 0) i = -i - 1; while (i > 0 && c[i - 1] >= d) i--; if (i < 1) return l[0]; val u = (d - c[i - 1]) / max(1e-6, c[i] - c[i - 1]); return doubleArrayOf(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * u, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * u) }
fun cut(a: Double, b: Double): List<At> { val o = ArrayList<At>(); o += spotOn(Route.line, Route.cum, a); Route.line.forEachIndexed { i, p -> if (Route.cum[i] > a && Route.cum[i] < b) o += p }; o += spotOn(Route.line, Route.cum, b); return o }

/** The roads as a net, for the shortest way. */
object Net {
    private val ids = HashMap<Long, Int>(); private val at = ArrayList<At>(); private val to = ArrayList<HashMap<Int, Double>>(); private var made = false
    private fun key(a: At) = (a[0] * 1e5).roundToLong() * 100_000_000L + (a[1] * 1e5).roundToLong()
    private fun id(a: At) = ids.getOrPut(key(a)) { at += a; to += HashMap(); at.size - 1 }
    private fun join(a: At, b: At) { val i = id(a); val j = id(b); if (i != j) { val d = dist(a, b); to[i][j] = d; to[j][i] = d } }
    @Synchronized fun make() { if (made) return; for (w in listOf(Route.first) + Route.net) for (i in 1 until w.size) join(w[i - 1], w[i])
        // a stop in the middle of a road is joined to both ends of that piece of road
        for (q in listOf(Route.start) + Route.plots.map { it.road } + Route.fields.map { it.road }) { var b = 9.0; var s0: At? = null; var e0: At? = null; val k = cos(q[0] * RAD)
            for (w in Route.net) for (i in 1 until w.size) { val s = w[i - 1]; val e = w[i]; val dx = (e[1] - s[1]) * k; val dy = e[0] - s[0]; val n = dx * dx + dy * dy; val u = (((q[1] - s[1]) * k * dx + (q[0] - s[0]) * dy) / (if (n == 0.0) 1.0 else n)).coerceIn(0.0, 1.0); val d = dist(q, doubleArrayOf(s[0] + dy * u, s[1] + (e[1] - s[1]) * u)); if (d < b) { b = d; s0 = s; e0 = e } }
            if (s0 != null) { join(q, s0); join(q, e0!!) } }; made = true }
    private fun near(a: At): Int { var b = 0; var m = 1e9; for (i in at.indices) { val d = dist(at[i], a); if (d < m) { m = d; b = i } }; return b }
    fun shortest(a: At, b: At): List<At> { make(); val s = near(a); val e = near(b); val d = DoubleArray(at.size) { 1e9 }; val from = IntArray(at.size) { -1 }; val done = BooleanArray(at.size); d[s] = 0.0; val q = PriorityQueue<Pair<Double, Int>>(compareBy { it.first }); q += 0.0 to s
        while (q.isNotEmpty()) { val (m, k) = q.poll()!!; if (done[k]) continue; if (k == e) break; done[k] = true; for ((n, w) in to[k]) if (m + w < d[n]) { d[n] = m + w; from[n] = k; q += d[n] to n } }
        val l = ArrayList<At>(); var k = e; while (k >= 0) { l += at[k]; k = from[k] }; l.reverse(); return l }
    fun turns(l: List<At>): List<Turn> { val c = cumOf(l); val o = ArrayList<Turn>(); fun b(i: Int) = atan2((l[i + 1][1] - l[i][1]) * cos(l[i][0] * RAD), l[i + 1][0] - l[i][0]) / RAD
        for (i in 1 until l.size - 1) { if (to[ids.getValue(key(l[i]))].size < 3) continue; val t = (b(i) - b(i - 1) + 540) % 360 - 180; val a = abs(t); if (a > 30) o += Turn(c[i], if (a > 165) "uturn" else (if (a > 115) "sharp " else if (a < 50) "slight " else "") + if (t > 0) "right" else "left") }; return o }
}

/* ---------- words and numbers ---------- */
const val AGENT = "Field agent 007"; const val PROJECT = "AWD Janheri"; const val VILLAGE = "Janheri"; const val STATE = "Punjab"
val PLACE = mapOf("state" to STATE, "district" to "Patiala", "block" to "Sanaur", "village" to VILLAGE)
fun num(n: Number): String { val d = n.toDouble(); return if (d == floor(d)) d.toLong().toString() else ((d * 100).roundToLong() / 100.0).toString() }
fun fix1(d: Double) = String.format(Locale.US, "%.1f", d)
fun nf(n: Int): String = String.format(Locale.UK, "%,d", n)
fun ac(n: Number) = "${num(n)} ${if (n.toDouble() == 1.0) "acre" else "acres"}"
fun km(m: Double) = if (m < 950) "${(m / 10).roundToInt() * 10} m" else if (m < 9500) "${fix1(m / 1000)} km" else "${(m / 1000).roundToInt()} km"
fun mins(s: Double) = if (s < 3570) "${max(1, (s / 60).roundToInt())} min" else "${(s / 3600).toInt()} h ${"%02d".format((s % 3600 / 600).roundToInt() * 10 % 60)} min"
fun clock(m: Double) = "%02d:%02d".format((m / 60).toInt() % 24, (m % 60).toInt()); fun clock(m: Int) = clock(m.toDouble())
fun cmt(n: Number): String { val d = n.toDouble(); return if (d > 0) "+${num(d)} cm" else if (d < 0) "\u2212${num(-d)} cm" else "0 cm" }
fun kindOf(n: Int) = if (n < 0) "Dry down reading" else if (n > 0) "After irrigating reading" else "At soil level"
fun level(n: Int) = if (n < 0) "${-n} cm below the ground" else if (n > 0) "$n cm above the ground" else "exactly at the ground"
fun deg(v: Double, p: String, n: String) = String.format(Locale.US, "%.5f\u00b0 %s", abs(v), if (v < 0) n else p)
private val MONTHS_ = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")
private fun cal(back: Int) = GregorianCalendar(2026, 7, 10).apply { add(Calendar.DATE, -back) }
/** 10 Aug 2026 */
fun day(back: Int = 0) = cal(back).let { "${it[Calendar.DATE]} ${MONTHS_[it[Calendar.MONTH]].take(3)} ${it[Calendar.YEAR]}" }
fun dayShort(back: Double) = cal(floor(back + .5).toInt()).let { "${it[Calendar.DATE]} ${MONTHS_[it[Calendar.MONTH]].take(3)}" }
fun dayLong(back: Int) = cal(back).let { "${it[Calendar.DATE]} ${MONTHS_[it[Calendar.MONTH]]}" }
fun today() = "Monday 10 August"
fun hello() = (S.clock / 60).let { if (it < 12) "Good morning." else if (it < 17) "Good afternoon." else "Good evening." }
fun phone(p: String) = "${p.take(5)} ${p.drop(5)}"

/* ---------- farmers and fields ---------- */
class Shot(val img: String, val clock: Double, val days: Int, var cm: Int?, var sent: Boolean = true)
/** One task: a field with a pipe, or a farmer who wants to join (home). */
class Task(val n: Int, val home: Boolean, val code: String, val who: String, var phone: String, val poly: List<At>, val c: At, val road: At, val ac: Double) {
    val first = who.substringBefore(' '); var type = if (home) "enroll" else "reg"; var state = ""; var why = ""; var problem: String? = null; var fix: String? = null; var how = ""; var call = false
    lateinit var at: At; var next = "dry"; var guess = 0; lateinit var last: Shot; var shot: Shot? = null; var solved: String? = null
    var house: Home? = null; val pre = HashMap<String, Any>(); val a = HashMap<String, Any?>(); val pos = HashMap<String, Int>(); val seen = HashMap<String, Int>()
    val acres get() = (pre["acres"] as Number).toDouble()
}
private fun names(a: String, b: String): List<String> { val s = b.split(' '); return a.split(' ').mapIndexed { i, x -> x + ' ' + s[i % s.size] } }
private val FN = names("Ramandeep Simran Jasbir Kulwant Bikram Navjot Gurmeet Parveen Inderjit Rupinder", "Singh Kaur Singh Kaur Gill Kaur Sandhu Kaur Singh Brar")
val PN = names("Gurpreet Harpreet Baljit Manjit Sukhdev Kuldeep Amrik Jaswant Paramjit Ranjit Balwinder Surinder Karamjit Davinder Satnam Jagtar Lakhwinder Rajinder Avtar Mohinder Hardeep Nirmal Gurdev Tarsem Charanjit Harbans Sarabjit Malkit Joginder Darshan", "Singh Kaur Singh Singh Sidhu Kaur Dhillon")
private val HELP = mapOf(21 to "The pipe is broken.", 25 to "The water does not go down.", 28 to "Does not know when to irrigate.")
private fun inside(poly: List<At>, to: At, c: At): At { var u = .3; val m = min(1.0, 40 / max(1.0, dist(c, to))); while (true) { val q = doubleArrayOf(c[0] + (to[0] - c[0]) * m * u, c[1] + (to[1] - c[1]) * m * u); u *= .8; if (hit(poly, q) || u <= .01) return q } }
private fun mkPlots(): List<Task> { val l = Route.plots.mapIndexed { i, p -> val n = i + 1; val wet = !p.call && i % 13 < 8; val dry = intArrayOf(-10, -11, -10, -12, -13)[i % 5]
        Task(n, false, "PB-" + (n * 7 % 31 + 100), PN[i], "55000%05d".format(20011 * n % 100000), p.poly, p.c, p.road, p.ac).apply { call = p.call; type = if (p.call) "call" else if (n in HELP) "help" else "reg"; problem = HELP[n]; at = inside(p.poly, p.road, p.c); next = if (p.call || !wet) "dry" else "wet"
            guess = if (p.call) (if (i == 3) -6 else dry) else if (wet) 3 + i % 3 else -4 - i % 3; last = Shot(if (wet) "dry${i % 2 + 1}" else "wet${i % 2 + 1}", 425.0 + i * 17, if (p.call) 4 + i % 3 else 4, if (wet) dry else 4 + i % 2) } }
    val reg = l.filter { it.type == "reg" }; reg[2].apply { type = "fix"; fix = "The number does not fit the photo."; how = "Read the pipe again and take a new photo." }; reg[6].apply { type = "fix"; fix = "The photo is not clear."; how = "Take a new photo. The number at the water must be easy to read." }; return l }

/** Everything that can change while the app is open. Nothing is saved. */
object S {
    var role = ""; var user = ""; var drop = false; var way = false; var pos = 0.0; var clock = 400.0; var firstShot: Double? = null; var net = true; var agent = AGENT; var goal = ""; var tour = false; var map = false; var at: At? = null; var pick: Task? = null; var only: String? = null
    var rule = 0; var les = 0; var quiz: String? = null; val open = HashSet<String>(); var farmers = listOf<Task>(); var pipes = listOf<Task>(); lateinit var fixer: Task
    var ct = 680; var recs: ArrayList<Rec>? = null; var lt = "raw"; var la: Int? = null; var ln = 24; var pf: Fld? = null; var fk: String? = null; var fp = "season"; var dot: Int? = null; var rk = "enroll"; var rp = "quarter"; var bar: Pair<String, Int>? = null
    fun reset() { role = ""; user = ""; drop = false; way = false; pos = 0.0; clock = 400.0; firstShot = null; net = true; agent = AGENT; goal = ""; tour = false; map = false; at = null; pick = null; only = null; rule = 0; les = 0; quiz = null; open.clear(); ct = 680; recs = null; lt = "raw"; la = null; ln = 24; pf = null; fk = null; fp = "season"; dot = null; rk = "enroll"; rp = "quarter"; bar = null
        val l = FN.mapIndexed { i, name -> val f = Route.fields[i]; val a = (f.ac * 2).roundToInt() / 2.0; Task(31 + i, true, "PB-" + (201 + i * 7 % 10 * 3), name, if (i == 9) "5500012008" else "55000%05d".format(10007 * (i + 3) % 100000), f.poly, f.c, f.road, a).apply { house = Route.homes[i]; at = f.c; pre += mapOf("acres" to a, "water" to if (i % 4 > 0) "pump" else "canal", "years" to "all", "before" to "farm", "other" to "free", "did_awd" to "no", "plant" to if (i % 3 > 0) "hand" else "mach") } }
        farmers = l.dropLast(1); fixer = l.last().apply { fix = "The phone number has only 9 digits." }; pipes = mkPlots() }
}
val T_ = mapOf("call" to Pair("Monitoring on demand", "On demand"), "reg" to Pair("Scheduled reading", "Scheduled"), "help" to Pair("Help a farmer", "Help"), "fix" to Pair("Corrections", "Correct"), "enroll" to Pair("Enrollment", "Enroll"), "done" to Pair("Done", "Done"), "bad" to Pair("Not possible", "Not possible"))
val KINDS = listOf("help", "fix", "call", "reg", "enroll")
fun typeOf(p: Task) = if (p.home) (if (p.state == "done") "done" else if (p.state == "no") "bad" else if (p.fix != null) "fix" else "enroll") else if (p.state == "done") "done" else if (p.state == "wrong") "bad" else p.type
fun isOpen(x: Task) = if (x.home) x.state != "done" && x.state != "no" else x.state == ""
fun open3(k: String) = S.pipes.filter { it.state == "" && it.type == k }
fun isMon(p: Task) = p.call || p.type == "reg"
fun left() = S.pipes.filter { it.state == "" }; fun mon() = left().filter(::isMon); fun toDo() = S.farmers.count(::isOpen); fun fixN() = open3("fix").size + if (S.fixer.state != "") 0 else 1
fun count(k: String) = if (k == "enroll") toDo() else if (k == "fix") fixN() else open3(k).size
fun listOfKind(k: String) = if (k == "enroll") S.farmers.filter(::isOpen) else if (k == "fix") open3("fix") + (if (S.fixer.state != "") listOf() else listOf(S.fixer)) else open3(k)
fun all() = S.pipes + S.farmers + S.fixer
fun inOrder(l: List<Task>) = l.sortedBy { Route.order.indexOf(it.n) }
fun todo() = inOrder(all().filter { isOpen(it) && it.state != "again" })
fun rest(p: Task) = if (S.tour) todo() else if (isMon(p)) inOrder(mon()) else if (p.fix != null) listOfKind("fix") else open3(p.type)
fun progress() { val p = todo().firstOrNull(); S.pos = if (p != null) Route.pos[Route.order.indexOf(p.n)] else Route.len }
fun modN(k: String) = when (k) { "daily" -> left().size + toDo() + if (S.fixer.state != "") 0 else 1; "monitor" -> mon().size; "enroll" -> count("enroll"); "helps" -> count("help"); "fix" -> count("fix"); else -> 0 }
fun farmState(f: Task) = when (f.state) { "done" -> "Enrolled"; "no" -> "Not joining"; "again" -> "Come again"; "started" -> "Started"; else -> "" }
fun lastText(p: Task) = if (p.last.cm!! < 0) "before irrigating" else "after irrigating"
fun lastOf(p: Task) = if (p.state == "done") "Today ${cmt(p.shot!!.cm!!)}" else if (p.state != "") p.why else "${cmt(p.last.cm!!)}, ${p.last.days} days ago"
fun sayOf(x: Task) = if (x.home) farmState(x).ifEmpty { x.fix ?: "Wants to join" } else if (x.state != "") lastOf(x) else x.problem ?: x.fix ?: if (x.call) "Wants to irrigate today" else "Scheduled reading"
fun verdict(p: Task): Triple<String, String, String> { val n = p.shot!!.cm!!; return if (n <= -15) Triple("The pipe is empty", "${p.first} must irrigate today.", "gold") else if (n <= -10) Triple("Dry enough", "${p.first} can irrigate now.", "mint") else if (n < 0) (if (p.call) Triple("Not dry enough yet", "Tell ${p.first} to wait until \u221210 cm and to call again.", "gold") else Triple("Not dry enough yet", "The field is still drying. Next visit in 3 to 4 days.", "mint")) else if (n == 0) Triple("Water at the ground", "The field is still drying.", "mint") else if (n <= 5) Triple("The field is filled", "Not more than 5 cm. Good.", "mint") else Triple("Too much water", "5 cm above the ground is enough.", "gold") }
fun shoot(p: Task): Shot { if (S.firstShot == null) S.firstShot = S.clock; return Shot((if (p.next == "dry") "dry" else "wet") + (p.n % 2 + 1), S.clock, 0, null, false).also { p.shot = it } }
fun shots() = S.pipes.filter { it.shot != null && it.state == "done" }
fun finishAll() { S.pipes.forEach { p -> if (p.state == "") { S.clock += min(20.0, Route.legs[p.n - 1].s / 60) + 4; shoot(p).apply { cm = p.guess; sent = S.net }; p.state = "done" } }; S.fixer.state = "done"; S.at = S.pipes[29].road; progress(); S.way = true }

/** The way to one place, as the page "way" shows it. */
class Way(val line: List<At>, val turns: List<Turn>, val m: Double, val s: Double, val to: At, val poly: List<At>?, val title: String, val sub: String, val near: String, val no: (() -> Unit)?, val done: () -> Unit) { var u = if (m < 25) 1.0 else 0.0; val cum = cumOf(line); val len get() = cum.last(); var dir = -PI / 2; fun at(u: Double) = spotOn(line, cum, u * len) }
fun wayText(w: Way, u: Double): Triple<String, String, String> { if (u >= 1) return Triple("", "You have arrived", "The ${w.near} is at the red pin."); val d = u * w.m; val t = w.turns.firstOrNull { it.at > d + 4 }; return if (t != null) Triple(t.how, km(max(10.0, t.at - d)), if (t.how == "straight") "Go straight on" else if (t.how == "uturn") "Turn around" else "Turn ${t.how}") else Triple("straight", km(max(10.0, w.m - d)), "Straight to the " + if (w.near == "home") "home" else "field") }

/* ---------- the whole project: 10 field agents ---------- */
class Stop(val at: At, val k: String, val d: Double)
class Agent(val i: Int, val own: Boolean, val v: String, val line: List<At>, val cum: DoubleArray, val pts: List<Stop>) { val id = "Field agent %03d".format(i + 1); val m = cum.last(); val start = 420 + i % 4 * 10; val size = pts.size; val end = ((start + m / 1000 * 2.2 + size * 12) / 10).roundToInt() * 10; fun cnt(k: String) = pts.count { it.k == k } }
private fun mixOf(n: Int, i: Int): List<String> { val h = intArrayOf(1, 2, 0, 1, 2, 0, 3, 1, 0)[i]; val f = intArrayOf(1, 0, 2, 1, 1, 0, 0, 2, 1)[i]; val e = intArrayOf(6, 7, 5, 6, 7, 5, 4, 6, 6)[i]; val r = ((n - h - f - e) * .4).roundToInt(); val c = n - h - f - e - r; val o = ArrayList<String>(); repeat(h) { o += "help" }
    val q = ArrayList(List(c) { "call" } + List(r) { "reg" } + List(e) { "enroll" } + List(f) { "fix" }); var k = 0; while (q.isNotEmpty()) { o += q.removeAt((k * 7 + i * 3) % q.size); k++ }; return o }
val AGENTS: List<Agent> by lazy { val w = Route.walkers; List(10) { i -> if (i == 6) Agent(i, true, VILLAGE, Route.line, Route.cum, Route.order.mapIndexed { j, n -> val x = all().first { it.n == n }; Stop(x.c, if (x.home) (if (x.fix != null) "fix" else "enroll") else x.type, Route.pos[j]) }) else { val a = w[if (i > 6) i - 1 else i]; val ks = mixOf(a.stops.size, if (i > 6) i - 1 else i); val c = cumOf(a.line); Agent(i, false, a.v, a.line, c, a.stops.mapIndexed { j, s -> Stop(a.line[s], ks[j], c[s]) }) } } }
fun isClient() = S.role == "client"
fun nowT(): Double = if (isClient()) S.ct.toDouble() else S.clock
fun live7(a: Agent) = a.own && !isClient()
fun prog(a: Agent) = ((nowT() - a.start) / (a.end - a.start) * a.size).coerceIn(0.0, a.size.toDouble())
fun doneOf(a: Agent) = if (live7(a)) all().count { !isOpen(it) } else floor(prog(a) + 1e-6).toInt()
fun placeOf(a: Agent): At { if (live7(a)) return S.at ?: Route.start; val p = prog(a); val j = floor(p).toInt(); val d0 = if (j > 0) a.pts[j - 1].d else 0.0; val d1 = a.pts[min(j, a.size - 1)].d; return spotOn(a.line, a.cum, if (j >= a.size) a.m else d0 + (d1 - d0) * min(1.0, (p - j) * 2.2)) }
fun doing(a: Agent): String { val d = doneOf(a); if (d >= a.size) return "Finished for today"; if (nowT() < a.start && !live7(a)) return "Starts at ${clock(a.start)}"; return when (if (live7(a)) todo().firstOrNull()?.let(::typeOf) ?: "enroll" else a.pts[d].k) { "help" -> "Helps a farmer now"; "call" -> "Measures before irrigating now"; "reg" -> "Takes a scheduled reading now"; "enroll" -> "Enrolls a farmer now"; else -> "Corrects a reading now" } }
fun total(k: String? = null) = AGENTS.sumOf { if (k != null) it.cnt(k) else it.size }
fun needs(a: Agent): List<Triple<String, String, String>> { val h = a.cnt("help"); val e = a.cnt("enroll"); return listOfNotNull(Triple("scooter", "${(a.m / 1000).roundToInt()} km", "to drive"), Triple("ruler", "1 ruler", "for the readings"), if (h > 0) Triple("pipe", "$h spare ${if (h > 1) "pipes" else "pipe"}", "for the farmers who need help") else null, if (e > 0) Triple("read", "$e agreements", "to sign with new farmers") else null) }

/* ---------- live data ---------- */
private val FLAGS = listOf("The number does not fit the photo." to "The field agent reads the photo again and corrects the number.", "The photo is not clear." to "The field agent goes back and takes a new photo.", "The photo was taken 60 m away from the pipe." to "The field agent goes back to the right pipe.", "Irrigated without a dry down reading before." to "The team asks the farmer and the field agent.")
class Rec(val a: Agent, val j: Int, val t: Int) { val at = a.pts[j].at; private val z = a.i * 31 + j * 7; private val bad = (a.i * 5 + j * 3) % 17 == 5; private val w = if (bad) (a.i + j) % 4 else 0; private val dry = !(bad && w == 3) && (a.pts[j].k == "call" || a.pts[j].k == "help" || z % 3 == 0)
    val ok = if (bad && w == 3) 4 else if (dry) -10 - z % 4 else if (z % 3 == 1) 3 + z % 3 else -4 - z % 4; val cm = if (bad && w == 0) ok + 5 else ok; val code = "PB-" + ((a.i + 3) * 100 + j * 3 + 1); val img = (if (ok > 0) "wet" else "dry") + (z % 2 + 1); val flag = if (bad) FLAGS[w] else null; val fixT = if (bad && (a.i + j) % 3 > 0) t + 74 else 0; val blur = bad && w == 1; val id = a.i * 1000 + j }
fun recs(): ArrayList<Rec> = S.recs ?: ArrayList(AGENTS.flatMap { a -> (0 until floor(prog(a)).toInt()).filter { a.pts[it].k != "enroll" }.map { j -> Rec(a, j, floor(a.start + (j + 1.0) * (a.end - a.start) / a.size + .5).toInt()) } }.sortedByDescending { it.t }).also { S.recs = it }
/** One minute later: the readings that came in. */
fun liveStep(): Boolean { recs(); S.ct++; val have = S.recs!!.mapTo(HashSet()) { it.id }; var hit = false; AGENTS.forEach { a -> for (j in 0 until floor(prog(a)).toInt()) if (a.pts[j].k != "enroll" && a.i * 1000 + j !in have) { S.recs!!.add(0, Rec(a, j, S.ct)); hit = true } }; return hit }
fun stage(r: Rec) = if (r.flag != null) (if (r.fixT > 0 && r.fixT <= S.ct) "fixed" else "open") else if (S.ct - r.t < 2) "check" else "ok"
fun inTab(r: Rec, k: String): Boolean { val s = stage(r); return k == "raw" || if (k == "process") s == "open" || s == "check" else s == "ok" || s == "fixed" }
fun okText(r: Rec) = when (stage(r)) { "open" -> r.flag!!.first; "check" -> "Is checked now"; "fixed" -> "Corrected at ${clock(r.fixT)}"; else -> "Checked, no mistake" }
val LT = linkedMapOf("raw" to Pair("Raw", "Every reading as it came in, with place and time. Nobody can change it."), "process" to Pair("Process", "Every reading is checked. Mistakes get a flag and go back to the field agent."), "clean" to Pair("Clean", "Checked readings. Mistakes are corrected. The report uses only these."))

/* ---------- paddy polygons ---------- */
class Pt(val d: Double, val cm: Int)
class Fld(val code: String, val who: String, val ac: Double, val poly: List<At>, val c: At, val st: String, val problem: String?, val fix: String?, val last: Shot?, i: Int) {
    val s: List<Pt> = last?.let { l -> val cm = l.cm!!; val q = if (cm > 0) 0 else if (cm > -9) 1 else 2; List(18) { j -> val b = 17 - j; val c = ((q - b) % 3 + 3) % 3; val z = (i * 5 + j * 3) % 4; Pt(l.days + b * 3.5, if (b == 0) cm else if (j < 6 || c == 0) 3 + z % 3 else if (c == 1) -4 - z else -10 - z % 4) } } ?: listOf()
    private val lows = s.drop(6).filter { it.cm <= -10 }; val dd = lows.size; val low = if (dd > 0) floor(lows.sumOf { it.cm }.toDouble() / dd * 10 + .5) / 10 else 0.0; val time = 18 - i % 4 % 3; val cor = if (st == "help" && fix != null) 1 else if (i % 11 == 4) 1 else 0 }
val FST = linkedMapOf("wet" to Pair("Water in the field", 0xff3f93bd.toInt()), "dry" to Pair("Drying", 0xffe3a52f.toInt()), "help" to Pair("Needs attention", 0xffc8321f.toInt()), "join" to Pair("Joining soon", -1))
val FIELDS: List<Fld> by lazy { val l = ArrayList<Fld>(); S.pipes.forEach { p -> l += Fld(p.code, p.who, p.ac, p.poly, p.c, if (p.type == "help" || p.type == "fix") "help" else if (p.last.cm!! > 0) "wet" else "dry", p.problem, p.fix, p.last, l.size) }
    Route.more.forEachIndexed { i, f -> l += Fld("PB-" + (141 + i * 4), PN[(i * 5 + 3) % 30].substringBefore(' ') + ' ' + listOf("Gill", "Brar", "Sandhu")[i % 3], f.ac, f.poly, f.c, if (i % 3 > 0) "dry" else "wet", null, null, Shot((if (i % 3 > 0) "dry" else "wet") + (i % 2 + 1), 0.0, 1 + i % 3, if (i % 3 > 0) -5 - i % 7 else 4), l.size) }
    S.farmers.forEach { f -> l += Fld(f.code, f.who, f.ac, f.poly, f.c, "join", null, null, null, l.size) }; l }
fun cntF(k: String) = FIELDS.count { it.st == k }; private val FIRST = listOf("help", "dry", "wet", "join"); fun mapF() = FIELDS.filter { S.fk == null || it.st == S.fk }.sortedBy { FIRST.indexOf(it.st) }   // what needs attention comes first
fun pavg(k: (Fld) -> Double): Double { val l = FIELDS.filter { it.last != null }; return floor(l.sumOf(k) / l.size * 10 + .5) / 10 }

/* ---------- report ---------- */
class Rep(val a: Int, val b: Int, val parts: List<Pair<String, Int>>, val why: List<Int>? = null, val run: List<Int>? = null, val dist: List<Pair<String, Int>>? = null, val all: Int = 0)
val RP = linkedMapOf("day" to Pair("Day", "Saturday 8 August"), "week" to Pair("Week", "3 to 9 August"), "quarter" to Pair("Quarter", "1 June to 9 August"))
val RK = linkedMapOf("enroll" to "Enrollment", "monitor" to "Monitoring", "water" to "Water", "fix" to "Corrections")
val WHYN = listOf("Does not want to change", "The field does not fit", "Land papers are missing", "No time"); val WHYF = listOf("Number did not fit the photo", "Photo was not clear", "Too far from the pipe", "No dry down reading before")
private fun ps(vararg p: Pair<String, Int>) = p.toList()
val REP = mapOf(
    "enroll" to mapOf("day" to Rep(58, 71, ps("Enrolled" to 58, "Does not join" to 8, "Come again" to 5), listOf(3, 3, 1, 1)), "week" to Rep(318, 392, ps("Enrolled" to 318, "Does not join" to 52, "Come again" to 22), listOf(18, 16, 11, 7), listOf(52, 55, 50, 48, 55, 58, 0)), "quarter" to Rep(3600, 5000, ps("Enrolled" to 3600, "Does not join" to 880, "Not visited yet" to 520), listOf(310, 260, 190, 120), listOf(150, 260, 350, 420, 450, 440, 430, 410, 372, 318))),
    "monitor" to mapOf("day" to Rep(206, 214, ps("Readings done" to 206, "Missed" to 8)), "week" to Rep(1440, 1500, ps("Readings done" to 1440, "Missed" to 60), run = listOf(207, 210, 204, 208, 201, 206, 204)), "quarter" to Rep(11020, 11480, ps("Readings done" to 11020, "Missed" to 460), run = listOf(640, 790, 900, 1000, 1110, 1180, 1250, 1320, 1390, 1440))),
    "water" to mapOf("day" to Rep(69, 74, ps("Dry enough" to 69, "Too early" to 5)), "week" to Rep(484, 520, ps("Dry enough" to 484, "Too early" to 36)), "quarter" to Rep(3170, 3410, ps("Dry enough" to 3170, "Too early" to 240), dist = ps("3" to 90, "4" to 265, "5" to 290, "6" to 105))),
    "fix" to mapOf("day" to Rep(8, 10, ps("Corrected" to 8, "Still open" to 2), listOf(4, 3, 2, 1), all = 206), "week" to Rep(66, 69, ps("Corrected" to 66, "Still open" to 3), listOf(32, 21, 11, 5), listOf(11, 9, 10, 12, 8, 10, 9), all = 1440), "quarter" to Rep(493, 496, ps("Corrected" to 493, "Still open" to 3), listOf(229, 147, 81, 39), listOf(42, 46, 50, 53, 52, 50, 47, 45, 42, 69), all = 11020)))
fun pct(a: Int, b: Int) = "${(a * 100.0 / b).roundToInt()}%"
fun rsay(k: String, r: Rep) = when (k) { "enroll" -> "${nf(r.a)} of ${nf(r.b)} farmers enrolled"; "monitor" -> "${nf(r.a)} of ${nf(r.b)} readings done"; "water" -> "${pct(r.a, r.b)} irrigated at the right time"; else -> "${nf(r.a)} of ${nf(r.b)} mistakes corrected" }
fun rs2(k: String, r: Rep) = when (k) { "enroll" -> "Every farmer is visited at home and can say yes or no."; "monitor" -> "750 fields have a pipe. Each one is read twice a week."; "water" -> "The right time is when the water is 10 cm below the ground."; else -> "${nf(r.b)} mistakes in ${nf(r.all)} readings. That is ${fix1(r.b * 100.0 / r.all)}%." }
