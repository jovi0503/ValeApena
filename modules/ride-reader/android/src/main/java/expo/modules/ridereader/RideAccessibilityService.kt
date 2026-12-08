package expo.modules.ridereader

import android.accessibilityservice.AccessibilityService
import android.annotation.TargetApi
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.Display
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.min
import kotlin.math.roundToInt
import org.json.JSONArray
import org.json.JSONObject

class RideAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var pending = false
  private var lastEventType = 0
  private var lastSignature = ""
  private val lastScreens = mutableMapOf<String, String>()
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
  private val shotExecutor = Executors.newSingleThreadExecutor()
  private var shotId = 0
  private var shotPendingSince = 0L
  private var shotFailures = 0
  private val blackout = Paint().apply { color = Color.BLACK }
  private val ocrTick = object : Runnable {
    override fun run() {
      val delay = if (isImageReadingOn(this@RideAccessibilityService)) tickOcr() else IDLE_TICK_MS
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
    shotExecutor.shutdown()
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
    if (!DumpStore.hasConsent(this)) return IDLE_TICK_MS
    val now = SystemClock.elapsedRealtime()
    val reader = ocrReader(now) ?: return IDLE_TICK_MS
    val pkg = readablePackageOnTop()
    if (pkg == null) {
      ocrEmptyStreak = 0
      return IDLE_TICK_MS
    }
    runOcr(reader, now, pkg)
    return OCR_TICK_MS
  }

  private fun readablePackageOnTop(): String? {
    val pkg = runCatching { rootInActiveWindow?.packageName?.toString() }.getOrNull() ?: return null
    return pkg.takeIf { it in PACKAGES }
  }

  private fun readsTree(pkg: String) = pkg == UBER || (pkg in PACKAGES && DumpStore.isDebug(this))

  private fun runOcr(reader: OcrReader, now: Long, pkg: String) {
    if (reader.busy || now - lastA11yOfferAt < A11Y_PRIORITY_MS || now - lastOcrAt < SHOT_GAP_MS) return
    if (shotPendingSince != 0L) {
      if (now - shotPendingSince < SHOT_TIMEOUT_MS) return
      shotId++
      shotPendingSince = 0L
      shotFailed("o Android não respondeu ao print")
    }
    lastOcrAt = now
    val card = overlay?.bounds()
    val projection = ScreenCaptureService.instance
    if (projection != null || !usesScreenshot) {
      val frame = projection?.grab() ?: return
      readFrame(reader, frame, card, now, pkg)
      return
    }
    takeShot(reader, card, now, pkg)
  }

  @TargetApi(Build.VERSION_CODES.R)
  private fun takeShot(reader: OcrReader, card: Rect?, startedAt: Long, pkg: String) {
    val id = ++shotId
    shotPendingSince = startedAt
    takeScreenshot(Display.DEFAULT_DISPLAY, shotExecutor, object : TakeScreenshotCallback {
      override fun onSuccess(shot: ScreenshotResult) {
        val frame = try {
          shot.hardwareBuffer.use { buffer ->
            Bitmap.wrapHardwareBuffer(buffer, shot.colorSpace)?.let { hw ->
              hw.copy(Bitmap.Config.ARGB_8888, false).also { hw.recycle() }
            }
          }
        } catch (t: Throwable) {
          Log.w(TAG, "print: não deu para copiar", t)
          null
        }
        handler.post {
          if (id != shotId) {
            frame?.recycle()
            return@post
          }
          shotPendingSince = 0L
          if (frame == null) {
            shotFailed("o print veio vazio")
            return@post
          }
          shotSucceeded()
          readFrame(reader, frame, card, startedAt, pkg)
        }
      }

      override fun onFailure(errorCode: Int) {
        handler.post {
          if (id != shotId) return@post
          shotPendingSince = 0L
          if (errorCode == ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT) {
            Log.i(TAG, "print: recusado por intervalo curto")
          } else {
            shotFailed("o Android recusou o print (código $errorCode)")
          }
        }
      }
    })
  }

  private fun shotSucceeded() {
    if (shotFailures >= SHOT_FAILS_TO_REPORT) prefs(this).edit().remove(KEY_IMAGE_ERROR).apply()
    shotFailures = 0
  }

  private fun shotFailed(reason: String) {
    shotFailures++
    Log.w(TAG, "print: $reason (falhas seguidas: $shotFailures)")
    if (shotFailures == SHOT_FAILS_TO_REPORT) prefs(this).edit().putString(KEY_IMAGE_ERROR, reason).apply()
  }

  private fun readFrame(reader: OcrReader, source: Bitmap, card: Rect?, startedAt: Long, pkg: String) {
    val frame = try {
      prepare(source, card)
    } catch (t: Throwable) {
      Log.w(TAG, "ocr: não preparou o quadro", t)
      return
    } finally {
      source.recycle()
    }
    if (DumpStore.isDebug(this) && startedAt - lastFrameSavedAt > FRAME_SAVE_MS) {
      lastFrameSavedAt = startedAt
      saveFrame(frame)
    }
    reader.read(frame) { lines -> onOcrLines(pkg, lines, SystemClock.elapsedRealtime() - startedAt) }
  }

  private fun prepare(source: Bitmap, card: Rect?): Bitmap {
    val toFrame = source.width.toFloat() / screenWidth()
    val top = (source.height * OCR_CROP_TOP).roundToInt()
    val scale = min(1f, OCR_MAX_WIDTH.toFloat() / source.width)
    val out = Bitmap.createBitmap(
      (source.width * scale).roundToInt(),
      ((source.height - top) * scale).roundToInt(),
      Bitmap.Config.ARGB_8888,
    )
    val canvas = Canvas(out)
    canvas.drawBitmap(source, Rect(0, top, source.width, source.height), Rect(0, 0, out.width, out.height), Paint(Paint.FILTER_BITMAP_FLAG))
    if (card != null) {
      val f = toFrame * scale
      canvas.drawRect(card.left * f, card.top * f - top * scale, card.right * f, card.bottom * f - top * scale, blackout)
    }
    return out
  }

  private fun screenWidth(): Int {
    val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      wm.maximumWindowMetrics.bounds.width()
    } else {
      resources.displayMetrics.widthPixels
    }
  }

  private fun ocrOnEvent() {
    if (!isImageReadingOn(this)) return
    val now = SystemClock.elapsedRealtime()
    val reader = ocr ?: return
    val pkg = readablePackageOnTop() ?: return
    runOcr(reader, now, pkg)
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

  private fun onOcrLines(pkg: String, lines: List<String>, tookMs: Long) {
    try {
      val offers = parse(pkg, lines)
      if (DumpStore.isDebug(this)) Log.i(TAG, "ocr $pkg: ${tookMs}ms linhas=${lines.size} ofertas=$offers texto=$lines")
      if (DumpStore.isDebug(this) && lines.isNotEmpty()) {
        val signature = "ocr:" + lines.joinToString("\n")
        if (signature != lastSignature) {
          lastSignature = signature
          DumpStore.append(
            this,
            JSONObject()
              .put("at", System.currentTimeMillis())
              .put("source", "ocr")
              .put("pkg", pkg)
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
    if (event == null || !DumpStore.hasConsent(this)) return
    if (!ocrEventPending && isImageReadingOn(this)) {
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
      val byPackage = allRoots.groupBy { it.packageName?.toString() ?: "?" }.filterKeys(::readsTree)
      if (byPackage.isEmpty()) {
        val seen = allRoots.map { it.packageName?.toString() ?: "?" }.distinct()
        if (DumpStore.isDebug(this)) Log.i(TAG, "evento ${AccessibilityEvent.eventTypeToString(lastEventType)} sem janela de app de motorista; janelas=$seen")
        if (DumpStore.isDebug(this) && seen.joinToString() != lastSignature) {
          lastSignature = seen.joinToString()
          DumpStore.append(
            this,
            JSONObject()
              .put("at", System.currentTimeMillis())
              .put("event", AccessibilityEvent.eventTypeToString(lastEventType))
              .put("noDriverWindow", true)
              .put("windows", JSONArray(seen))
              .toString(),
          )
        }
        return
      }
      byPackage.forEach { (pkg, roots) -> captureApp(pkg, roots) }
    } catch (t: Throwable) {
      Log.w(TAG, "captura falhou", t)
    }
  }

  private fun captureApp(pkg: String, roots: List<AccessibilityNodeInfo>) {
    val nodes = JSONArray()
    var total = 0
    roots.forEachIndexed { w, root -> total += walk(root, 0, w, nodes) }

    val texts = (0 until nodes.length()).map {
      val n = nodes.getJSONObject(it)
      n.optString("text").ifEmpty { n.optString("desc") }
    }
    val signature = texts.joinToString("\n")
    if (lastScreens[pkg] == signature) return
    lastScreens[pkg] = signature

    if (DumpStore.isDebug(this)) {
      val entry = JSONObject()
        .put("at", System.currentTimeMillis())
        .put("pkg", pkg)
        .put("event", AccessibilityEvent.eventTypeToString(lastEventType))
        .put("parser", UberParser.VERSION)
        .put("totalNodes", total)
        .put("nodes", nodes)
      DumpStore.append(this, entry.toString())
    }

    val offers = parse(pkg, texts)
    if (DumpStore.isDebug(this)) Log.i(TAG, "tela $pkg: janelas=${roots.size} nós=$total textos=${texts.size} ofertas=${offers.size} amostra=${texts.take(12)}")
    if (pkg == UBER) onScreen(offers, total)
  }

  private fun parse(pkg: String, texts: List<String>): List<Offer> =
    UberParser.parse(texts, if (pkg == NINETY_NINE) "99" else "uber")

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

  private fun offerKey(o: Offer) = "${o.platform}|${o.price}|${o.pickupKm}|${o.pickupMin}|${o.tripKm}|${o.tripMin}"

  private fun ocrKey(o: Offer) = "ocr|${o.platform}|${o.price}"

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
    private val SHOT_GAP_MS = if (Build.VERSION.SDK_INT == Build.VERSION_CODES.R) 1000L else 350L
    private val OCR_TICK_MS = maxOf(900L, SHOT_GAP_MS + 50)
    private const val A11Y_PRIORITY_MS = 3000L
    private const val OCR_CROP_TOP = 0.3f
    private const val OCR_EMPTY_TO_HIDE = 1
    private const val OCR_RETRY_MS = 60_000L
    private const val FRAME_SAVE_MS = 2_000L
    private const val MAX_FRAMES = 40
    private const val SHOT_TIMEOUT_MS = 1500L
    private const val SHOT_FAILS_TO_REPORT = 3
    private const val OCR_MAX_WIDTH = 720
    private const val KEY_IMAGE = "imageReading"
    private const val KEY_IMAGE_ERROR = "imageReadingError"
    private const val EVENT_OCR_DELAY_MS = 150L
    const val UBER = "com.ubercab.driver"
    const val NINETY_NINE = "com.app99.driver"
    val PACKAGES = setOf(UBER, NINETY_NINE)
    val usesScreenshot = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R

    private fun prefs(c: Context) = c.getSharedPreferences("ride_reader", Context.MODE_PRIVATE)

    fun isImageReadingOn(c: Context) =
      ScreenCaptureService.isActive || (usesScreenshot && prefs(c).getBoolean(KEY_IMAGE, false))

    fun setImageReading(c: Context, on: Boolean) {
      prefs(c).edit().putBoolean(KEY_IMAGE, on).remove(KEY_IMAGE_ERROR).apply()
      if (!on) ScreenCaptureService.stop(c)
    }

    fun imageReadingError(c: Context): String? = prefs(c).getString(KEY_IMAGE_ERROR, null)

    @Volatile
    var instance: RideAccessibilityService? = null
      private set
  }
}
