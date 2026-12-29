package earth.padiahorizon.horizon

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.text.*
import android.view.*
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.*
import kotlin.math.*

/* The page is designed 411 units wide. U = how many pixels one unit has on this phone, so every phone shows the same picture. */
var U = 1f
val Int.d get() = (this * U).roundToInt()
val Float.d get() = (this * U).roundToInt()
const val FULL = -1; const val WRAP = -2
const val INK = 0xff17231d.toInt(); const val WHITE = -1; const val GO = 0xff1d6c94.toInt(); const val SEA = 0xff3fa6d3.toInt(); const val WATER = 0xff3f93bd.toInt(); const val GOOD = 0xff1d7a4c.toInt(); const val BAD = 0xffb8321c.toInt()
const val GOLD = 0xfff0b557.toInt(); const val MINT = 0xffcfe8d8.toInt(); const val PALE = 0xffdcecf3.toInt(); const val EDGE = 0xff6b8799.toInt(); const val SOFT = 0xffc9d6dd.toInt(); const val LINK = 0xff14506f.toInt(); const val BLUE = 0xff2f7de1.toInt()
lateinit var REG: Typeface; lateinit var MED: Typeface

/** Space around or inside, in the order top, right, bottom, left. */
class E(val t: Float, val r: Float, val b: Float, val l: Float)
fun e(t: Number = 0, r: Number = 0, b: Number = 0, l: Number = 0) = E(t.toFloat(), r.toFloat(), b.toFloat(), l.toFloat())
fun e2(y: Number, x: Number) = e(y, x, y, x)
val E0 = e()

/** A view that never takes more room than it was given. (A plain Android view takes everything it can get.) */
open class Leaf(c: Context) : View(c) { private fun one(s: Int, m: Int) = when (MeasureSpec.getMode(s)) { MeasureSpec.EXACTLY -> MeasureSpec.getSize(s); MeasureSpec.AT_MOST -> min(m, MeasureSpec.getSize(s)); else -> m }
    override fun onMeasure(a: Int, b: Int) = setMeasuredDimension(one(a, suggestedMinimumWidth), one(b, suggestedMinimumHeight)) }

/** Text with the same line height as in the design. Much lighter than a TextView: it keeps one finished layout and only draws it. */
@SuppressLint("ViewConstructor")
class T(c: Context, t: CharSequence, size: Float, bold: Boolean, color: Int, private val lh: Float, private val align: Layout.Alignment, track: Float) : View(c) {
    val paint = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { typeface = if (bold) MED else REG; textSize = size * U; this.color = color; letterSpacing = track }
    private val line = (size * lh * U).roundToInt(); private val fm = paint.fontMetricsInt; private val extra = line - (fm.descent - fm.ascent)
    private var lay: StaticLayout? = null; private var want = -1
    var text: CharSequence = t; set(v) { if (field.toString() == v.toString()) return; field = v; lay = null; want = -1; word = -1; requestLayout(); invalidate() }
    fun bold(b: Boolean) { val f = if (b) MED else REG; if (paint.typeface !== f) { paint.typeface = f; lay = null; want = -1; word = -1; requestLayout(); invalidate() } }
    private fun wide(): Int { if (want < 0) want = ceil(Layout.getDesiredWidth(text, paint)).toInt(); return want }
    private var word = -1; private fun longest(): Int { if (word < 0) word = ceil(text.split(' ', '\n').maxOf { paint.measureText(it) }).toInt(); return word }
    private fun make(w0: Int): StaticLayout { val w = if (align == Layout.Alignment.ALIGN_CENTER) max(w0, longest()) else w0; lay?.let { if (it.width == w) return it }; return StaticLayout.Builder.obtain(text, 0, text.length, paint, max(0, w)).setAlignment(align).setIncludePad(false).setLineSpacing(extra.toFloat(), 1f).build().also { lay = it } }
    override fun onMeasure(ws: Int, hs: Int) { val m = MeasureSpec.getMode(ws); val s = MeasureSpec.getSize(ws); val p = paddingLeft + paddingRight
        val w = when (m) { MeasureSpec.EXACTLY -> s; MeasureSpec.AT_MOST -> min(s, wide() + p); else -> wide() + p }
        val n = if (text.isEmpty()) 0 else make(w - p).lineCount; val h = max(suggestedMinimumHeight, n * line + paddingTop + paddingBottom); setMeasuredDimension(w, if (MeasureSpec.getMode(hs) == MeasureSpec.EXACTLY) MeasureSpec.getSize(hs) else h) }
    override fun getBaseline() = paddingTop + (extra shr 1) - fm.ascent
    override fun onDraw(c: Canvas) { if (text.isEmpty()) return; val l = make(width - paddingLeft - paddingRight); c.save(); c.translate(paddingLeft + (width - paddingLeft - paddingRight - l.width) / 2f, paddingTop + max(0f, (height - paddingTop - paddingBottom - l.lineCount * line) / 2f) * (if (middle) 1 else 0) + (extra shr 1)); l.draw(c); c.restore() }
    var middle = false
    override fun onInitializeAccessibilityNodeInfo(i: AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(i); i.text = text }
    override fun hasOverlappingRendering() = false
}

