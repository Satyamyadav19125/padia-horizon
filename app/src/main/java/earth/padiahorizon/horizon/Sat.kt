package earth.padiahorizon.horizon

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.os.*
import android.util.LruCache
import android.view.*
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.*
import kotlin.math.*

/** The satellite pictures. Loaded beside the screen, kept on the phone, so a place that was seen once also works without internet. */
object Tiles {
    lateinit var dir: File; var noNet = false; private set
    val live = LinkedHashSet<Sat>()
    private val memory = object : LruCache<Long, Bitmap>(((Runtime.getRuntime().maxMemory() / 5).coerceAtMost(30L shl 20) shr 18).toInt()) {}   // one picture is a quarter of a MB
    private val asked = HashSet<Long>(); private val work = ThreadPoolExecutor(4, 4, 5, TimeUnit.SECONDS, LinkedBlockingDeque()) { r -> Thread({ Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND); r.run() }, "map") }.apply { allowCoreThreadTimeOut(true) }
    // the pictures are a little lighter than the original (the soft light of the design), worked out once for each of the 256 steps
    private val light = IntArray(256) { val v = it / 255.0; val d = if (v <= .25) ((16 * v - 12) * v + 4) * v else sqrt(v); ((v + d) / 2 * 255).roundToInt() }
    fun key(z: Int, x: Int, y: Int) = (z.toLong() shl 48) or (x.toLong() shl 24) or y.toLong()
    fun have(z: Int, x: Int, y: Int): Bitmap? = memory.get(key(z, x, y))
    fun ask(z: Int, x: Int, y: Int, v: Sat) { val k = key(z, x, y); if (!asked.add(k)) return
        work.execute { val need = v.needs(z, x, y); val b = if (need) runCatching { load(z, x, y) }.getOrNull() else null
            MAIN.post { if (b != null) { memory.put(k, b); asked -= k; noNet = false } else if (!need) asked -= k else { noNet = true; MAIN.postDelayed({ asked -= k; again() }, 4000) }; again() } } }
    private var due = false; private fun again() { if (!due) { due = true; MAIN.post { due = false; live.forEach { it.invalidate() } } } }
    private fun load(z: Int, x: Int, y: Int): Bitmap? { val f = File(dir, "$z-$x-$y"); var d = if (f.length() > 0) f.readBytes() else null
        if (d == null) { val c = URL("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/$z/$y/$x").openConnection() as HttpURLConnection; c.connectTimeout = 8000; c.readTimeout = 12000; if (c.responseCode != 200) { c.disconnect(); return null }; d = c.inputStream.use { it.readBytes() }; val t = File(dir, "$z-$x-$y.part"); t.writeBytes(d); t.renameTo(f) }
        val b = BitmapFactory.decodeByteArray(d, 0, d.size, BitmapFactory.Options().apply { inMutable = true }) ?: run { f.delete(); return null }; val w = b.width; val h = b.height; val p = IntArray(w * h); b.getPixels(p, 0, w, 0, 0, w, h)
        for (i in p.indices) { val v = p[i]; p[i] = (0xff shl 24) or (light[v shr 16 and 255] shl 16) or (light[v shr 8 and 255] shl 8) or light[v and 255] }; b.setPixels(p, 0, w, 0, 0, w, h)
        return if (Build.VERSION.SDK_INT >= 28) b.copy(Bitmap.Config.HARDWARE, false)?.also { b.recycle() } ?: b else b }
    /** Keeps at most 40 MB of pictures on the phone. */
    fun tidy() = work.execute { val l = dir.listFiles() ?: return@execute; var s = l.sumOf { it.length() }; if (s > 40L shl 20) for (f in l.sortedBy { it.lastModified() }) { if (s < 30L shl 20) break; s -= f.length(); f.delete() } }
}

