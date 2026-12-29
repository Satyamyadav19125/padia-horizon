package earth.padiahorizon.horizon

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.os.*
import android.text.InputFilter
import android.text.InputType
import android.view.*
import android.view.inputmethod.InputMethodManager
import android.widget.*
import java.io.DataInputStream
import java.io.File
import java.util.concurrent.CountDownLatch
import kotlin.math.*

/* ---------- line icons ---------- */
val D = mapOf("phone" to "M6.500 3.500l3 .5 1.500 4-2 1.800a12 12 0 0 0 5.200 5.200l1.800-2 4 1.500.5 3c0 1.600-1.400 3-3 3C10 20 4 14 3.500 6.500c0-1.600 1.400-3 3-3Z", "enroll" to "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM3 21c0-4 3-7 7-7s7 3 7 7M19 7v6M16 10h6", "pen" to "M17 3a2.85 2.83 0 1 1 4 4L7.5 20.500 2 22l1.500-5.500ZM14.500 5.500l4 4", "down" to "M6 9.500L12 15.500L18 9.500", "up" to "M6 15L12 9L18 15", "sound" to "M4 9.500H7.500L12 5.500V18.500L7.500 14.500H4ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", "ask" to "M12 3a9 9 0 1 1-4.300 16.900L3 21l1.200-4.500A9 9 0 0 1 12 3ZM9.500 9.700a2.600 2.600 0 1 1 3.700 2.300c-.8.4-1.200.9-1.200 1.700M12 16.600v.02", "done" to "M5 12.500l4.500 4.500L19 7.500", "bad" to "M6 6L18 18M18 6L6 18", "pin" to "M12 21.500c-4-5-6.500-8-6.500-11.500a6.500 6.500 0 0 1 13 0c0 3.500-2.500 6.500-6.500 11.500ZM12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z", "way" to "M4 12H20M14 6L20 12L14 18", "back" to "M15 5l-7 7 7 7", "arrow" to "M12 21V4M5 11l7-7 7 7", "play" to "M8 5.500V18.500L19 12Z", "pause" to "M8.500 5.500V18.500M15.500 5.500V18.500")
val LIGHT = mapOf("done" to GOOD, "bad" to 0xffc8321f.toInt(), "phone" to INK)
val TINT = mapOf("help" to 0xfffdebc8.toInt(), "fix" to 0xfffadcd5.toInt(), "call" to 0xffd3eaf5.toInt(), "reg" to 0xffdcedd8.toInt(), "enroll" to 0xffefe5d3.toInt())
/** Room for the status bar and for the bar at the bottom of the phone, in units of the design. */
var TOP = 0f; var BOT = 0f

/** Where we are, and how we move. */
object Nav {
    class Page(val k: String, val a: Any?) { var y = 0; var list = 0 }   // y: where the list stood, for coming back
    lateinit var app: App; var now = Page("login", null); val stack = ArrayList<Page>(); var scroll: Scroll? = null; var leave: (() -> Unit)? = null; private val hooks = HashMap<String, () -> Unit>(); var up: (() -> Boolean)? = null
    fun hook(k: String, f: () -> Unit) { hooks[k] = f }
    fun press(k: String) { hooks[k]?.invoke() }
    fun open(k: String, a: Any? = null, how: String = "") { closeSheet(); now.y = scroll?.scrollY ?: 0; if (how == "") stack += now; if (how == "root") stack.clear(); now = Page(k, a); draw(true, dir = if (how == "root") 0 else 1) }
    fun back() { if (app.helper != null) return helpClose(); if (app.sheet != null) return closeSheet(); if (app.cam != null) return app.closeCam(); if (up?.invoke() == true) return; val p = stack.removeLastOrNull() ?: if (now.k == "login") return else if (now.k == "home") Page("login", null) else Page("home", null); now = p; draw(true, p.y, -1) }   // from the first page back to the sign-in; the work of the day stays
    fun draw(fresh: Boolean = false, y: Int = -1, dir: Int = 0) { if (fresh) helpClose(); val at = if (y >= 0) y else if (fresh) 0 else scroll?.scrollY ?: 0; leave?.invoke(); leave = null; up = null; hooks.clear(); scroll = null; app.show(at, fresh, dir) }
    fun closeSheet() = app.closeSheet(); fun helpClose() = app.helpClose(); fun helpOpen(x: Task? = null) = app.helpOpen(x)
    fun start(x: Task, tour: Boolean = false) { S.tour = tour; goAny(x) }
    fun goAny(x: Task, how: String = "") = if (x.home) fieldWay(x, how) else goTo(x, how)
    fun phoneTo(x: Task) = app.sheet { text("Call ${x.first}", 24, true, lh = 1.15, m = e(b = 6)); text("In the app this calls ${phone(x.phone)}. This number is only an example.", 18) }
    fun startE(f: Task) { if (!isOpen(f)) return open("farmer", f); f.state = "started"; f.why = ""; open("parts", f) }
    private fun goTo(p: Task, how: String) { S.way = true; S.goal = p.type; val l = Net.shortest(S.at ?: Route.start, p.road); val m = cumOf(l).last(); open("way", Way(l, Net.turns(l), m, m / Route.len * Route.time, p.at, p.poly, p.code, "${p.who}. ${p.problem ?: p.fix ?: "${T_.getValue(p.type).first}."}", "pipe", { app.trouble(p) }) { S.at = p.road; open(if (p.problem != null && p.solved == null) "help" else "read", p, "swap") }, how) }
    private fun fieldWay(f: Task, how: String) { S.way = true; S.goal = if (f.fix != null) "fix" else "enroll"; val l = Net.shortest(S.at ?: Route.start, f.road); val m = cumOf(l).last(); open("way", Way(l, Net.turns(l), m, m / Route.len * Route.time, f.c, f.poly, f.code, "${f.who}. ${sayOf(f)}.".replace("..", "."), "field", null) { S.at = f.road; if (f.fix != null) open("fixe", f, "swap") else { f.state = "started"; open("parts", f, "swap") } }, how) }
    fun homeWay(f: Task) { S.goal = if (f.fix != null) "fix" else "enroll"; val h = f.house!!; open("way", Way(h.line, h.turns, h.m, h.s, h.at, null, f.who, "Home in $VILLAGE", "home", null) { back() }) }
}

