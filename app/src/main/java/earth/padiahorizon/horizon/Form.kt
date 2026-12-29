package earth.padiahorizon.horizon

import java.util.*

/* The project enrollment of Padia Farmers 0.15: same questions, same names of the answers, written for the field assistant who sits with the farmer. */
class Season(val y: Int, val s: Char) { val id = "${y}_$s"; val t = when (s) { 'r' -> "Rabi ${y - 1}-${y % 100}"; 'k' -> "Kharif $y"; else -> "Zaid $y" } }
typealias Opts = List<Pair<String, String>>
class Q(val id: String, val k: String, val t: String, val hint: String = "", val o: Opts = listOf(), val bad: ((Any) -> String)? = null, val from: Double = 0.0, val by: Double = .5, val unit: String = "", val max: Int = 80, val digits: Boolean = false, val ex: String? = null, val what: String = "", val cover: Boolean = false, val tall: Boolean = false, val all: Boolean = false, val free: Boolean = false, val s: Season? = null, val copy: String? = null, val m: Int = 0, val after: String? = null, val c: String = "", val l: List<String> = listOf()) { val asks get() = k != "head" && k != "known" && k != "note" }
class Pg(val who: String, val qs: List<Q>)
class Sec(val id: String, val t: String, val p: List<Pg>, val free: Boolean = false)

private val NOW_ = GregorianCalendar(); val YEAR = NOW_[Calendar.YEAR] + if (NOW_[Calendar.MONTH] >= 9) 1 else 0
val MONTHS = mapOf('k' to "June to October", 'r' to "November to April", 'z' to "March to June")
fun opts(s: String): Opts = s.split('|').map { val i = it.indexOf('='); if (i < 0) it to it else it.take(i) to it.drop(i + 1) }
val YESNO = opts("yes=Yes|no=No")
private val CROPS = mapOf('k' to "paddy=Paddy|basmati=Basmati paddy|maize=Maize|cotton=Cotton|soybean=Soybean|pulses=Pulses|groundnut=Groundnut|sugarcane=Sugarcane|vegetables=Vegetables|fodder=Fodder", 'r' to "wheat=Wheat|mustard=Mustard|gram=Gram|potato=Potato|paddy=Paddy|maize=Maize|pulses=Pulses|sugarcane=Sugarcane|vegetables=Vegetables|fodder=Fodder", 'z' to "pulses=Pulses|maize=Maize|paddy=Paddy|vegetables=Vegetables|groundnut=Groundnut|sugarcane=Sugarcane|fodder=Fodder")
fun cropsOf(s: Char) = opts(CROPS[s] + "|other=Other|fallow=No crop|dk=The farmer does not know")
fun cropName(c: String) = (cropsOf('k') + cropsOf('r')).firstOrNull { it.first == c }?.second ?: c
private val VAR = mapOf("paddy" to "Swarna|MTU 1010|IR 64|BPT 5204|PR 126|PR 121|PR 131|Pusa 44|Hybrid", "basmati" to "Pusa Basmati 1121|Pusa Basmati 1509|Pusa Basmati 1718|CSR 30", "wheat" to "HD 2967|HD 3086|DBW 187|PBW 826|Lok 1", "maize" to "PMH 1|DKC 9108|DHM 117|Hybrid", "pulses" to "Green gram (moong)|Black gram (urad)|Pigeon pea (arhar)|Lentil (masoor)", "mustard" to "Giriraj|RH 725|Pusa Bold|Varuna", "potato" to "Kufri Jyoti|Kufri Pukhraj|Kufri Bahar", "vegetables" to "Tomato|Onion|Chilli|Brinjal|Okra|Cauliflower|Peas")
fun varieties(c: String) = opts((VAR[c]?.plus("|") ?: "") + "Local variety|dk=The farmer does not know")
val FOOD = mapOf("urea" to Pair("Urea", 45), "dap" to Pair("DAP", 50), "ssp" to Pair("Single super phosphate (SSP)", 50), "mop" to Pair("Potash (MOP)", 50), "zinc" to Pair("Zinc", 10))
fun foods(c: String) = if (rice(c)) listOf("urea", "dap", "zinc", "mop") else if (c in listOf("pulses", "soybean", "gram", "fodder")) listOf("urea", "dap", "ssp") else listOf("urea", "dap", "ssp", "mop", "zinc")
private val IDS = opts("aadhaar=Aadhaar card|farmer_id=Farmer ID (AgriStack)|voter=Voter card|kcc=Kisan Credit Card|ration=Ration card|licence=Driving licence|pan=PAN card|other=Other")
fun rice(c: String) = c == "paddy" || c == "basmati"
@Suppress("UNCHECKED_CAST") fun many(v: Any?): List<String> = v as? List<String> ?: listOf()
@Suppress("UNCHECKED_CAST") fun corners(v: Any?): List<At> = v as? List<At> ?: listOf()
fun dbl(v: Any?): Double = (v as? Number)?.toDouble() ?: 0.0
fun grown(a: Map<String, Any?>, k: String) = many(a[k]).filter { it != "fallow" && it != "dk" }
/** What the farmer already said alone in Padia Farmers. */
class Pre(val k: String, val t: String, val o: Opts?)
val PRE = listOf(Pre("acres", "Acres of paddy", null), Pre("water", "Water comes from", opts("pump=Pump|canal=Canal|rain=Rain only")), Pre("years", "Years of paddy here", opts("all=${YEAR - 3}, ${YEAR - 2}, ${YEAR - 1}|some=Not every year|none=In none of the last three years")), Pre("before", "10 years ago", opts("farm=Field|wild=Forest|wet=Wetland|dunno=Not known")), Pre("other", "In another carbon project", opts("free=No|flag=Yes|dunno=Not known")), Pre("did_awd", "AWD done here before", opts("no=No|yes=Yes")), Pre("plant", "Planting", opts("hand=By hand|mach=By machine|seed=Direct seeding")))
fun preText(f: Task, p: Pre) = if (p.o == null) ac(f.acres) else p.o.first { it.first == f.pre[p.k] }.second
fun ruledOut(p: Map<String, Any>) = listOfNotNull("The field gets only rain water. AWD needs a pump or a canal.".takeIf { p["water"] == "rain" }, "No paddy was grown here in the last three years.".takeIf { p["years"] == "none" }, "This land was forest or wetland 10 years ago.".takeIf { p["before"] == "wild" || p["before"] == "wet" }, "This land is already in another carbon project.".takeIf { p["other"] == "flag" }, "AWD is already done on this land.".takeIf { p["did_awd"] == "yes" })