/** A satellite map. All numbers are units of the design. It is drawn only when something changes. */
@SuppressLint("ViewConstructor")
class Sat(c: Context, private val touch: Boolean = true, private val over: (Canvas, Sat) -> Unit) : Leaf(c) {
    var x = .5; var y = .5; var z = 14.0; var foot = 0f /* covered by the list */; var tapAt: ((FloatArray) -> Unit)? = null; private var open = false; private val todo = ArrayList<() -> Unit>()
    val w get() = width / U; val h get() = height / U
    private class Fly(val a: DoubleArray, val b: DoubleArray, val t: Long, val ms: Int); private var fly: Fly? = null
    init { if (touch) contentDescription = "Satellite map" }
    /** Runs when the map knows its size. */
    fun ready(f: () -> Unit) { if (open) f() else todo += f }
    override fun onSizeChanged(a: Int, b: Int, c: Int, d: Int) { if (a > 0 && b > 0 && !open) { open = true; todo.forEach { it() }; todo.clear() } }
    override fun onAttachedToWindow() { super.onAttachedToWindow(); Tiles.live += this }
    override fun onDetachedFromWindow() { super.onDetachedFromWindow(); Tiles.live -= this; gone?.invoke() }
    var gone: (() -> Unit)? = null; val here get() = isAttachedToWindow
    fun s() = 256 * 2.0.pow(z)
    fun px(a: At) = ((wx(a[1]) - x) * s() + w / 2).toFloat(); fun py(a: At) = ((wy(a[0]) - y) * s() + h / 2).toFloat()
    fun un(p: Float, q: Float): At { val s = s(); val X = x + (p - w / 2) / s; val Y = y + (q - h / 2) / s; return doubleArrayOf(atan(sinh(PI * (1 - 2 * Y))) / RAD, X * 360 - 180) }
    fun see(l: List<At>, p: E = e(70, 40, 70, 40), max: Double = 18.0, ms: Int = 0) { var x0 = 9.0; var x1 = -9.0; var y0 = 9.0; var y1 = -9.0; for (a in l) { val X = wx(a[1]); val Y = wy(a[0]); x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y) }
        val n = min(max, log2(min((w - p.r - p.l) / max(x1 - x0, 1e-9), (h - p.t - p.b - foot) / max(y1 - y0, 1e-9)) / 256)); val s = 256 * 2.0.pow(n); val to = doubleArrayOf((x0 + x1) / 2 + (p.r - p.l) / 2 / s, (y0 + y1) / 2 + (p.b + foot - p.t) / 2 / s, n)
        if (ms == 0 || !moves()) { fly = null; x = to[0]; y = to[1]; z = to[2] } else fly = Fly(doubleArrayOf(x, y, z), to, SystemClock.uptimeMillis(), ms); invalidate() }
    private fun zoom(d: Double, p: Float, q: Float) { val a = un(p, q); z = (z + d).coerceIn(11.0, 19.5); val s = s(); x = wx(a[1]) - (p - w / 2) / s; y = wy(a[0]) - (q - h / 2) / s }
    private var lx = 0f; private var ly = 0f; private var far = 0f; private var gapNow = 0f
    @SuppressLint("ClickableViewAccessibility") override fun onTouchEvent(e: MotionEvent): Boolean { if (!touch) return false
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { parent.requestDisallowInterceptTouchEvent(true); fly = null; far = 0f; lx = e.x; ly = e.y }
            MotionEvent.ACTION_POINTER_DOWN -> { far = 99f; gapNow = 0f }
            MotionEvent.ACTION_POINTER_UP -> { val i = if (e.actionIndex == 0) 1 else 0; lx = e.getX(i); ly = e.getY(i); gapNow = 0f }
            MotionEvent.ACTION_MOVE -> if (e.pointerCount > 1) { val g = hypot(e.getX(0) - e.getX(1), e.getY(0) - e.getY(1)); val mx = (e.getX(0) + e.getX(1)) / 2; val my = (e.getY(0) + e.getY(1)) / 2; if (gapNow > 10) { val s = s() * U; x -= (mx - lx) / s; y -= (my - ly) / s; zoom(log2((g / gapNow).toDouble()), mx / U, my / U); invalidate() }; gapNow = g; lx = mx; ly = my }
                else { if (far <= 8) far += hypot(e.x - lx, e.y - ly) / U; if (far > 8) { val s = s() * U; x -= (e.x - lx) / s; y -= (e.y - ly) / s; invalidate() }; lx = e.x; ly = e.y }
            MotionEvent.ACTION_UP -> if (far <= 8) { performClick(); tapAt?.invoke(floatArrayOf(e.x / U, e.y / U)) } }
        return true }
    override fun performClick(): Boolean { super.performClick(); return true }
    @Volatile private var zN = 0; @Volatile private var xa = 0; @Volatile private var xb = 0; @Volatile private var ya = 0; @Volatile private var yb = 0; @Volatile private var alive = true
    /** A picture that is no longer on the screen is not loaded any more. */
    fun needs(z: Int, x: Int, y: Int) = zN == z && x in xa - 1..xb + 1 && y in ya - 1..yb + 1
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG); private val from = Rect(); private val to = RectF()
    override fun onDraw(c: Canvas) { if (width == 0) return; val f = fly; if (f != null) { val u = min(1f, (SystemClock.uptimeMillis() - f.t) / f.ms.toFloat()).toDouble(); val k = if (u < .5) 4 * u * u * u else 1 - (2 - 2 * u).pow(3) / 2; x = f.a[0] + (f.b[0] - f.a[0]) * k; y = f.a[1] + (f.b[1] - f.a[1]) * k; z = f.a[2] + (f.b[2] - f.a[2]) * k; if (u >= 1) fly = null else postInvalidateOnAnimation() }
        c.save(); c.clipRect(0, 0, width, height); c.scale(U, U); c.drawColor(0xff4a5a4f.toInt()); val w = w.toDouble(); val h = h.toDouble(); val zi = (z + log2(min(2f, U))).roundToInt().coerceIn(2, 18); val n = 1 shl zi; val s = s() / n; val x0 = x * n - w / 2 / s; val y0 = y * n - h / 2 / s
        xa = floor(x0).toInt(); xb = ceil(x0 + w / s).toInt() - 1; ya = floor(y0).toInt(); yb = ceil(y0 + h / s).toInt() - 1; zN = zi
        for (ty in ya..yb) for (tx in xa..xb) { val l = ((tx - x0) * s).toFloat(); val t = ((ty - y0) * s).toFloat(); to.set(l, t, (l + s + .6).toFloat(), (t + s + .6).toFloat()); val b = Tiles.have(zi, tx, ty); if (b != null) { c.drawBitmap(b, null, to, paint); continue }
            Tiles.ask(zi, tx, ty, this); for (u in 1..5) { val m = Tiles.have(zi - u, tx shr u, ty shr u) ?: continue; val k = 256 shr u; val q = (1 shl u) - 1; from.set((tx and q) * k, (ty and q) * k, (tx and q) * k + k, (ty and q) * k + k); c.drawBitmap(m, from, to, paint); break } }
        if (Tiles.noNet && touch) c.drawText("The satellite pictures need internet.", (w / 2).toFloat(), (h * .3).toFloat(), NOTE)
        over(c, this); c.restore() }
    companion object { private val NOTE by lazy { Paint(1).apply { color = WHITE; textSize = 16f; typeface = MED; textAlign = Paint.Align.CENTER } } }
}