class App : Activity() {
    lateinit var root: Frame; private lateinit var frame: Frame; private var page: View? = null; private val loaded = CountDownLatch(1); private var splash: Splash? = null; var logo: View? = null; private var insets = false
    fun data() = loaded.await()

    override fun onCreate(b: Bundle?) { super.onCreate(b); U = resources.displayMetrics.widthPixels / 411f; Art.assets = assets; REG = Typeface.createFromAsset(assets, "regular.ttf"); MED = Typeface.createFromAsset(assets, "medium.ttf"); Tiles.dir = File(cacheDir, "map").apply { mkdirs() }
        Nav.app = this; Nav.stack.clear(); Nav.now = Nav.Page("login", null)
        Thread({ DataInputStream(assets.open("places.bin").buffered(1 shl 16)).use { Route.read(it) }; S.reset(); loaded.countDown(); Net.make(); Tiles.tidy() }, "data").start()
        root = Frame(this); root.addView(Sky(this)); frame = root.lay(Frame(this)); setContentView(root)
        if (Build.VERSION.SDK_INT >= 30) { window.setDecorFitsSystemWindows(false); window.insetsController?.setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS) }
        else @Suppress("DEPRECATION") { root.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or (if (Build.VERSION.SDK_INT >= 26) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR else View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) }
        @Suppress("DEPRECATION") if (Build.VERSION.SDK_INT < 35) { window.statusBarColor = 0; window.navigationBarColor = 0 }
        if (Build.VERSION.SDK_INT >= 29) { window.isNavigationBarContrastEnforced = false; window.isStatusBarContrastEnforced = false }
        root.setOnApplyWindowInsetsListener { _, i -> val t: Int; val n: Int; val k: Int
            if (Build.VERSION.SDK_INT >= 30) { val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()); t = s.top; n = s.bottom; k = i.getInsets(WindowInsets.Type.ime()).bottom } else @Suppress("DEPRECATION") { t = i.systemWindowInsetTop; n = i.stableInsetBottom; k = if (i.systemWindowInsetBottom > i.stableInsetBottom) i.systemWindowInsetBottom else 0 }
            if (frame.paddingBottom != k) frame.setPadding(0, 0, 0, k); val a = max(0f, t / U - 16); val b2 = max(0f, n / U - 12); if (a != TOP || b2 != BOT) { TOP = a; BOT = b2; root.post { Nav.draw() } }; i }
        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { Nav.back() }
        Nav.draw(); begin()
        Art.warm(listOf("a_agent" to 92, "a_guide" to 72, "a_train" to 72, "a_daily" to 76, "a_plan" to 76, "a_monitor" to 160, "a_enroll" to 72, "a_help" to 72, "a_fix" to 72, "a_helper" to 116)) }
    private fun begin() { splash?.let { root.removeView(it) }; if (!moves()) return; page?.alpha = 0f; splash = root.lay(Splash(this, { logo }) { splash?.let { s -> splash = null; root.post { root.removeView(s) } }; page?.animate()?.alpha(1f)?.setDuration(220)?.start() }) }
    fun skip() { splash?.let { root.removeView(it) }; splash = null; page?.alpha = 1f }
    override fun onNewIntent(i: android.content.Intent) { super.onNewIntent(i); Hooks.run(this, i) }
    @Deprecated("Older phones") override fun onBackPressed() = Nav.back()
    override fun onStop() { super.onStop(); voice.pause() }
    override fun onDestroy() { voice.end(); super.onDestroy() }
    override fun onTrimMemory(l: Int) { super.onTrimMemory(l); if (l >= TRIM_MEMORY_BACKGROUND) Art.trim() }

    /** Puts the page on the screen. A new page comes in softly; the same page is only replaced. */
    fun show(y: Int, fresh: Boolean, dir: Int) { val o = page; if (fresh) { currentFocus?.let { (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(it.windowToken, 0) } }; logo = null; val v = build(Nav.now, y); page = v; frame.addView(v, FULL, FULL); val soft = fresh && moves() && splash == null
        gone?.let { it.animate().cancel(); frame.removeView(it) }; gone = null; if (o != null) { if (!soft) frame.removeView(o) else { gone = o; o.animate().cancel(); o.animate().alpha(0f).translationX(-dir * 14f * U).setDuration(110).withLayer().withEndAction { if (gone === o) gone = null; frame.removeView(o) }.start() } }
        if (soft) { v.alpha = 0f; v.translationX = dir * 34f * U; v.animate().alpha(1f).translationX(0f).setDuration(210).setInterpolator(EASE).withLayer().start() } else if (splash != null) v.alpha = 0f }
    private var gone: View? = null   // the old page while it leaves
    fun signOut() { S.reset(); mapView = null; paddyView = null; Nav.open("login", null, "root") }

    /* ---------- the sheet from below, and the camera ---------- */
    var sheet: View? = null; var cam: View? = null
    fun sheet(f: Box.() -> Unit) { closeSheet(); val o = Frame(this); o.setBackgroundColor(0x7314201b); o.setOnClickListener { closeSheet() }
        val s = Scroll(this); s.most = .82f; s.background = bgTop(WHITE, 26); s.isClickable = true; val b = Box(this, true).apply { pad(e(20, 24, 26 + BOT, 24)); f() }; s.addView(b, FULL, WRAP); o.lay(s, FULL, WRAP, Gravity.BOTTOM); sheet = o; root.addView(o); if (moves()) { o.alpha = 0f; o.animate().alpha(1f).setDuration(120).start(); s.translationY = 180f * U; s.animate().translationY(0f).setDuration(230).setInterpolator(EASE).start() } }
    fun closeSheet() { val o = sheet as? ViewGroup ?: return; sheet = null; if (!moves()) return root.removeView(o); o.getChildAt(0).animate().translationY(180f * U).setDuration(150).start(); o.animate().alpha(0f).setDuration(150).withEndAction { root.removeView(o) }.start() }
    fun closeCam() { cam?.let { root.removeView(it) }; cam = null }
    fun trouble(p: Task) = sheet { text("What is wrong at ${p.code}?", 24, true, lh = 1.15, m = e(b = 6)); listOf("The way is blocked", "The pipe is broken", "The pipe is gone", "The farmer says no").forEach { w -> opt(w, false, line = true) { closeSheet(); p.state = "wrong"; p.why = "$w."; progress(); leaveTask() } } }
    fun leaveTask() { var n = Nav.stack.removeLastOrNull() ?: Nav.Page("monitor", null); if (n.k == "monitor" && n.a != null && Nav.stack.size > 1) n = Nav.stack.removeAt(Nav.stack.size - 1); if (n.k == "monitor" && n.a != null) n = Nav.Page("monitor", null); Nav.now = n; Nav.draw(true, n.y, -1) }
    fun chooser(t: String, o: Opts, now: String?, f: (String) -> Unit) = sheet { text(t, 24, true, lh = 1.15, m = e(b = 6)); o.forEach { (id, x) -> opt(x, id == now, line = true) { closeSheet(); f(id) } } }
    /** The camera page of the demo: a frame, or the example photo. */
    fun camera(what: String, tall: Boolean, photo: (LinearLayout.() -> Unit)? = null, done: () -> Unit) { closeCam(); val o = Frame(this); o.setBackgroundColor(0xff0d1411.toInt()); o.isClickable = true; val b = o.lay(Box(this, true)); b.pad(e(20 + TOP, 24, 34 + BOT, 24)); b.bk { closeCam() }
        b.col(h = 0, wt = 1f, inner = Gravity.CENTER, p = if (photo != null) e2(14, 0) else E0) { if (photo != null) photo() else { val w = if (tall) 261 else 363; col(w, w / (if (tall) .72f else 1.58f), bg = bg(0, 18, WHITE, 3), p = e(20, 20, 20, 20), inner = Gravity.CENTER) { text("$what inside the frame.\nThe camera opens here in the app.", 18, color = WHITE, align = MID) } } }
        val shot = object : Leaf(this) { val p = Paint(1); override fun onDraw(c: Canvas) { val m = width / 2f; p.color = WHITE; p.style = Paint.Style.FILL; c.drawCircle(m, m, 32 * U, p); p.style = Paint.Style.STROKE; p.strokeWidth = 4 * U; c.drawCircle(m, m, 40 * U, p) } }
        b.put(shot, 84, 84, g = Gravity.CENTER_HORIZONTAL); shot.tap("Take the photo") { shot.isEnabled = false; if (photo != null && moves()) { val f = o.lay(View(this)); f.setBackgroundColor(WHITE); o.postDelayed({ if (cam === o) { closeCam(); done() } }, 240) } else { closeCam(); done() } }
        cam = o; root.addView(o) }

    /* ---------- the helper: speaks line by line and shows the same words ---------- */
    inner class Talk(val v: Frame, val lines: List<T>, val texts: List<String>, val bar: Bar, val num: T, val play: Icon, val go: Box, val sc: Scroll) { var i = 0; var on = false; var end = false }
    var helper: Talk? = null; private val voice = Voice(this)
    fun helpOpen(x: Task? = null) { helpClose(); val (k, a) = pageKey(x); val s = says(k, a); val q = asks(k, a); val l = s.drop(1) + q.q
        val o = Frame(this); o.setBackgroundColor(0x6b142d3c); o.isClickable = true; val hc = Box(this, true).apply { pad(e(0, 18, 22 + BOT, 18)) }; o.lay(hc, FULL, WRAP, Gravity.BOTTOM, e(t = 36 + TOP))
        val lines = ArrayList<T>(); lateinit var sc: Scroll; lateinit var go: Box; lateinit var bar: Bar; lateinit var num: T; lateinit var play: Icon
        hc.col(h = 0, wt = 1f, p = e(18, 14, 14, 14), bg = bg(WHITE, 26)) { text(s[0], 25, true, lh = 1.1, m = e(0, 14, 4, 14)); sc = Scroll(context); put(sc, FULL, 0, 1f); val c = Box(context, true); sc.addView(c, FULL, WRAP); l.forEachIndexed { n, t -> lines += c.text(t, 18.5, n == l.size - 1, lh = 1.28, m = e(t = 3)).apply { pad(e2(9, 13)); tap { helpAt(n) } } }
            go = row(m = e(10, 4, 2, 4), p = e2(8, 18), bg = bg(GO, 15)) { minimumHeight = 52.d; gap(9); text(q.b, 18, true, WHITE, wt = 1f); icon(D.getValue("way"), color = WHITE); squeeze = true; tap { q.f() } } }
        hc.put(object : Leaf(this) { val p = Paint(1).apply { color = WHITE }; val w = Path(); override fun onDraw(c: Canvas) { w.rewind(); w.moveTo(0f, 0f); w.lineTo(width.toFloat(), 0f); w.lineTo(width / 2f, height.toFloat()); w.close(); c.drawPath(w, p) } }, 20, 10, m = e(l = 54))
        val f = hc.put(Frame(this), FULL, 126, m = e(t = 7)); f.lay(Pic(this, "a_helper", 999).apply { background = bg(WHITE, 63); pad(E0) }, 126, 126, m = e(l = 1)).also { it.ring = 5f }
        val ct = f.lay(Box(this, false).apply { gravity = Gravity.CENTER_VERTICAL; background = bg(WHITE, 38); pad(e(7, 9, 7, 7)); gap(13) }, FULL, 74, Gravity.CENTER_VERTICAL, e(l = 140))
        val pb = ct.put(Frame(this), 60, 60); pb.background = bg(GO, 30); play = pb.lay(Icon(this, D.getValue("pause"), 34, WHITE), 34, 34, Gravity.CENTER); pb.tap("Play or pause") { helpPlay() }
        ct.col(0, wt = 1f) { bar = put(Bar(context, PALE, GO), FULL, 9); num = text("", 16, true, m = e(t = 5)) }; ct.round("bad", "Close", 44, PALE) { helpClose() }
        helper = Talk(o, lines, l, bar, num, play, go, sc); root.addView(o); if (moves()) { o.alpha = 0f; o.animate().alpha(1f).setDuration(120).start(); hc.translationY = 60f * U; hc.animate().translationY(0f).setDuration(230).setInterpolator(EASE).start() }; helpAt(0) }
    private fun paint() { val h = helper ?: return; h.lines.forEachIndexed { n, t -> val y = n == h.i; t.bold(y || n == h.lines.size - 1); if (y != (t.background != null)) t.background = if (y) bg(0xffd3eaf5.toInt(), 14) else null }; h.num.text = "${h.i + 1} of ${h.lines.size}"; h.play.set(D.getValue(if (h.on) "pause" else "play")); h.play.contentDescription = if (h.on) "Pause" else "Play"; h.go.background = if (h.i == h.lines.size - 1) bg(GO, 15, 0xff8fbad0.toInt(), 3) else bg(GO, 15)
        h.sc.post { if (helper === h) h.sc.smoothScrollTo(0, max(0, h.lines[h.i].top - 50.d)) } }
    fun helpAt(n: Int) { val h = helper ?: return; h.i = n; h.end = false; h.bar.to(n / h.lines.size.toFloat()); h.on = voice.say(h.texts[n], { p -> if (helper === h) h.bar.to((h.i + p) / h.lines.size) }) { if (helper === h) { if (h.i < h.lines.size - 1) helpAt(h.i + 1) else { h.on = false; h.end = true; h.bar.to(1f); paint() } } }; paint() }
    private fun helpPlay() { val h = helper ?: return; if (h.on) { voice.pause(); h.on = false } else if (h.end) return helpAt(0) else if (voice.go()) h.on = true else return helpAt(h.i); paint() }
    fun helpClose() { val h = helper ?: return; helper = null; voice.pause(); root.removeView(h.v) }
    private fun pageKey(x: Task?): Pair<String, Any?> { val n = Nav.now; return if (x != null) "field" to x else if (n.k == "monitor" && n.a != null) "field" to n.a else if (n.k == "home" && isClient()) "chome" to null else n.k to n.a }
    var mapView: DoubleArray? = null; var paddyView: DoubleArray? = null
}