private fun pg(who: String, vararg qs: Q?) = Pg(who, qs.filterNotNull())
private val id4 = { v: Any -> if (Regex("[A-Za-z0-9]{4}").matches(v as String)) "" else "Write only the last 4 numbers or letters." }
private val long = { v: Any -> if ((v as String).trim().length > 2) "" else "Write the full name." }
private val tel = { v: Any -> if (Regex("\\d{10}").matches(v as String)) "" else "A mobile number has 10 numbers." }
private fun must(w: String, t: String) = { v: Any -> if (v == w) "" else t }

fun sections(f: Task): List<Sec> { val n = f.first; val a = f.a; val helper = a["respondent"] != null && a["respondent"] != "farmer"; val yes = a["consent"] != "no"; val rent = a["land_holder"] != null && a["land_holder"] != "owner"; val r = if (helper) ((a["resp_name"] as? String)?.ifEmpty { null } ?: "the helper").substringBefore(' ') else n; val holder = a["land_holder"]
    val land = if (dbl(a["project_land"]) > 0) dbl(a["project_land"]) else f.acres
    fun ident(p: String, w: String) = listOf(pg("ask", Q(p + "id_type", "list", "Which ID card does $w have?", o = IDS), Q(p + "id_last4", "text", "Last 4 numbers or letters of the card", "Never write the full number.", max = 4, bad = id4, ex = "4821")), pg("do", Q(p + "id_photo", "photo", "Take a photo of the ID card of $w", what = "ID card", cover = a[p + "id_type"] == "aadhaar")))
    fun crops(y: Int, key: String, plan: Boolean) = listOf('k', 'r', 'z').mapIndexed { i, s -> Season(if (plan && i > 0) y + 1 else y, s) }.map { it to key + it.id }
    fun each(l: List<Pair<Season, String>>, one: (Season, String) -> Q, two: (Season, String) -> List<Pg>) = l.flatMap { (s, k) -> listOf(pg("ask", one(s, k))) + grown(a, k).flatMap { two(s, it) } }
    val s = listOf(
        Sec("reg", "The farmer", listOf(
            pg("do", Q("", "known", "Compare the name and the phone number"), Q("met", "yes", "Is this ${f.who}?", bad = must("yes", "Find the right farmer first. Go back to the list."))),
            pg("do", Q("spot", "place", "Stand at the home of $n", "Press the button. The phone fills in the village."), Q("state", "text", "State", max = 40), Q("district", "text", "District", max = 40), Q("block", "text", "Block", max = 40), Q("village", "text", "Village", max = 40)),
            pg("read", Q("pre", "pre", "$n answered this alone. Is it still right?", "Read each line aloud. Tap a line to correct it.")))),
        Sec("project", "Project KYC", listOfNotNull(
            pg("do", Q("respondent", "pick", "Who is answering you?", o = listOf("farmer" to f.who, "family" to "Family member", "manager" to "Farm manager", "other" to "Another person"))),
            if (helper) pg("ask", Q("resp_name", "text", "Name of this person", bad = long, ex = "Anil " + f.who.substringAfter(' ')), Q("resp_phone", "phone", "Mobile number of this person", bad = tel, ex = "5500000002")) else null) + (if (helper) ident("resp_", r) else ident("", n)) + listOfNotNull(
            pg("read", Q("carbon_note", "note", "About the AWD project", l = listOf("You are joining an AWD project. AWD means: the paddy field dries a little before you give water again.", "This saves water. It also reduces methane, a gas that warms the earth.", "The saved gas is measured and checked. It can then be sold as carbon credits, and you get a part of the money.", "The amount of money is not fixed. It is paid only after the check and the sale.")), Q("understood", "yes", "Did $r understand this?", bad = must("yes", "Explain it again before you go on."))),
            pg("ask", Q("project_land", "count", "How many acres does $n want to put in the project?", "$n grows paddy on ${ac(f.acres)}.", unit = "acres", from = f.acres)),
            pg("read", Q("consent_note", "note", "The consent", l = listOf("We ask about you, your farm and your crops, and we mark your field on a map.", "During the season our team visits the field and measures the water.", "We use this information only for the project. Your name and your ID are kept private.", "The programme is completely voluntary.")), Q("consent", "yes", "Does $r agree?")),
            if (!yes) pg("ask", Q("refusal_reason", "pick", "Why does $r not agree?", o = opts("not_interested=Does not want to join|family=Will ask the family first|data_worry=Does not want to share details|trust=Needs more information|other=Another reason"))) else null,
            if (yes) pg("ask", Q("data_sharing", "yes", "An independent auditor checks the project. May the auditor see the records of the farm?", bad = must("yes", "Without this permission the farm cannot join the project."))) else null,
            if (yes) pg("give", Q("agree_steps", "many", "Read each point and tick it", "If $r cannot read, read each point aloud.", all = true, o = opts("awd=I will do AWD on this farm|pipes=AWD pipes may be put in my field|visits=The team may visit, measure and take photos|training=I will take the AWD training|credits=The carbon credits of this land go to the project|one_project=This land will not join another carbon project"), bad = { v -> if (many(v).size > 5) "" else "All points must be ticked. Without them the farm cannot join." })) else null,
            if (yes) pg("give", Q("agreement_note", "note", "The agreement", l = listOf("This agreement is between you and ____________ (project developer).", "1. I join by my own choice and do AWD on the land in this form.", "2. AWD pipes, visits, measuring and photos are allowed on this land.", "3. The carbon credits of this land go to the project developer. The land joins no other carbon project.", "4. The project developer gives training and help, and pays me the agreed part of the money.", "5. What I have written here is true.")), Q("agree_sign", "sign", "$r signs here")) else null)),
        Sec("farm", "Farmer and farm KYC", listOf(pg("ask", Q("gender", "pick", "Is $n a man or a woman?", o = opts("m=Man|f=Woman|o=Other")), Q("age", "count", "How old is $n?", unit = "years", from = 40.0, by = 1.0, bad = { v -> if (dbl(v) in 18.0..100.0) "" else "The age must be from 18 to 100." }))) + (if (helper) ident("", n) else listOf()) + listOfNotNull(
            pg("ask", Q("bank_holder", "text", "Name on the bank account", "The project money comes to this account.", bad = long, ex = f.who), Q("bank_account", "text", "Bank account number", max = 20, digits = true, bad = { v -> if (Regex("\\d{6,20}").matches(v as String)) "" else "Write only the numbers of the account." }, ex = "000000001234"), Q("bank_ifsc", "text", "IFSC code", "It is in the passbook.", max = 11, bad = { v -> if (Regex("[A-Za-z]{4}0[A-Za-z0-9]{6}").matches(v as String)) "" else "An IFSC code has 11 letters and numbers. The fifth is 0." }, ex = "DEMO0001234")),
            pg("do", Q("bank_photo", "photo", "Take a photo of the passbook", what = "Passbook")),
            pg("ask", Q("parcel_acres", "count", "How many acres is this land in all?", "In the project: ${ac(land)}", unit = "acres", from = land, bad = { v -> if (dbl(v) >= dbl(a["project_land"])) "" else "This is less than the land in the project." })),
            pg("do", Q("map", "map", "Mark the field with $n", "Walk around it together, or tap the corners on the map.")),
            pg("ask", Q("land_holder", "pick", "Whose land is it?", o = listOf("owner" to "$n\u2019s own land", "family" to "Family land, in another name", "tenant" to "Rented or shared land", "mixed" to "Some own, some rented"))),
            if (rent) pg("ask", Q("landowner_name", "text", "Name of the land owner", bad = long, ex = "Hari Mishra"), Q("landowner_phone", "phone", "Mobile number of the land owner", bad = tel, ex = "5500000003")) else null,
            if (holder == "tenant" || holder == "mixed") pg("ask", Q("lease_season", "yes", "Will $n farm this land for the whole season?")) else null,
            if (rent) pg("ask", Q("carbon_to", "pick", "Who gets the project money?", o = listOf("farmer" to n, "owner" to "The land owner", "shared" to "Both"))) else null,
            if (rent) pg("read", Q("noc_note", "note", "Letter of the land owner (NOC)", l = listOf("I own this land. This land may join the AWD project.", "AWD pipes and visits of the team are allowed on it.", "The project money is paid as written in this form. I will not ask for anything more.")), Q("noc_agrees", "pick", "Does the land owner agree?", o = opts("yes=Yes|no=No|later=Not asked yet"))) else null,
            if (rent && a["noc_agrees"] == "yes") pg("give", Q("noc_sign", "sign", "The land owner signs here")) else null,
            pg("ask", Q("land_record_type", "list", "Name of the land record", o = opts("khatian=Khatian (Record of Rights)|patta=Patta or Chitta|khatauni=Khatauni|khasra=Khasra Girdawari|jamabandi=Jamabandi (Fard)|satbara=7/12 extract (Satbara)|rtc=RTC (Pahani)|adangal=Adangal or 1-B|registry=Registry (sale deed)|other=Other")), Q("land_record_no", "text", "Number of the land record", "Khasra, khata, khewat or plot number", max = 60, ex = "214/3"), Q("land_record_name", "text", "Whose name is on it?", bad = long, ex = f.who)),
            pg("do", Q("land_record_photo", "photo", "Take a photo of the land record", what = "Land record", tall = true)))),
        Sec("awd", "AWD training", listOf(
            pg("do", Q("lesson", "many", "Show $n these on the field", all = true, o = opts("pipe=Where the pipe goes and how deep|ruler=How to read the ruler in the pipe|dry=When the field may dry|wet=When it must have water: at flowering"), bad = { v -> if (many(v).size > 3) "" else "Show every point." })),
            pg("ask", Q("quiz", "pick", "Ask $n: when do you give water again?", "The ruler stands in the pipe. The soil is at 15.", o = opts("15=When the ruler says 15|10=When the ruler says 10|5=When the ruler says 5"), bad = must("5", "Explain it again: water again when the ruler says 5. The water is then 10 cm below the soil."))))),
        Sec("five", "Crops of the last 5 years", (1..5).flatMap { i -> listOf('k', 'r', 'z').map { Season(YEAR - i, it) } }.map { pg("ask", Q("crops_" + it.id, "crops", "${it.t}: which crops did $n grow?", s = it)) }),
        Sec("last", "Last year", each(crops(YEAR - 1, "last_", false), { s, k -> Q(k, "crops", "${s.t}: which crops did $n grow?", s = s, copy = "crops_" + s.id) }) { s, c -> val d = "last_${s.id}_$c"; val h = "${cropName(c)}, ${s.t}"; listOf(
            pg("ask", Q("", "head", h), Q(d + "_sown", "date", "When did $n sow?", s = s, m = 0), if (rice(c)) Q(d + "_planted", "date", "When did $n transplant?", s = s, m = 1, after = d + "_sown") else null, Q(d + "_cut", "date", "When did $n harvest?", s = s, m = 4, after = d + if (rice(c)) "_planted" else "_sown"), Q(d + "_yield", "count", "Harvest from one acre", "1 quintal is 100 kg. An estimate is enough.", unit = "quintal per acre", from = 18.0, by = 1.0, bad = { v -> if (!rice(c) || dbl(v) <= 60) "" else "This is too much. Please correct it." })),
            pg("ask", Q("", "head", h), Q(d + "_food", "food", "Which fertilisers did $n give?", c = c))) }),
        Sec("coming", "Coming year", free = true, p = each(crops(YEAR, "crops_", true), { s, k -> Q(k, "crops", "${s.t}: which crops will $n grow?", "Fill in only what is known today.", s = s, free = true) }) { s, c -> val d = "plan_${s.id}_$c"; val h = "${cropName(c)}, ${s.t}"; listOf(
            pg("ask", Q("", "head", h), Q(d + "_planted", "date", if (rice(c)) "When will $n transplant?" else "When will $n sow?", s = s, m = 1, free = true), if (rice(c)) Q(d + "_flower", "date", "When will it flower?", s = s, m = 3, free = true, after = d + "_planted") else null, Q(d + "_cut", "date", "When will $n harvest?", s = s, m = 4, free = true, after = d + "_planted")),
            pg("ask", Q("", "head", h), Q(d + "_food", "food", "Which fertilisers will $n give?", c = c, free = true), Q(d + "_yield", "count", "Expected harvest from one acre", unit = "quintal per acre", from = 18.0, by = 1.0, free = true))) }))
    return if (yes) s else s.take(2) }