/** A row or a column. */
open class Box(c: Context, vertical: Boolean) : LinearLayout(c) {
    var squeeze = false; init { orientation = if (vertical) VERTICAL else HORIZONTAL; isBaselineAligned = false; clipChildren = false; clipToPadding = false }
    override fun setPressed(p: Boolean) { super.setPressed(p); if (squeeze) { val s = if (p) .985f else 1f; scaleX = s; scaleY = s } }
    override fun dispatchSetPressed(p: Boolean) {}
    override fun onInitializeAccessibilityNodeInfo(i: AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(i); if (hasOnClickListeners()) i.className = "android.widget.Button" }
}
private class Gap(private val s: Int) : Drawable() { override fun draw(c: Canvas) {}; override fun getIntrinsicWidth() = s; override fun getIntrinsicHeight() = s; override fun setAlpha(a: Int) {}; override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("Needed by Android") override fun getOpacity() = PixelFormat.TRANSPARENT }
fun LinearLayout.gap(s: Number) { dividerDrawable = Gap(s.toFloat().d); showDividers = LinearLayout.SHOW_DIVIDER_MIDDLE }
/** A thin line at the bottom, like border-bottom in the design. */
class Under(private val color: Int = INK) : Drawable() { private val p = Paint().also { it.color = color }; override fun draw(c: Canvas) { val h = max(1, 1.d); c.drawRect(bounds.left.toFloat(), (bounds.bottom - h).toFloat(), bounds.right.toFloat(), bounds.bottom.toFloat(), p) }; override fun setAlpha(a: Int) {}; override fun setColorFilter(f: ColorFilter?) {}
    @Deprecated("Needed by Android") override fun getOpacity() = PixelFormat.TRANSLUCENT }
fun bg(fill: Int, r: Number = 0, line: Int = 0, lw: Number = 2, dash: Float = 0f) = GradientDrawable().apply { setColor(fill); cornerRadius = r.toFloat() * U; if (line != 0) setStroke(max(1, lw.toFloat().d), line, dash * U, dash * U) }
fun bgTop(fill: Int, r: Number) = GradientDrawable().apply { setColor(fill); val q = r.toFloat() * U; cornerRadii = floatArrayOf(q, q, q, q, 0f, 0f, 0f, 0f) }
fun View.pad(p: E) = setPadding(p.l.d, p.t.d, p.r.d, p.b.d)
/** Cuts everything inside to a round corner (done by the graphics chip, no extra layer). */
fun View.cut(r: Number) { val q = r.toFloat() * U; outlineProvider = object : ViewOutlineProvider() { override fun getOutline(v: View, o: Outline) = o.setRoundRect(0, 0, v.width, v.height, q) }; clipToOutline = true }
fun View.tap(name: String? = null, f: () -> Unit) { if (name != null) contentDescription = name; setOnClickListener { f() } }