/** Plays the recorded sentences. One player for the whole app; it works only while the helper speaks. */
class Voice(private val c: Context) { private var p: MediaPlayer? = null; private var ready = false; private var tell: ((Float) -> Unit)? = null; private var n = 0
    private val tick = object : Runnable { override fun run() { val m = p ?: return; if (ready && m.isPlaying) { tell?.invoke(m.currentPosition / max(1, m.duration).toFloat()); MAIN.postDelayed(this, 120) } } }
    fun say(s: String, at: (Float) -> Unit, end: () -> Unit): Boolean { val f = runCatching { c.assets.openFd("voice/${vkey(s)}.mp3") }.getOrNull(); if (f == null) { android.util.Log.w("Padia", "no voice: $s"); pause(); return false }
        val m = p ?: MediaPlayer().also { p = it }; val me = ++n; MAIN.removeCallbacks(tick); m.reset(); ready = false; tell = at; f.use { m.setDataSource(it.fileDescriptor, it.startOffset, it.length) }; m.setOnPreparedListener { if (me == n) { ready = true; if (!held) { it.start(); tick.run() } } }; m.setOnCompletionListener { if (me == n && ready) { ready = false; end() } }; held = false; m.prepareAsync(); return true }
    private var held = false
    fun pause() { held = true; MAIN.removeCallbacks(tick); if (ready && p?.isPlaying == true) p?.pause() }
    fun go(): Boolean { held = false; if (!ready) return false; p?.start(); tick.run(); return true }
    fun end() { MAIN.removeCallbacks(tick); p?.release(); p = null; ready = false } }

