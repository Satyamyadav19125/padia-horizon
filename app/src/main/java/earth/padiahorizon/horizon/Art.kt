package earth.padiahorizon.horizon

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.content.res.AssetManager
import android.graphics.*
import android.os.*
import android.util.LruCache
import android.view.MotionEvent
import android.view.View
import java.util.concurrent.*
import kotlin.math.*

val MAIN = Handler(Looper.getMainLooper())
fun moves() = Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled()

/** The pictures. They are read beside the screen (never while drawing), only as big as they are shown, and the newest ones stay in memory. */
object Art {
    lateinit var assets: AssetManager
    private val work = ThreadPoolExecutor(2, 2, 5, TimeUnit.SECONDS, LinkedBlockingQueue()) { r -> Thread({ Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND + 2); r.run() }, "art") }.apply { allowCoreThreadTimeOut(true) }
    private val memory = object : LruCache<String, Bitmap>((Runtime.getRuntime().maxMemory() / 6).coerceAtMost(40L shl 20).toInt()) { override fun sizeOf(k: String, b: Bitmap) = b.width * b.height * 4 }
    private val waiting = HashMap<String, ArrayList<View>>()
    private fun wide(n: String) = when (n[0]) { 'i' -> 190; 'f' -> 170; 'g' -> 760; 'p' -> 840; else -> if (n == "a_agent") 300 else if (n == "a_helper" || n == "a_enroll" || n == "a_fix") 340 else 540 }
    private fun sample(n: String, w: Int): Int { var s = 1; while (wide(n) / (s * 2) >= w) s *= 2; return s }
    /** The picture, or null while it is being read. The view is drawn again when it is there. */
    fun get(n: String, w: Int, v: View?, soft: Int = 0): Bitmap? { val s = if (soft > 0) 8 else sample(n, max(1, w)); val k = "$n@$s~$soft"; memory.get(k)?.let { return it }
        val l = waiting[k]; if (l != null) { if (v != null && v !in l) l += v; return null }
        waiting[k] = ArrayList<View>().apply { if (v != null) add(v) }
        work.execute { val b = read(n, s, soft); MAIN.post { if (b != null) memory.put(k, b); waiting.remove(k)?.forEach { it.invalidate() } } }; return null }
    /** An unclear photo: a small copy, made soft three times. */
    private fun blur(b: Bitmap, r: Int): Bitmap { val w = b.width; val h = b.height; var a = IntArray(w * h); b.getPixels(a, 0, w, 0, 0, w, h)
        repeat(3) { for (side in 0..1) { val o = IntArray(w * h); for (y in 0 until h) for (x in 0 until w) { var p = 0; var q = 0; var z = 0; for (d in -r..r) { val c = if (side == 0) a[y * w + (x + d).coerceIn(0, w - 1)] else a[(y + d).coerceIn(0, h - 1) * w + x]; p += c shr 16 and 255; q += c shr 8 and 255; z += c and 255 }; val n = 2 * r + 1; o[y * w + x] = (255 shl 24) or (p / n shl 16) or (q / n shl 8) or z / n }; a = o } }
        return Bitmap.createBitmap(a, w, h, Bitmap.Config.ARGB_8888) }
    private fun read(n: String, s: Int, soft: Int): Bitmap? = runCatching { assets.open("art/$n.webp").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = s; if (Build.VERSION.SDK_INT >= 28 && soft == 0) inPreferredConfig = Bitmap.Config.HARDWARE }) }?.let { if (soft > 0) blur(it, soft) else it } }.getOrNull()
    fun warm(l: List<Pair<String, Int>>) = l.forEach { (n, w) -> get(n, w.d, null) }
    fun trim() = memory.trimToSize(memory.maxSize() / 3)
}
/** One picture that fills its place. r: round corner, 999 = a circle. zoom 1.18 = the picture is a little bigger than its place. */
@SuppressLint("ViewConstructor")
class Pic(c: Context, name: String, private val r: Number = 0, private val zoom: Float = 1f, private val by: Float = .5f, private val blur: Boolean = false, private val under: Int = 0) : Leaf(c) {
    var name = name; set(v) { if (field != v) { field = v; b = null; invalidate() } }
    var ring = 0f   // a white ring around a round picture
    private val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG); private val m = Matrix(); private var b: Bitmap? = null; private var w0 = 0; private var h0 = 0
    override fun onDraw(c: Canvas) { val w = width.toFloat(); val h = height.toFloat(); if (b == null || w0 != width || h0 != height) { val n = Art.get(name, max(width, (height * .8f).toInt()), this, if (!blur) 0 else if (width > 260 * U) 1 else 3); if (n != null) { b = n; w0 = width; h0 = height; val k = max(w / n.width, h / n.height) * zoom; m.setScale(k, k); m.postTranslate((w - n.width * k) / 2, (h - n.height * k) * by); p.shader = BitmapShader(n, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply { setLocalMatrix(m) } } }
        val q = min(r.toFloat() * U, min(w, h) / 2); if (b == null) { if (under != 0) { FLAT.color = under; c.drawRoundRect(0f, 0f, w, h, q, q, FLAT) }; return }
        if (ring > 0) { c.drawCircle(w / 2, h / 2, w / 2 - ring * U, p) } else if (q > 0) c.drawRoundRect(0f, 0f, w, h, q, q, p) else c.drawRect(0f, 0f, w, h, p) }
    override fun hasOverlappingRendering() = false
    companion object { private val FLAT = Paint(1) }
}