private fun size(v: Number): Int { val f = v.toFloat(); return if (f < 0) f.toInt() else f.d }
fun <V : View> LinearLayout.put(v: V, w: Number? = null, h: Number = WRAP, wt: Float = 0f, m: E = E0, g: Int = -1): V { val up = orientation == LinearLayout.VERTICAL
    addView(v, LinearLayout.LayoutParams(if (!up && wt > 0) 0 else size(w ?: if (up) FULL else WRAP), if (up && wt > 0 && h == WRAP) 0 else size(h), wt).apply { setMargins(m.l.d, m.t.d, m.r.d, m.b.d); gravity = g }); return v }
fun <V : View> FrameLayout.lay(v: V, w: Number = FULL, h: Number = FULL, g: Int = Gravity.TOP or Gravity.START, m: E = E0): V { addView(v, FrameLayout.LayoutParams(size(w), size(h), g).apply { setMargins(m.l.d, m.t.d, m.r.d, m.b.d) }); return v }
val LEFT: Layout.Alignment = Layout.Alignment.ALIGN_NORMAL; val MID: Layout.Alignment = Layout.Alignment.ALIGN_CENTER; val RIGHT: Layout.Alignment = Layout.Alignment.ALIGN_OPPOSITE
fun View.t(t: CharSequence, size: Number, bold: Boolean = false, color: Int = INK, lh: Number = 1.35f, align: Layout.Alignment = LEFT, track: Float = 0f) = T(context, t, size.toFloat(), bold, color, lh.toFloat(), align, track)
fun LinearLayout.text(s: CharSequence, size: Number, bold: Boolean = false, color: Int = INK, lh: Number = 1.35f, m: E = E0, w: Number? = null, wt: Float = 0f, align: Layout.Alignment = LEFT, track: Float = 0f, g: Int = -1): T = put(t(s, size, bold, color, lh, align, track), w, WRAP, wt, m, g)
fun LinearLayout.col(w: Number? = null, h: Number = WRAP, wt: Float = 0f, m: E = E0, p: E = E0, bg: Drawable? = null, g: Int = -1, inner: Int = 0, f: Box.() -> Unit = {}): Box = put(Box(context, true).apply { if (inner != 0) gravity = inner; if (bg != null) background = bg; pad(p); f() }, w, h, wt, m, g)
fun LinearLayout.row(w: Number? = null, h: Number = WRAP, wt: Float = 0f, m: E = E0, p: E = E0, bg: Drawable? = null, g: Int = -1, inner: Int = Gravity.CENTER_VERTICAL, f: Box.() -> Unit = {}): Box = put(Box(context, false).apply { gravity = inner; if (bg != null) background = bg; pad(if (bg is Under) e(p.t, p.r, p.b + 1, p.l) else p); f() }, w, h, wt, m, g)
fun LinearLayout.space(h: Number) = put(Leaf(context), 1, h)
/** Takes the room that is left, at least 14 units. */
fun LinearLayout.grow() = put(Leaf(context).apply { minimumHeight = 14.d }, 1, WRAP, 1f)
open class Frame(c: Context) : FrameLayout(c) { init { clipChildren = false; clipToPadding = false } }
/** Some words of a sentence in the stronger letters: "**Now:** dry down". */
fun rich(s: String, size: Number? = null): CharSequence { val p = s.split("**"); if (p.size < 3) return s; val b = SpannableStringBuilder(); p.forEachIndexed { i, x -> val a = b.length; b.append(x); if (i % 2 == 1 && x.isNotEmpty()) b.setSpan(Strong(size?.toFloat()), a, b.length, 0) }; return b }
private class Strong(private val size: Float?) : android.text.style.MetricAffectingSpan() { override fun updateDrawState(p: TextPaint) = updateMeasureState(p); override fun updateMeasureState(p: TextPaint) { p.typeface = MED; if (size != null) p.textSize = size * U } }