/* ---------- the small parts every page is made of ---------- */
fun LinearLayout.go(t: String, dark: Boolean = false, m: E = e(t = 14), h: Number = 62, r: Number = 18, fill: Int = WHITE, arrow: Boolean = true, w: Number? = null, wt: Float = 0f, f: () -> Unit) = row(w, m = m, p = e(10, 18, 10, 20), bg = bg(if (dark) GO else fill, r), wt = wt) { minimumHeight = h.toFloat().d; squeeze = true; text(t, 20, true, if (dark) WHITE else INK, wt = 1f, align = if (arrow) LEFT else MID); if (arrow) icon(D.getValue("way"), color = if (dark) WHITE else INK); tap { f() } }
fun LinearLayout.link(t: String, size: Number = 18, h: Number = 46, m: E = E0, f: () -> Unit) = put(t(t, size, true, LINK, align = MID).apply { minimumHeight = h.toFloat().d; middle = true; tap { f() } }, m = m)
fun LinearLayout.demo(t: String, f: () -> Unit) = link(t, 15, 38, e(t = 4), f)
fun LinearLayout.opt(t: String, on: Boolean, line: Boolean = false, many: Boolean = false, m: E = e(t = 8), w: Number? = null, wt: Float = 0f, mid: Boolean = false, fill: Int = WHITE, sign: String? = null, f: () -> Unit) = row(w, m = m, wt = wt, p = e2(9, 16), bg = bg(if (on) PALE else fill, 15, if (on) WATER else if (line) SOFT else fill)) { minimumHeight = 54.d; squeeze = true; gap(10); if (mid) gravity = Gravity.CENTER; text(t, 18, true, wt = if (mid) 0f else 1f, align = if (mid) MID else LEFT, w = if (mid) WRAP else null); if (sign != null) icon(D.getValue(sign), 22) else if (on) icon(D.getValue("done")) else if (many) put(View(context).apply { background = bg(0, 6, INK) }, 22, 22); isSelected = on; tap { f() } }
fun LinearLayout.bk(t: String = "Back", back: Boolean = true, ring: Int = 0, f: () -> Unit = { Nav.back() }) = row(WRAP, 46, p = if (back) e(0, 17, 0, 8) else e2(0, 16), bg = bg(WHITE, 14, ring)) { gap(2); if (back) icon(D.getValue("back"), 28); text(t, 18, true); squeeze = true; tap { f() } }
fun LinearLayout.round(k: String, name: String, size: Number, fill: Int = WHITE, ic: Number = 24, f: () -> Unit) = col(size, size, bg = bg(fill, size.toFloat() / 2), inner = Gravity.CENTER) { icon(D.getValue(k), ic); squeeze = true; tap(name) { f() } }
fun LinearLayout.hp(ring: Int = 0) = round("ask", "Explain this page", 48, ic = 27) { Nav.helpOpen() }.also { if (ring != 0) it.background = bg(WHITE, 24, ring) }
fun LinearLayout.ib(k: String, name: String, dark: Boolean = false, f: () -> Unit) = col(46, 46, bg = bg(if (dark) GO else WHITE, 13, if (dark) GO else INK), inner = Gravity.CENTER) { icon(D.getValue(k), 23, if (dark) WHITE else INK); squeeze = true; tap(name) { f() } }
/** The picture of a kind of task; done and not possible are simple signs. */
fun LinearLayout.badge(k: String, w: Number, m: E = E0): View { val l = LIGHT[k]; return if (l != null) col(w, w, m = m, bg = bg(WHITE, w.toFloat() / 2, SOFT, 1), inner = Gravity.CENTER) { put(Icon(context, D.getValue(k), w.toFloat() * .6f, l, 2.3f), w.toFloat() * .6f, w.toFloat() * .6f) } else bi(k, w, w.toFloat() * .26f, m) }
fun LinearLayout.bi(k: String, w: Number, r: Number, m: E = E0) = put(Pic(context, "i_$k", r, 1.18f), w, w, m = m)
fun LinearLayout.box(fill: Int = 0xbfffffff.toInt(), m: E = e(t = 10), f: Box.() -> Unit) = col(m = m, p = e(13, 17, 15, 17), bg = bg(fill, 18), f = f)
fun LinearLayout.h3(t: String) = text(t, 20, true)
fun LinearLayout.p(t: CharSequence, size: Number = 18, m: E = E0) = text(t, size, m = m)
fun LinearLayout.q(t: String, small: Boolean = false, m: E? = null) = text(t, if (small) 19 else 25, true, lh = 1.14, m = m ?: e(t = if (small) 16 else 8), track = if (small) 0f else -.01f)
fun LinearLayout.hint(t: String, m: E = e(t = 4), mid: Boolean = false) = text(t, 16, m = m, align = if (mid) MID else LEFT)
fun LinearLayout.err(t: String) = text(t, 16, true, BAD, m = e(t = 6)).also { it.tag = "err" }
fun LinearLayout.lab(t: String, m: E = e(14, 0, 6)) = text(t, 17, true, m = m)
fun LinearLayout.line(d: Double, h: Number = 8, m: E = E0, under: Int = WHITE) = put(Bar(context, under, WATER, d.toFloat()), FULL, h, m = m)
fun LinearLayout.dot(c: Int, s: Number = 24, r: Number = 7, line: Boolean = true) = put(View(context).apply { background = bg(c, r, if (line) INK else 0) }, s, s)
fun split() = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xffd3e0e8.toInt(), 0xfff4f5ef.toInt()))
/** A field to write in. */
fun LinearLayout.input(v: String, h: Number = 56, m: E = E0, max: Int = 80, num: Boolean = false, secret: Boolean = false, wt: Float = 0f, name: String = "", mid: Boolean = false, change: (String) -> Unit) = put(EditText(context).apply { background = bg(WHITE, if (mid) 15 else 14, if (mid) 0 else EDGE); setPadding(if (mid) 0 else 15.d, 0, if (secret) 70.d else if (mid) 0 else 15.d, 0); paint.isSubpixelText = true; typeface = if (mid) MED else REG; setTextSize(0, (if (mid) 24 else 19) * U); setTextColor(INK); if (mid) gravity = Gravity.CENTER; isSingleLine = true; includeFontPadding = false; filters = arrayOf(InputFilter.LengthFilter(max)); contentDescription = name
    inputType = if (secret) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD else if (num) (if (mid) InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL else InputType.TYPE_CLASS_NUMBER) else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS; typeface = if (mid) MED else REG; setText(v)
    addTextChangedListener(object : android.text.TextWatcher { override fun afterTextChanged(s: android.text.Editable) = change(s.toString()); override fun beforeTextChanged(s: CharSequence, a: Int, b: Int, c: Int) {}; override fun onTextChanged(s: CharSequence, a: Int, b: Int, c: Int) {} }) }, null, h, wt, m)