/** The word padia. Every letter is made of the ring and the bar of the logo. Size in logo units: x 32 to 264, y 5 to 107. */
class Logo {
    private val main = Paint(1); private val ring = Paint(1).apply { style = Paint.Style.STROKE; strokeWidth = 8f }; private val wet = Paint(1).apply { color = SEA }; private val wave = Path(); private val hole = Path().apply { addCircle(57f, 47f, 14.3f, Path.Direction.CW) }
    private val small = Paint(1).apply { typeface = MED; textSize = 27f }
    private fun part(t: Float, a: Float, b: Float) = ((t - a) / (b - a)).coerceIn(0f, 1f).let { 1 - (1 - it) * (1 - it) * (1 - it) }
    fun draw(c: Canvas, color: Int, second: String, t: Float = 1f, time: Float = 0f) { main.color = color; ring.color = color; small.color = color
        val bar = part(t, 0f, .2f); c.drawRect(32f, 84 - 58 * bar, 44f, 84f, main); c.drawArc(39f, 29f, 75f, 65f, 180f, 360 * part(t, .08f, .38f), false, ring)
        val up = part(t, .3f, .62f); if (up > 0) { val y = 63 - 15.5f * up; val h = 1.6f + 2.6f * (1 - up); wave.rewind(); wave.moveTo(42f, 64f); var x = 42f; while (x <= 72f) { wave.lineTo(x, y + h * sin(x / 30f * 2 * PI.toFloat() + time * 4)); x += 1.5f }; wave.lineTo(72f, 64f); wave.close(); c.save(); c.clipPath(hole); c.drawPath(wave, wet); c.restore() }
        for (n in 0..3) { val p = part(t, .5f + n * .07f, .76f + n * .07f); if (p <= 0) continue; main.alpha = (255 * p).toInt(); ring.alpha = main.alpha; c.save(); c.translate(-26 * (1 - p), 0f)
            if (n == 2) { c.drawRect(197f, 26f, 209f, 69f, main); c.drawCircle(203f, 14f, 7.2f, main) } else { val x = floatArrayOf(109f, 164f, 0f, 239f)[n]; c.drawCircle(x, 47f, 18f, ring); c.drawRect(x + 13, if (n == 1) 5f else 26f, x + 25, 69f, main) }; c.restore() }
        if (second.isNotEmpty()) { small.alpha = (255 * part(t, .8f, 1f)).toInt(); c.drawText(second, 264 - small.measureText(second), 101f, small) } }
}
class LogoView(c: Context, private val second: String) : Leaf(c) { private val logo = Logo(); init { contentDescription = "Padia Horizon" }
    override fun onDraw(c: Canvas) { val k = width / 232f; c.save(); c.scale(k, k); c.translate(-32f, -3f); logo.draw(c, INK, second); c.restore() } }

