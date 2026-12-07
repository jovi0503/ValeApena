package expo.modules.ridereader

import android.accessibilityservice.AccessibilityService
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.io.File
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
  private val savedUntil = mutableMapOf<String, Long>()
  private var ocr: OcrReader? = null
  private var ocrFailedAt = 0L
  private var lastFrameSavedAt = 0L
  private var lastOcrAt = 0L
  private var ocrEventPending = false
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

  private fun ocrReader(now: Long): OcrReader? {
    ocr?.let { return it }
    if (ocrFailedAt != 0L && now - ocrFailedAt < OCR_RETRY_MS) return null
    return try {
      OcrReader().also {
        ocr = it
        ocrFailedAt = 0L
        Log.i(TAG, "ocr: leitor pronto")
      }
    } catch (t: Throwable) {
      ocrFailedAt = now
      Log.w(TAG, "ocr: leitor não iniciou", t)
      null
    }
  }

  private fun tickOcr(): Long {
    val now = SystemClock.elapsedRealtime()
    val reader = ocrReader(now) ?: return IDLE_TICK_MS
    val uberOnTop = runCatching { rootInActiveWindow?.packageName?.toString() in PACKAGES }.getOrDefault(false)
    if (!uberOnTop) {
      ocrEmptyStreak = 0
      return IDLE_TICK_MS
    }
    runOcr(reader, now)
    return OCR_TICK_MS
  }

  private fun runOcr(reader: OcrReader, now: Long) {
    if (reader.busy || now - lastA11yOfferAt < A11Y_PRIORITY_MS) return
    val frame = ScreenCaptureService.instance?.grab(OCR_CROP_TOP) ?: return
    if (DumpStore.isDebug(this) && now - lastFrameSavedAt > FRAME_SAVE_MS) {
      lastFrameSavedAt = now
      saveFrame(frame)
    }
    lastOcrAt = now
    reader.read(frame) { lines -> onOcrLines(lines, SystemClock.elapsedRealtime() - now) }
  }

  private fun ocrOnEvent() {
    if (!ScreenCaptureService.isActive) return
    val now = SystemClock.elapsedRealtime()
    if (now - lastOcrAt < EVENT_OCR_MIN_MS) return
    val reader = ocr ?: return
    runOcr(reader, now)
  }

  private fun saveFrame(frame: Bitmap) {
    try {
      val dir = getExternalFilesDir(null) ?: return
      val stamp = System.currentTimeMillis() / 1000
      File(dir, "ocr-$stamp.jpg").outputStream().use { frame.compress(Bitmap.CompressFormat.JPEG, 70, it) }
      dir.listFiles { f -> f.name.startsWith("ocr-") }?.sortedBy { it.name }?.dropLast(MAX_FRAMES)?.forEach { it.delete() }
    } catch (t: Throwable) {
      Log.w(TAG, "ocr: não salvou quadro", t)
    }
  }

  private fun onOcrLines(lines: List<String>, tookMs: Long) {
    try {
      val offers = UberParser.parse(lines)
      Log.i(TAG, "ocr: ${tookMs}ms linhas=${lines.size} ofertas=$offers texto=$lines")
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
        if (presentOffers(offers, fromOcr = true)) shownByOcr = true
        return
      }
      if (UberParser.looksLikeOfferCard(lines)) {
        ocrEmptyStreak = 0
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
    if (event == null) return
    if (!ocrEventPending && ScreenCaptureService.isActive) {
      ocrEventPending = true
      handler.postDelayed({
        ocrEventPending = false
        ocrOnEvent()
      }, EVENT_OCR_DELAY_MS)
    }
    if (pending) return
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

  private fun presentOffers(offers: List<Offer>, fromOcr: Boolean = false): Boolean {
    val now = SystemClock.elapsedRealtime()
    val keyOf: (Offer) -> String = if (fromOcr) ::ocrKey else ::offerKey
    save(offers, now, keyOf, if (fromOcr) OCR_SAVE_DEDUPE_MS else SAVE_DEDUPE_MS)
    val key = offers.joinToString(";", transform = keyOf)
    if (key == lastOffersKey && now - lastShownAt < DEDUPE_MS) {
      lastShownAt = now
      return false
    }
    if (!show(offers)) return false
    lastOffersKey = key
    lastShownAt = now
    return true
  }

  private fun offerKey(o: Offer) = "${o.price}|${o.pickupKm}|${o.pickupMin}|${o.tripKm}|${o.tripMin}"

  private fun ocrKey(o: Offer) = "ocr|${o.price}"

  private fun save(offers: List<Offer>, now: Long, keyOf: (Offer) -> String, window: Long) {
    savedUntil.entries.removeAll { it.value < now }
    val fresh = offers.filter { savedUntil.putIfAbsent(keyOf(it), now + window) == null }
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
    private const val OCR_SAVE_DEDUPE_MS = 2 * 60_000L
    private const val MIN_NODES_TO_HIDE = 20
    private const val IDLE_TICK_MS = 1500L
    private const val OCR_TICK_MS = 900L
    private const val A11Y_PRIORITY_MS = 3000L
    private const val OCR_CROP_TOP = 0.3f
    private const val OCR_EMPTY_TO_HIDE = 2
    private const val OCR_RETRY_MS = 60_000L
    private const val FRAME_SAVE_MS = 2_000L
    private const val MAX_FRAMES = 40
    private const val EVENT_OCR_MIN_MS = 300L
    private const val EVENT_OCR_DELAY_MS = 150L
    val PACKAGES = setOf("com.ubercab.driver")

    @Volatile
    var instance: RideAccessibilityService? = null
      private set
  }
}