fun LinearLayout.choose(t: String, m: E = E0, f: () -> Unit) = row(m = m, h = 56, p = e2(0, 15), bg = bg(WHITE, 14, EDGE)) { text(t, 19, wt = 1f); icon(D.getValue("down")); tap { f() } }
fun LinearLayout.stepper(v: String, by: Double, unit: String, name: String, set: (String) -> Unit) { lateinit var e1: EditText; fun move(d: Int) { val n = max(0.0, (e1.text.toString().toDoubleOrNull() ?: 0.0) + d * by); e1.setText(num(n)) }
    row(m = e(t = 8)) { gap(10); fun b(t: String, n: String, d: Int) = put(t(t, 28, align = MID).apply { background = bg(WHITE, 15); middle = true; tap(n) { move(d) } }, 56, 56)
        b("\u2212", "Less", -1); e1 = input(v, m = E0, num = true, wt = 1f, name = name, mid = true, change = set); b("+", "More", 1) }; hint(unit, mid = true) }

/** A page that scrolls, with Back, the name and the helper pinned on top. */
fun App.scrolling(title: String?, y: Int, p: E = e(22, 24, 26, 24), f: Box.() -> Unit): View { val o = Frame(this); val s = Scroll(this, y); Nav.scroll = s; val c = Box(this, true); c.pad(e(p.t + TOP + (if (title != null) 56 else 0), p.r, p.b + BOT, p.l)); s.addView(c, FULL, WRAP); o.lay(s); val shade = if (title != null) o.shade() else null
    if (title != null) { lateinit var a: View; lateinit var b: View; lateinit var h: View; o.lay(Box(this, false).apply { gravity = Gravity.CENTER_VERTICAL; gap(14); a = bk(); h = text(title, 22, true, lh = 1.15, wt = 1f); b = hp() }, FULL, 48, m = e(p.t + TOP, 24, 0, 24)); s.moved = { v -> shade!!.show(v > 8.d); stick?.invoke(v) } }
    stick = null; c.f(); return o }