/** The opening: the P is drawn, water fills it, the name comes out of it. Then it moves to its place on the first page. This is the only long animation in the app. */
@SuppressLint("ViewConstructor")
class Splash(c: Context, private val place: () -> View?, private val done: () -> Unit) : View(c) {
    private val logo = Logo(); private var born = 0L; private var over = false; private val a = IntArray(2); private val b = IntArray(2)
    init { setOnClickListener { end() }; contentDescription = "Padia Horizon" }
    private fun end() { if (!over) { over = true; done() } }
    override fun onDetachedFromWindow() { over = true; super.onDetachedFromWindow() }
    private fun mix(a: Int, b: Int, k: Float) = (a + (b - a) * k).roundToInt()
    override fun onDraw(c: Canvas) { if (over) return; val now = SystemClock.uptimeMillis(); if (born == 0L) born = now; val ms = now - born; val t = min(1f, ms / 2300f); val o = ((ms - 2650) / 750f).coerceIn(0f, 1f); val out = if (o < .5f) 2 * o * o else 1 - (2 - 2 * o) * (2 - 2 * o) / 2
        c.drawColor(Color.argb((255 * (1 - out)).toInt(), 20, 32, 27)); val s = ((t - .45f) / .35f).coerceIn(0f, 1f).let { it * it * (3 - 2 * it) }
        var k = (1.75f + (1.06f - 1.75f) * s) * U; var x = width / 2f - (55.5f + 92.5f * s) * k; var y = height * .46f - 52 * k; val to = place()
        if (out > 0 && to != null && to.width > 0) { to.getLocationInWindow(a); getLocationInWindow(b); val q = to.width / 232f; x += (a[0] - b[0] - 32 * q - x) * out; y += (a[1] - b[1] - 3 * q - y) * out; k += (q - k) * out }
        c.save(); c.translate(x, y); c.scale(k, k); logo.draw(c, Color.rgb(mix(255, 23, out), mix(255, 35, out), mix(255, 29, out)), "Horizon", t, ms / 1000f * (1 - out)); c.restore()
        if (ms > 3420) post { end() } else postInvalidateOnAnimation() }
}

/** The sky behind the pages: the colours of the design. It is painted once, very small, and then only stretched. It costs nothing while you use the app. */
class Sky(c: Context) : View(c) {
    private var b: Bitmap? = null; private val p = Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG); private val r = Rect()
    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { if (w > 0 && h > 0) b = paint(max(8, w / 8), max(8, h / 8)) }
    private fun paint(w: Int, h: Int): Bitmap { val o = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); val c = Canvas(o); val q = Paint(Paint.DITHER_FLAG); val x = .2f; val y = -.1f; val m = max(w, h).toFloat()
        q.shader = LinearGradient(w * (.5f - .45f * x), -h * .12f * (1 + y), w * (.5f + .45f * x), h + h * .12f * (1 - y), intArrayOf(Color.rgb(190, 210, 223), Color.rgb(224, 233, 236), Color.rgb(253, 251, 241)), floatArrayOf(0f, .5f, 1f), Shader.TileMode.CLAMP); c.drawPaint(q)
        fun glow(gx: Float, gy: Float, g: Float, R: Int, G: Int, B: Int, A: Float) { q.shader = RadialGradient(gx, gy, g, intArrayOf(Color.argb((A * 255).toInt(), R, G, B), Color.argb((A * 85).toInt(), R, G, B), Color.argb(0, R, G, B)), floatArrayOf(0f, .55f, 1f), Shader.TileMode.CLAMP); c.drawPaint(q) }
        glow(w * (.2f - .75f * x), h * (.06f - .3f * y), m * .5f, 172, 198, 216, .67f); glow(w * (.78f + .75f * x + .05f * sin(1f)), h * (.3f + .4f * y), m * .42f, 255, 250, 240, .88f); glow(w * (.25f + .35f * x), h * (.58f + .2f * y + .03f), m * .3f, 255, 255, 255, .59f)
        return if (Build.VERSION.SDK_INT >= 28) o.copy(Bitmap.Config.HARDWARE, false) ?: o else o }
    override fun onDraw(c: Canvas) { r.set(0, 0, width, height); b?.let { c.drawBitmap(it, null, r, p) } }
}