/** An example answer, only for the button "For demo". */
fun sample(x: Q, f: Task): Any? { val a = f.a; return when (x.k) { "yes" -> "yes"; "pick", "list" -> if (x.id == "quiz") "5" else x.o[0].first; "many" -> x.o.map { it.first }; "text", "phone" -> x.ex ?: PLACE[x.id] ?: f.who; "count" -> x.from; "photo", "place", "sign", "pre" -> "ok"
    "date" -> { val s = x.s!!; val (y, m) = when (s.s) { 'k' -> s.y to 6; 'r' -> s.y - 1 to 11; else -> s.y to 3 }; val q = m - 1 + x.m; "%04d-%02d-12".format(y + q / 12, q % 12 + 1) }
    "map" -> f.poly
    "crops" -> { val c = when (x.s!!.s) { 'k' -> "paddy"; 'r' -> "wheat"; else -> "fallow" }; if (c != "fallow") { a["${x.id}_a_$c"] = f.acres; a["${x.id}_v_$c"] = if (c == "paddy") "PR 126" else "HD 3086" }; listOf(c) }
    "food" -> { a["${x.id}_n_urea"] = 2.0; a["${x.id}_kg_urea"] = 45; listOf("urea") }
    else -> null } }
/** What is wrong with an answer, or nothing. */
fun wrong(x: Q, a: Map<String, Any?>): String { if (!x.asks) return ""; val v = a[x.id]
    if (v == null || v == "" || v is List<*> && v.isEmpty()) return if (x.free) "" else when (x.k) { "photo" -> "Take the photo first."; "sign" -> "The signature is missing."; "map" -> "Mark all corners of the field."; else -> "Answer this first." }
    if (x.k == "photo" && x.cover && a[x.id + "_cover"] != 1) return "Cover the first 8 numbers."
    if (x.k == "map" && corners(v).size < 3) return "Mark all corners of the field."
    if (x.k == "crops" && !x.free && grown(a, x.id).any { dbl(a["${x.id}_a_$it"]) <= 0 }) return "Write the acres of each crop."
    if (x.k == "food" && !x.free && many(v).any { it != "none" && dbl(a["${x.id}_n_$it"]) <= 0 }) return "Write the number of bags."
    if (x.k == "date" && x.after != null) { val b = a[x.after] as? String; if (!b.isNullOrEmpty() && (v as String) <= b) return "This date must be later than the date before it." }
    return x.bad?.invoke(v) ?: "" }
fun open1(f: Task, s: Sec) = s.p.withIndex().indexOfFirst { (i, p) -> p.qs.any { wrong(it, f.a) != "" } || s.free && (f.seen[s.id] ?: 0) <= i }
fun ready(f: Task, s: Sec) = open1(f, s) < 0
fun fill(f: Task, p: Pg) = p.qs.forEach { x -> if (wrong(x, f.a) != "" || x.free && f.a[x.id] == null) { val v = if (x.asks) sample(x, f) else null; if (v != null) f.a[x.id] = v; if (x.cover) f.a[x.id + "_cover"] = 1; if (x.k == "place") f.a.putAll(PLACE) } }