/* ---------- lines from the design (SVG) ---------- */
object Svg {
    private val memory = HashMap<String, Path>()
    fun path(d: String) = memory.getOrPut(d) { read(d) }
    private fun read(d: String): Path { val p = Path(); var i = 0; var cmd = 'M'; var x = 0f; var y = 0f; var sx = 0f; var sy = 0f; var hx = 0f; var hy = 0f; var curve = false
        fun skip() { while (i < d.length && (d[i] == ' ' || d[i] == ',')) i++ }
        fun more(): Boolean { skip(); return i < d.length && (d[i].isDigit() || d[i] == '-' || d[i] == '.') }
        fun num(): Float { skip(); val a = i; if (d[i] == '-') i++; var dot = false; while (i < d.length && (d[i].isDigit() || d[i] == '.' && !dot)) { if (d[i] == '.') dot = true; i++ }; return d.substring(a, i).toFloat() }
        while (true) { skip(); if (i >= d.length) break; if (d[i].isLetter()) { cmd = d[i]; i++ }; if (cmd == 'Z' || cmd == 'z') { p.close(); x = sx; y = sy; curve = false; continue }
            do { val r = cmd.isLowerCase(); val ox = if (r) x else 0f; val oy = if (r) y else 0f
                when (cmd.uppercaseChar()) {
                    'M' -> { x = ox + num(); y = oy + num(); p.moveTo(x, y); sx = x; sy = y; cmd = if (r) 'l' else 'L' }
                    'L' -> { x = ox + num(); y = oy + num(); p.lineTo(x, y) }
                    'H' -> { x = ox + num(); p.lineTo(x, y) }; 'V' -> { y = oy + num(); p.lineTo(x, y) }
                    'C' -> { val a = ox + num(); val b = oy + num(); val c = ox + num(); val e = oy + num(); x = ox + num(); y = oy + num(); p.cubicTo(a, b, c, e, x, y); hx = c; hy = e }
                    'S' -> { val a = if (curve) 2 * x - hx else x; val b = if (curve) 2 * y - hy else y; val c = ox + num(); val e = oy + num(); x = ox + num(); y = oy + num(); p.cubicTo(a, b, c, e, x, y); hx = c; hy = e }
                    'A' -> { val rx0 = num(); val ry0 = num(); num(); val big = num() != 0f; val sweep = num() != 0f; val nx = ox + num(); val ny = oy + num(); arc(p, x, y, nx, ny, rx0, ry0, big, sweep); x = nx; y = ny }
                    else -> error("path $cmd") }; curve = cmd in "CcSs" } while (more()) }
        return p }
    private fun arc(p: Path, x1: Float, y1: Float, x2: Float, y2: Float, rx0: Float, ry0: Float, big: Boolean, sweep: Boolean) { var rx = rx0; var ry = ry0; val dx = (x1 - x2) / 2; val dy = (y1 - y2) / 2; val l = dx * dx / (rx * rx) + dy * dy / (ry * ry); if (l > 1) { rx *= sqrt(l); ry *= sqrt(l) }
        val k = sqrt(max(0f, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx))) * (if (big == sweep) -1 else 1); val cx = k * rx * dy / ry; val cy = -k * ry * dx / rx
        val a = atan2((dy - cy) / ry, (dx - cx) / rx); val b = atan2((-dy - cy) / ry, (-dx - cx) / rx); var s = Math.toDegrees((b - a).toDouble()).toFloat(); if (sweep && s < 0) s += 360 else if (!sweep && s > 0) s -= 360
        val mx = cx + (x1 + x2) / 2; val my = cy + (y1 + y2) / 2; p.arcTo(RectF(mx - rx, my - ry, mx + rx, my + ry), Math.toDegrees(a.toDouble()).toFloat(), s) }
}
fun pen(color: Int, w: Float) = Paint(1).apply { this.color = color; style = Paint.Style.STROKE; strokeWidth = w; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
/** A line icon, 24 by 24 in the design. */
class Icon(c: Context, d: String, private val size: Number, color: Int = INK, w: Float = 2.2f, private val fill: Boolean = false, private val turn: Float = 0f) : View(c) {
    private var p = Svg.path(d); private val line = pen(color, w); fun set(d: String) { p = Svg.path(d); invalidate() }
    override fun onMeasure(a: Int, b: Int) = setMeasuredDimension(size.toFloat().d, size.toFloat().d)
    override fun onDraw(c: Canvas) { val k = width / 24f; c.save(); c.scale(k, k); if (turn != 0f) c.rotate(turn, 12f, 12f); if (fill) { line.style = Paint.Style.FILL_AND_STROKE }; c.drawPath(p, line); c.restore() }
}
fun LinearLayout.icon(d: String, size: Number = 24, color: Int = INK, m: E = E0) = put(Icon(context, d, size, color), size, size, 0f, m)

/** Scrolls up and down. Remembers where it was when the same page is drawn again. */
@SuppressLint("ViewConstructor")
class Scroll(c: Context, private var first: Int = 0) : ScrollView(c) {
    var moved: ((Int) -> Unit)? = null; var most = 0f; var hole = 0
    /** Above the list there is a map: a touch there belongs to the map. */
    override fun dispatchTouchEvent(e: MotionEvent) = if (e.actionMasked == MotionEvent.ACTION_DOWN && e.y < hole - scrollY) false else super.dispatchTouchEvent(e)
    init { isVerticalScrollBarEnabled = false; isFillViewport = true; clipChildren = true; overScrollMode = OVER_SCROLL_IF_CONTENT_SCROLLS }
    override fun onMeasure(a: Int, b: Int) = super.onMeasure(a, if (most > 0) MeasureSpec.makeMeasureSpec((MeasureSpec.getSize(b) * most).toInt(), MeasureSpec.AT_MOST) else b)
    override fun onLayout(ch: Boolean, l: Int, t: Int, r: Int, b: Int) { super.onLayout(ch, l, t, r, b); if (first > 0) { scrollTo(0, first); first = 0 }; moved?.invoke(scrollY) }
    override fun onScrollChanged(l: Int, t: Int, ol: Int, ot: Int) { super.onScrollChanged(l, t, ol, ot); moved?.invoke(t) }
}
/** A long list: the rows that can be seen are made now, the others a few at a time in the next pictures, so the page opens at once. */
fun <X> Box.many(l: List<X>, y: Int, first: Int = 10, f: Box.(X) -> Unit) = col { val n = if (y > 0) l.size else min(first, l.size); for (i in 0 until n) f(l[i]); if (n < l.size) MAIN.post(object : Runnable { var i = n; override fun run() { if (!isAttachedToWindow) return; repeat(5) { if (i < l.size) f(l[i++]) }; if (i < l.size) postOnAnimation(this) } }) }
/** Two or more equal columns, every row as high as its highest tile. Tiles can move to another place without being built again. */
class Grid(c: Context, private val n: Int, private val gap: Number, private val high: Number) : ViewGroup(c) {
    override fun onMeasure(ws: Int, hs: Int) { val w = MeasureSpec.getSize(ws); val g = gap.toFloat().d; val cw = (w - g * (n - 1)) / n; val h = high.toFloat().d; for (i in 0 until childCount) getChildAt(i).measure(MeasureSpec.makeMeasureSpec(cw, MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(h, MeasureSpec.EXACTLY)); val rows = (childCount + n - 1) / n; setMeasuredDimension(w, max(0, rows * h + (rows - 1) * g)) }
    override fun onLayout(ch: Boolean, l: Int, t: Int, r: Int, b: Int) { val g = gap.toFloat().d; val h = high.toFloat().d; for (i in 0 until childCount) getChildAt(i).let { val x = i % n * (it.measuredWidth + g); val y = i / n * (h + g); it.layout(x, y, x + it.measuredWidth, y + h) } }
    /** Shows these views in this order; the ones that are already here stay as they are. */
    fun show(l: List<View>) { if (l.size == childCount && l.indices.all { getChildAt(it) === l[it] }) return; val keep = l.toHashSet(); for (i in childCount - 1 downTo 0) if (getChildAt(i) !in keep) removeViewAt(i)
        l.forEachIndexed { i, v -> if (getChildAt(i) !== v) { if (v.parent === this) { detachViewFromParent(v); attachViewToParent(v, i, v.layoutParams) } else addView(v, i) } }; requestLayout(); invalidate() }
}
