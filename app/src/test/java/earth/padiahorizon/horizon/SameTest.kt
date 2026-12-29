package earth.padiahorizon.horizon

import org.junit.Assert.*
import org.junit.Test
import java.io.*

/** The app must say and count the same as the design. Needs the folder of the design next to it. */
class SameTest {
    private val assets = File("src/main/assets")
    private fun load() { DataInputStream(File(assets, "places.bin").inputStream().buffered()).use { Route.read(it) }; S.reset(); S.role = "field"; S.user = AGENT }
    @Test fun everySentenceHasAVoice() { load(); val said = LinkedHashSet<String>(); fun put(k: String, a: Any? = null) { said += says(k, a).drop(1); said += asks(k, a).q }
        listOf("home", "daily", "monitor", "helps", "fix", "enroll", "me", "plan").forEach { put(it) }; all().forEach { put("field", it) }; RULES.indices.forEach { S.rule = it; put("guide") }; LESSONS.indices.forEach { S.les = it; put("train") }
        listOf("call", "reg", "help", "fix", "enroll", "").forEach { S.goal = it; put("way") }; S.pipes.forEach { p -> put("read", p); if (p.problem != null) put("help", p); put("photo", PhotoArg(p, p.last)) }; put("fixe", S.fixer); S.farmers.forEach { put("farmer", it); put("spot", it); put("parts", it); listOf("reg", "project", "farm", "awd", "five", "last", "coming").forEach { k -> put("ask", AskArg(it, k)) } }; AGENTS.forEach { put("agent", it) }
        S.pipes.take(17).forEach { p -> for (cm in listOf(-15, -10, -5, 0, 4, 9)) { shoot(p).cm = cm; put("read", p); put("proof", p); p.shot!!.sent = true; put("proof", p); p.shot = null } }
        // the whole day, one task after the other
        while (true) { val t = todo().firstOrNull() ?: break; t.state = "done"; if (!t.home) shoot(t).cm = t.guess; listOf("home", "daily", "monitor", "helps", "fix", "enroll").forEach { put(it) }; put("field", t) }
        S.role = "client"; listOf("chome", "plan", "paddy").forEach { put(it) }; AGENTS.forEach { put("agent", it) }; for (k in LT.keys) { S.lt = k; put("live") }; recs().forEach { put("rec", it) }; FIELDS.filter { it.last != null }.forEach { put("plot", it) }; for (k in RK.keys) for (p in RP.keys) { S.rk = k; S.rp = p; put("report") }
        val miss = said.filter { !File(assets, "voice/${vkey(it)}.mp3").exists() }; println("sentences ${said.size}, without voice ${miss.size}"); miss.forEach { println("  $it") }; assertTrue(miss.isEmpty()) }
    @Test fun sameNumbers() { load(); File("build/kotlin.txt").printWriter().use { o ->
        o.println("route ${"%.3f".format(Route.len)} ${"%.3f".format(Route.time)}"); all().forEach { o.println("${it.n}|${it.code}|${it.who}|${it.phone}|${it.type}|${it.next}|${it.guess}|${num(it.ac)}") }; S.pipes.forEach { p -> o.println("${p.n}|${p.last.cm}|${p.last.days}|${p.last.img}|${"%.6f,%.6f".format(p.at[0], p.at[1])}") }
        var at = Route.start; todo().forEach { t -> val l = Net.shortest(at, t.road); o.println("way ${t.n} ${"%.1f".format(cumOf(l).last())} ${Net.turns(l).joinToString(" ") { "%.0f:%s".format(it.at, it.how) }}"); at = t.road }
        S.role = "client"; AGENTS.forEach { a -> o.println("${a.id}|${a.v}|${a.start}|${a.end}|${a.size}|${doneOf(a)}|${doing(a)}|${a.pts.joinToString("") { it.k.take(1) }}") }; recs().forEach { r -> o.println("${r.code}|${r.t}|${r.cm}|${r.ok}|${r.img}|${stage(r)}") }; FIELDS.forEach { f -> o.println("${f.code}|${f.who}|${num(f.ac)}|${f.st}|" + if (f.last != null) "${f.s.joinToString(",") { it.cm.toString() }}|${f.dd}|${num(f.low)}|${f.time}|${f.cor}" else "") }
        val f = S.farmers[0]; repeat(4) { sections(f).forEach { s -> s.p.forEach { fill(f, it) }; f.seen[s.id] = s.p.size } }; sections(f).forEach { s -> o.println("part ${s.id} ${s.p.size} ${open1(f, s)}"); s.p.forEach { p -> o.println(p.who + "|" + p.qs.joinToString("|") { "${it.id}:${it.k}:${it.t}" }) } } } }
}