/** Called while the page scrolls (for the folder names that stay on top). */
var stick: ((Int) -> Unit)? = null
fun Frame.mt(all: (() -> Unit)? = null, ring: Int = 0) = lay(Box(context, false).apply { gap(9); bk(ring = ring); if (all != null) bk("See all", false, f = all); put(Leaf(context), 0, 1, 1f); hp(ring) }, FULL, 48, m = e(18 + TOP, 14, 0, 14))
fun Frame.esri(t: String, top: Number = 74, right: Number = 18) = lay(View(context).t(t, 10, color = WHITE).apply { paint.setShadowLayer(3 * U, 0f, 0f, Color.BLACK) }, WRAP, WRAP, Gravity.END, e(top.toFloat() + TOP, right))
/** A map on top and a list that scrolls below it. */
fun App.mapAndList(y: Int, high: Number, map: Sat, credit: String, all: (() -> Unit)? = null, f: Box.() -> Unit): View { val o = Frame(this); val top = (high.toFloat() + TOP).d; val over = 24; map.foot = over.toFloat(); o.lay(map, FULL, high.toFloat() + TOP + over, Gravity.TOP); o.esri(credit)
    val s = Scroll(this, y); s.hole = top; Nav.scroll = s; o.lay(s); val shade = o.shade(); o.mt(all); s.moved = { v -> shade.show(v > top - (TOP + 60).d) }
    val c = Box(this, true); s.addView(c, FULL, WRAP); c.put(Leaf(this), FULL, high.toFloat() + TOP); val b = Box(this, true); b.background = split().apply { val q = 24f * U; cornerRadii = floatArrayOf(q, q, q, q, 0f, 0f, 0f, 0f) }; b.isClickable = true; b.pad(e(0, 24, 26 + BOT, 24)); c.put(b, FULL, 0, 1f)
    val grip = b.put(Frame(this), FULL, 34); grip.lay(View(this).apply { background = bg(0xff9fb4bf.toInt(), 3) }, 44, 5, Gravity.CENTER); grip.minimumHeight = 34.d; grip.tap("Show more or less of the list") { s.smoothScrollTo(0, if (s.scrollY > top / 3) 0 else top - (TOP + 62).d) }
    b.f(); return o }
