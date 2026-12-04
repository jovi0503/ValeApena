package expo.modules.ridereader

import android.accessibilityservice.AccessibilityService
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject

class RideAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var pending = false
  private var lastEventType = 0
  private var lastSignature = ""
  private var overlay: OverlayController? = null
  private var lastOffersKey: String? = null
  private var lastShownAt = 0L
  private val savedAt = mutableMapOf<String, Long>()
  private var ocr: OcrReader? = null
  private var lastA11yOfferAt = 0L
  private var ocrEmptyStreak = 0
  private var shownByOcr = false
  private val ocrTick = object : Runnable {
    override fun run() {
      val delay = if (ScreenCaptureService.isActive) tickOcr() else IDLE_TICK_MS
      handler.postDelayed(this, delay)
    }
  }

  override fun onServiceConnected() {
    overlay = OverlayController(this)
    ocr = OcrReader()
    instance = this
    handler.postDelayed(ocrTick, IDLE_TICK_MS)
  }

  override fun onDestroy() {
    instance = null
    handler.removeCallbacks(ocrTick)
    ocr?.close()
    ocr = null
    overlay?.hide()
    overlay = null
    super.onDestroy()
  }

  private fun tickOcr(): Long {
    val reader = ocr ?: return IDLE_TICK_MS
    val now = SystemClock.elapsedRealtime()
    val uberOnTop = runCatching { rootInActiveWindow?.packageName?.toString() in PACKAGES }.getOrDefault(false)
    if (!uberOnTop) {
      ocrEmptyStreak = 0
      return IDLE_TICK_MS
    }
    if (reader.busy || now - lastA11yOfferAt < A11Y_PRIORITY_MS) return OCR_TICK_MS
    val frame = ScreenCaptureService.instance?.grab(OCR_CROP_TOP) ?: return OCR_TICK_MS
    reader.read(frame) { lines -> onOcrLines(lines) }
    return OCR_TICK_MS
  }

  private fun onOcrLines(lines: List<String>) {
    try {
      val offers = UberParser.parse(lines)
      Log.i(TAG, "ocr: linhas=${lines.size} ofertas=${offers.size}")
      if (DumpStore.isDebug(this) && lines.isNotEmpty()) {
        val signature = "ocr:" + lines.joinToString("\n")
        if (signature != lastSignature) {
          lastSignature = signature
          DumpStore.append(
            this,
            JSONObject()
              .put("at", System.currentTimeMillis())
              .put("source", "ocr")
              .put("parser", UberParser.VERSION)
              .put("lines", JSONArray(lines))
              .put("offers", offers.size)
              .toString(),
          )
        }
      }
      if (offers.isNotEmpty()) {
        ocrEmptyStreak = 0
        if (presentOffers(offers)) shownByOcr = true
        return
      }
      ocrEmptyStreak++
      if (shownByOcr && lastOffersKey != null && ocrEmptyStreak >= OCR_EMPTY_TO_HIDE) {
        Log.i(TAG, "ocr: oferta saiu da tela; escondendo card")
        overlay?.hide()
        lastOffersKey = null
        shownByOcr = false
      }
    } catch (t: Throwable) {
      Log.w(TAG, "ocr: falha ao interpretar", t)
    }
  }

  fun onOffer(offer: Offer) {
    handler.post { show(listOf(offer)) }
  }

  private fun show(offers: List<Offer>): Boolean {
    return try {
      val config = ConfigCache.load(this)
      val evaluated = offers.mapNotNull { o ->
        config?.rules?.get(o.platform)?.let { o to Evaluator.evaluate(o, config.vehicle, it) }
      }
      if (evaluated.isEmpty()) {
        Log.w(TAG, "sem veículo/regras em cache; abra o app")
        false
      } else {
        overlay?.show(evaluated)
        Log.i(TAG, "card exibido: ${evaluated.size} oferta(s)")
        true
      }
    } catch (t: Throwable) {
      Log.w(TAG, "avaliação falhou", t)
      false
    }
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null || pending) return
    lastEventType = event.eventType
    pending = true
    handler.postDelayed(::capture, CAPTURE_DELAY_MS)
  }

  override fun onInterrupt() = Unit

  private fun capture() {
    pending = false
    try {
      val allRoots = windows.mapNotNull { it.root }
      val roots = allRoots.filter { it.packageName?.toString() in PACKAGES }
      if (roots.isEmpty()) {
        val seen = allRoots.map { it.packageName?.toString() ?: "?" }.distinct()
        Log.i(TAG, "evento ${AccessibilityEvent.eventTypeToString(lastEventType)} sem janela da Uber; janelas=$seen")
        if (DumpStore.isDebug(this) && seen.joinToString() != lastSignature) {
          lastSignature = seen.joinToString()
          DumpStore.append(
            this,
            JSONObject()
              .put("at", System.currentTimeMillis())
              .put("event", AccessibilityEvent.eventTypeToString(lastEventType))
              .put("noUberWindow", true)
              .put("windows", JSONArray(seen))
              .toString(),
          )
        }
        return
      }

      val nodes = JSONArray()
      var total = 0
      roots.forEachIndexed { w, root -> total += walk(root, 0, w, nodes) }

      val texts = (0 until nodes.length()).map {
        val n = nodes.getJSONObject(it)
        n.optString("text").ifEmpty { n.optString("desc") }
      }
      val signature = texts.joinToString("\n")
      if (signature == lastSignature) return
      lastSignature = signature

      if (DumpStore.isDebug(this)) {
        val entry = JSONObject()
          .put("at", System.currentTimeMillis())
          .put("pkg", roots[0].packageName)
          .put("event", AccessibilityEvent.eventTypeToString(lastEventType))
          .put("parser", UberParser.VERSION)
          .put("totalNodes", total)
          .put("nodes", nodes)
        DumpStore.append(this, entry.toString())
      }

      val offers = UberParser.parse(texts)
      Log.i(TAG, "tela uber: janelas=${roots.size} nós=$total textos=${texts.size} ofertas=${offers.size} amostra=${texts.take(12)}")
      onScreen(offers, total)
    } catch (t: Throwable) {
      Log.w(TAG, "captura falhou", t)
    }
  }

  private fun onScreen(offers: List<Offer>, totalNodes: Int) {
    if (offers.isEmpty()) {
      if (shownByOcr) return
      if (lastOffersKey != null && totalNodes > MIN_NODES_TO_HIDE) {
        Log.i(TAG, "oferta saiu da tela; escondendo card")
        overlay?.hide()
        lastOffersKey = null
      }
      return
    }
    lastA11yOfferAt = SystemClock.elapsedRealtime()
    if (presentOffers(offers)) shownByOcr = false
  }

  private fun presentOffers(offers: List<Offer>): Boolean {
    val now = SystemClock.elapsedRealtime()
    save(offers, now)
    val key = offers.joinToString(";", transform = ::offerKey)
    if (key == lastOffersKey && now - lastShownAt < DEDUPE_MS) return false
    if (!show(offers)) return false
    lastOffersKey = key
    lastShownAt = now
    return true
  }

  private fun offerKey(o: Offer) = "${o.price}|${o.pickupKm}|${o.pickupMin}|${o.tripKm}|${o.tripMin}"

  private fun save(offers: List<Offer>, now: Long) {
    savedAt.entries.removeAll { now - it.value > SAVE_DEDUPE_MS }
    val fresh = offers.filter { savedAt.put(offerKey(it), now) == null }
    try {
      OfferQueue.add(this, fresh)
    } catch (t: Throwable) {
      Log.w(TAG, "salvar oferta falhou", t)
    }
  }

  private fun walk(node: AccessibilityNodeInfo, depth: Int, window: Int, out: JSONArray): Int {
    var count = 1
    val text = node.text?.toString()
    val desc = node.contentDescription?.toString()
    if (!text.isNullOrBlank() || !desc.isNullOrBlank()) {
      val r = Rect().also(node::getBoundsInScreen)
      out.put(
        JSONObject()
          .put("w", window)
          .put("d", depth)
          .put("text", text)
          .put("desc", desc)
          .put("id", node.viewIdResourceName)
          .put("cls", node.className)
          .put("b", "${r.left},${r.top},${r.right},${r.bottom}"),
      )
    }
    for (i in 0 until node.childCount) {
      node.getChild(i)?.let { count += walk(it, depth + 1, window, out) }
    }
    return count
  }

  companion object {
    private const val TAG = "RideReader"
    private const val CAPTURE_DELAY_MS = 250L
    private const val DEDUPE_MS = 20_000L
    private const val SAVE_DEDUPE_MS = 10 * 60_000L
    private const val MIN_NODES_TO_HIDE = 20
    private const val IDLE_TICK_MS = 1500L
    private const val OCR_TICK_MS = 900L
    private const val A11Y_PRIORITY_MS = 3000L
    private const val OCR_CROP_TOP = 0.3f
    private const val OCR_EMPTY_TO_HIDE = 2
    val PACKAGES = setOf("com.ubercab.driver")

    @Volatile
    var instance: RideAccessibilityService? = null
      private set
  }
}