/** The drawing of the pipe in the ground. 0 = the ground. With move it can be changed with the finger. */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class Pipe(c: Context, cm: Int, private val at: Float = .5f, private val big: Boolean = false, private val back: Boolean = true, private val fit: Boolean = false, private val marks: (Int) -> List<Triple<Int, String, Int>>, private val move: ((Int) -> Unit)? = null) : Leaf(c) {
    var cm = cm; set(v) { val n = v.coerceIn(-15, 14); if (n != field) { field = n; invalidate(); move?.invoke(n) } }
    private val line = pen(INK, 2.4f); private val f = Paint(1); private val dash = Paint(1).apply { style = Paint.Style.STROKE; strokeWidth = 3.5f }; private val txt = Paint(1).apply { typeface = MED; color = INK }
    init { if (move != null) { isFocusable = true; contentDescription = "Water in cm" }; if (back) cut(18) }
    override fun onInitializeAccessibilityNodeInfo(i: android.view.accessibility.AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(i); i.text = cmt(cm); if (move != null) { i.className = "android.widget.SeekBar"; i.addAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD); i.addAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD) } }
    override fun performAccessibilityAction(a: Int, b: Bundle?): Boolean { if (move != null && a == android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_FORWARD) { cm++; return true }; if (move != null && a == android.view.accessibility.AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD) { cm--; return true }; return super.performAccessibilityAction(a, b) }
    override fun onTouchEvent(e: MotionEvent): Boolean { if (move == null) return false; if (e.actionMasked == MotionEvent.ACTION_DOWN) parent.requestDisallowInterceptTouchEvent(true); if (e.actionMasked <= MotionEvent.ACTION_MOVE) cm = ((height * .5f - e.y) / (height / 37f)).roundToInt(); return true }
    override fun onDraw(c: Canvas) { val s = if (fit) min(width / 411f, height / 440f) else U; c.save(); if (fit) c.translate((width - 411 * s) / 2, (height - 440 * s) / 2); c.scale(s, s); val w = if (fit) 411f else width / U; val h = if (fit) 440f else height / U; val u = h / 37; val g = h * .5f; val x = if (fit) 180f else w * at; val r = 40f; fun y(n: Number) = g - n.toFloat() * u
        val top = y(max(-15, cm))
        f.color = 0xccffffff.toInt(); c.drawRect(0f, 0f, w, h, f); f.color = 0xffecd9b8.toInt(); c.drawRect(0f, g, w, h, f); f.color = WATER; if (cm > 0) c.drawRect(0f, top, w, g, f)
        for (k in PLANTS) { val a = w * k; c.drawLine(a, g, a, g - 11 * u, line); c.drawLine(a, g - 3 * u, a - 8, g - 8 * u, line); c.drawLine(a, g - 3 * u, a + 8, g - 8 * u, line) }
        c.drawLine(0f, g, w, g, line); f.color = WHITE; c.drawRoundRect(x - r, y(15), x + r, y(-15), 6f, 6f, f); if (cm > -15) { f.color = WATER; c.drawRoundRect(x - r, top, x + r, y(-15), 4f, 4f, f) }; c.drawRoundRect(x - r, y(15), x + r, y(-15), 6f, 6f, line)
        f.color = INK; for (k in 3..12 step 3) for (q in -1..1) c.drawCircle(x + q * .55f * r, y(-k), 2.6f, f)
        for ((n, t, col) in marks(cm)) { dash.color = if (col == 0) INK else col; dash.pathEffect = if (col == 0) DASH else null; c.drawLine(x - r - 8, y(n), x + r + 8, y(n), dash); txt.textSize = 16f; txt.textAlign = Paint.Align.LEFT; c.drawText(t, x + r + 14, if (n != 0) y(n) + (if (n > 0) -7 else 6) else g + 21, txt) }
        if (big) { f.color = GOLD; c.drawRect(x - r - 12, top - 2.5f, x + r + 12, top + 2.5f, f); c.drawRoundRect(x + r + 12, top - 21, x + r + 98, top + 21, 12f, 12f, f); txt.textSize = 19f; txt.textAlign = Paint.Align.CENTER; c.drawText(cmt(cm), x + r + 55, top + 7, txt) }
        c.restore() }
    companion object { private val PLANTS = floatArrayOf(.07f, .19f, .81f, .93f); private val DASH = DashPathEffect(floatArrayOf(6f, 6f), 0f) }
}
/** A thin bar that fills up. */
class Bar(c: Context, private val under: Int, private val over: Int = WATER, var part: Float = 0f) : Leaf(c) { private val p = Paint(1); fun to(f: Float) { if (abs(f - part) * width >= 1f) { part = f; invalidate() } }
    override fun onDraw(c: Canvas) { val h = height.toFloat(); val r = min(h / 2, 4 * U); p.color = under; c.drawRoundRect(0f, 0f, width.toFloat(), h, r, r, p); if (part > 0) { p.color = over; c.drawRoundRect(0f, 0f, width * part.coerceAtMost(1f), h, r, r, p) } } }