/* ---------- what is drawn on the map ---------- */
private val FILL = Paint(1); private val LINE1 = pen(0, 1f); private val WAY = Path(); private val LAB by lazy { Paint(1).apply { typeface = MED; textAlign = Paint.Align.CENTER; strokeJoin = Paint.Join.ROUND } }
fun Canvas.ball(x: Float, y: Float, r: Float, fill: Int, edge: Int = WHITE, w: Float = 3f) { FILL.color = fill; drawCircle(x, y, r, FILL); if (w > 0) { LINE1.color = edge; LINE1.strokeWidth = w; LINE1.pathEffect = null; drawCircle(x, y, r, LINE1) } }
fun Canvas.drop(x: Float, y: Float, r: Float, col: Int = BAD) { WAY.rewind(); WAY.moveTo(x, y); WAY.cubicTo(x - r * .4f, y - r * .9f, x - r, y - r * 1.2f, x - r, y - r * 1.95f); WAY.arcTo(x - r, y - r * 2.95f, x + r, y - r * .95f, 180f, 180f, false); WAY.cubicTo(x + r, y - r * 1.2f, x + r * .4f, y - r * .9f, x, y); WAY.close(); FILL.color = col; drawPath(WAY, FILL); LINE1.color = WHITE; LINE1.strokeWidth = max(1.5f, r * .18f); LINE1.pathEffect = null; drawPath(WAY, LINE1); FILL.color = WHITE; drawCircle(x, y - r * 1.95f, r * .36f, FILL) }
/** A road. Points that would lie on the same spot of the screen are left out, and pieces far outside are not drawn. */
fun Canvas.road(m: Sat, l: List<At>, vararg c: Pair<Float, Int>, dots: Boolean = false) { WAY.rewind(); val s = m.s(); val w = m.w; val h = m.h; var lx = 0f; var ly = 0f; var pen = false; val n = l.size
    for (i in 0 until n) { val a = l[i]; val x = ((wx(a[1]) - m.x) * s + w / 2).toFloat(); val y = ((wyFast(a) - m.y) * s + h / 2).toFloat(); if (i == 0) { lx = x; ly = y; continue }; if (i < n - 1 && abs(x - lx) + abs(y - ly) < 2.2f) continue
        val out = (x < -40 && lx < -40) || (y < -40 && ly < -40) || (x > w + 40 && lx > w + 40) || (y > h + 40 && ly > h + 40); if (out) pen = false else { if (!pen) { WAY.moveTo(lx, ly); pen = true }; WAY.lineTo(x, y) }; lx = x; ly = y }
    LINE1.pathEffect = if (dots) DOTS else null; for ((wd, col) in c) { LINE1.color = col; LINE1.strokeWidth = wd; drawPath(WAY, LINE1) }; LINE1.pathEffect = null }