/** The calm bar behind the Back button. It is there only while the page is scrolled. */
class Shade(c: Context) : View(c) { private var on = false; fun show(v: Boolean) { if (v != on) { on = v; animate().alpha(if (v) 1f else 0f).setDuration(if (moves()) 120 else 0).start() } } }
fun Frame.shade() = lay(Shade(context).apply { alpha = 0f; background = android.graphics.drawable.LayerDrawable(arrayOf(android.graphics.drawable.ColorDrawable(0xffd0dfe8.toInt()), Under())) }, FULL, TOP + 62, Gravity.TOP)
val EASE = android.view.animation.PathInterpolator(.2f, 0f, 0f, 1f)
/** Small choice buttons in one row: a picture, a number, a word. */
fun LinearLayout.pickRow(gap: Number = 8, m: E = E0, f: Box.() -> Unit) = row(m = m) { gap(gap); gravity = Gravity.FILL_VERTICAL; f() }
fun Box.pickOne(on: Boolean, pale: Boolean, split: Boolean = true, act: () -> Unit, f: Box.() -> Unit) = col(0, FULL, 1f, p = if (split) e2(7, 2) else e(9, 2, 8, 2), bg = bg(if (on && pale) PALE else WHITE, if (split) 13 else 16, if (on) GO else WHITE), inner = Gravity.CENTER_HORIZONTAL) { squeeze = true; isSelected = on; f(); tap { act() } }
fun Box.words(l: List<Triple<String, String, () -> Unit>>, small: Boolean, dark: String) = row(m = if (small) E0 else e(t = 10), p = if (small) e(11, 10, 12, 10) else e(0, 14, 14, 14)) { gap(if (small) 6 else 8); l.forEach { (k, t, f) -> val d = t == dark; row(0, 46, 1f, bg = bg(if (d) GO else WHITE, 13, if (d) GO else INK), inner = Gravity.CENTER) { gap(if (small) 5 else 8); icon(D.getValue(k), if (small) 19 else 21, if (d) WHITE else INK); text(t, if (small) 16 else 17, true, if (d) WHITE else INK, w = WRAP); squeeze = true; tap { f() } } } }
/** One main picture on top and the explained steps below it. */
fun App.lesson(y: Int, top: View, pic: Boolean, i: Int, n: Int, t: String, next: String, f: Box.() -> Unit, go: () -> Unit): View { val o = object : Frame(this) { override fun onMeasure(a: Int, b: Int) { val h = MeasureSpec.getSize(b); (getChildAt(0).layoutParams as FrameLayout.LayoutParams).height = (h * if (pic) .41f else .52f).toInt(); (getChildAt(1).layoutParams as FrameLayout.LayoutParams).height = (h * if (pic) .64f else .51f).toInt(); super.onMeasure(a, b) } }
    o.lay(top, FULL, 1); o.lay(Box(this, true).apply { background = bgTop(WHITE, 28); pad(e(18, 22, 22 + BOT, 22)); row { gap(6); repeat(n) { k -> put(View(context).apply { background = bg(if (k == i) INK else PALE, 4) }, 0, 7, 1f) }; contentDescription = "${i + 1} of $n" }
        val s = Scroll(context, y); s.isFillViewport = false; Nav.scroll = s; put(s, FULL, 0, 1f); val c = Box(context, true); s.addView(c, FULL, WRAP); c.text(t, 28, true, lh = 1.06, m = e(t = 13), track = -.02f); c.f(); go(next, true, e(t = 10), 58, f = go) }, FULL, 1, Gravity.BOTTOM); o.mt(ring = if (pic) 0 else GO); return o }
