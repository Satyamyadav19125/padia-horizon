package earth.padiahorizon.horizon

import kotlin.math.*

typealias At = DoubleArray   // latitude, longitude
const val RAD = PI / 180
fun wx(lo: Double) = (lo + 180) / 360
fun wy(la: Double) = (1 - asinh(tan(la * RAD)) / PI) / 2
fun dist(a: At, b: At) = hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * 111320 * cos(a[0] * RAD))
fun acres(p: List<At>): Double { val k = 111320 * cos(p[0][0] * RAD); var s = 0.0; for (i in p.indices) { val a = p[i]; val b = p[(i + 1) % p.size]; s += (a[1] - p[0][1]) * k * ((b[0] - p[0][0]) * 110540) - (b[1] - p[0][1]) * k * ((a[0] - p[0][0]) * 110540) }; return abs(s) / 2 / 4046.86 }
fun hit(p: List<At>, q: At): Boolean { var r = false; for (i in p.indices) { val a = p[i]; val b = p[(i + 1) % p.size]; if ((a[0] > q[0]) != (b[0] > q[0]) && q[1] < (b[1] - a[1]) * (q[0] - a[0]) / (b[0] - a[0]) + a[1]) r = !r }; return r }
fun square(c: At, m: Double): List<At> { val k = 111320 * cos(c[0] * RAD); val t = .18; return listOf(-.6 to -.42, .6 to -.42, .6 to .42, -.6 to .42).map { (x, y) -> val X = (x * cos(t) - y * sin(t)) * m; val Y = (x * sin(t) + y * cos(t)) * m; doubleArrayOf(c[0] + Y / 110540, c[1] + X / k) } }