private val DOTS = DashPathEffect(floatArrayOf(2f, 8f), 0f); private val YS = HashMap<Double, Double>(8192); private fun wyFast(a: At) = YS.getOrPut(a[0]) { wy(a[0]) }
/** A field outline in the path WAY. Gives its size on the screen. */
private fun ring(m: Sat, p: List<At>): Float { WAY.rewind(); var x0 = 1e9f; var x1 = -1e9f; var y0 = 1e9f; var y1 = -1e9f; p.forEachIndexed { i, a -> val x = m.px(a); val y = m.py(a); if (i == 0) WAY.moveTo(x, y) else WAY.lineTo(x, y); x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) }; WAY.close(); return if (x1 < -60 || y1 < -60 || x0 > m.w + 60 || y0 > m.h + 60) -1f else max(x1 - x0, y1 - y0) }
private fun Canvas.edge(w1: Float, c1: Int, w2: Float, dots: DashPathEffect? = null) { LINE1.pathEffect = null; LINE1.color = c1; LINE1.strokeWidth = w1; drawPath(WAY, LINE1); LINE1.color = WHITE; LINE1.strokeWidth = w2; LINE1.pathEffect = dots; drawPath(WAY, LINE1); LINE1.pathEffect = null }
private fun Canvas.name(t: String, x: Float, y: Float, s: Float) { LAB.textSize = s; LAB.style = Paint.Style.STROKE; LAB.strokeWidth = 4f; LAB.color = INK; drawText(t, x, y, LAB); LAB.style = Paint.Style.FILL; LAB.color = WHITE; drawText(t, x, y, LAB) }
fun Canvas.shape(m: Sat, poly: List<At>, c: At, sel: Boolean, code: String? = null, kind: String = "") { val w = ring(m, poly); if (w < 0) return; FILL.color = 0x33ffffff; drawPath(WAY, FILL); edge(if (sel) 7f else if (w > 40) 5.5f else 3.6f, 0xcc17231d.toInt(), if (sel) 4f else if (w > 40) 3f else 1.8f)
    if (sel || code == null) return; val x = m.px(c); val y = m.py(c); stamp(m, x, y, kind, (w * .32f).coerceIn(14f, 24f)); if (w > 74) name(code, x, y + 37, 14f) }
fun Canvas.fshape(m: Sat, poly: List<At>, c: At, code: String, color: Int, join: Boolean, sel: Boolean) { if (ring(m, poly) < 0) return; val big = m.z > 14.6; FILL.color = color; FILL.alpha = if (join) 64 else if (big) 153 else 242; drawPath(WAY, FILL); edge(if (sel) 8f else if (big) 4.5f else 3f, 0xd914201b.toInt(), if (sel) 4.5f else if (big) 2.5f else 1.6f, if (join) JOIN else null); if (sel || m.z > 16) name(code, m.px(c), m.py(c) + 5, 15f) }
private val JOIN = DashPathEffect(floatArrayOf(5f, 4f), 0f)
fun Canvas.area(m: Sat, l: List<At>, fill: Int, line: Int, w: Float, close: Boolean) { ring(m, l); if (!close) { WAY.rewind(); l.forEachIndexed { i, a -> if (i == 0) WAY.moveTo(m.px(a), m.py(a)) else WAY.lineTo(m.px(a), m.py(a)) } } else { FILL.color = fill; drawPath(WAY, FILL) }; LINE1.pathEffect = null; LINE1.color = line; LINE1.strokeWidth = w; drawPath(WAY, LINE1) }
private class Coin(val b: Bitmap) { val s = BitmapShader(b, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP); val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { shader = s }; val m = Matrix() }
private val COINS = HashMap<String, Coin>()
/** A round picture: drawn directly as a circle, without cutting. */
fun Canvas.coin(m: Sat, name: String, x: Float, y: Float, r: Float, zoom: Float = 1f) { val b = Art.get(name, 60.d, m) ?: return; val c = COINS[name]?.takeIf { it.b === b } ?: Coin(b).also { COINS[name] = it }; val k = 2 * r * zoom / b.width; c.m.setScale(k, k); c.m.postTranslate(x - r * zoom, y - r * zoom); c.s.setLocalMatrix(c.m); drawCircle(x, y, r, c.p) }
fun Canvas.stamp(m: Sat, x: Float, y: Float, k: String, r: Float) { FILL.color = 0x8c14201b.toInt(); drawCircle(x, y, r + 1.5f, FILL); FILL.color = WHITE; drawCircle(x, y, r, FILL); val l = LIGHT[k]; if (l != null) { val s = r * 1.3f / 12; save(); translate(x - 12 * s, y - 12 * s); scale(s, s); LINE1.pathEffect = null; LINE1.color = l; LINE1.strokeWidth = 3f; drawPath(Svg.path(D.getValue(k)), LINE1); restore() } else coin(m, "i_$k", x, y, r - 1.8f, 1.2f) }