fun Box.steps(l: List<Step3>) = col(m = e(t = 2)) { l.forEachIndexed { n, x -> row(p = e2(10, 0), bg = if (n < l.size - 1) Under() else null, inner = Gravity.TOP) { gap(15); bi(x.pic, 66, 15); col(0, wt = 1f) { text(x.t, 19, true, lh = 1.18); text(x.s, 16.5, lh = 1.27, m = e(t = 2)) } } } }
/** A photo with the label everybody sees: place, date, water. */
fun LinearLayout.shot(img: String, blur: Boolean, l: List<String>, water: String, p: Task?) { val u = 3.63f; val f = object : Frame(context) { override fun onMeasure(a: Int, b: Int) = super.onMeasure(a, MeasureSpec.makeMeasureSpec(MeasureSpec.getSize(a) * 4 / 3, MeasureSpec.EXACTLY)) }; f.cut(14); f.setBackgroundColor(INK); f.lay(Pic(context, "p_$img", blur = blur))
    f.lay(Box(context, false).apply { setBackgroundColor(0xc70f1814.toInt()); pad(e(2.6f * u, 2.6f * u, 2.6f * u, 2.6f * u)); gap(3 * u); if (p != null) { val m = Sat(context, false) { c, m -> c.area(m, p.poly, 0x4df0b557, GOLD, 2f, true); c.drop(m.px(p.at), m.py(p.at), 9f) }; m.ready { m.see(p.poly, e(12, 8, 8, 8), 17.6) }; m.cut(2 * u); put(m, 27 * u, 27 * u) }; col(0, wt = 1f) { text(l[0], 4.5f * u, true, WHITE, lh = 1.28); l.drop(1).forEach { text(it, 4.05f * u, color = WHITE, lh = 1.28) }; text(water, 4.5f * u, true, 0xfff7c878.toInt(), lh = 1.28) } }, FULL, WRAP, Gravity.BOTTOM); put(f, FULL, WRAP) }
fun LinearLayout.photo(p: Task, r: Shot) = shot(r.img, false, listOf("${p.code}, $VILLAGE, $STATE", "${deg(p.at[0], "N", "S")}, ${deg(p.at[1], "E", "W")}", "${day(r.days)}, ${clock(r.clock)}"), if (r.cm == null) "Water not read yet" else "Water ${cmt(r.cm!!)}, ${kindOf(r.cm!!).lowercase().replace(" reading", "")}", p)
