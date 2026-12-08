package expo.modules.ridereader

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

class OverlayController(private val service: AccessibilityService) {
  private val wm = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private val prefs = service.getSharedPreferences("ride_reader", Context.MODE_PRIVATE)
  private val handler = Handler(Looper.getMainLooper())
  private val autoHide = Runnable { hide() }
  private var view: View? = null

  fun show(items: List<Pair<Offer, Evaluation>>) {
    hide()
    val card = buildCard(items.take(MAX_ITEMS))
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
      x = prefs.getInt("overlayX", 0)
      y = prefs.getInt("overlayY", dp(96))
    }
    makeDraggable(card, params)
    wm.addView(card, params)
    view = card
    handler.postDelayed(autoHide, AUTO_HIDE_MS)
  }

  fun hide() {
    handler.removeCallbacks(autoHide)
    view?.let { runCatching { wm.removeView(it) } }
    view = null
  }

  fun bounds(): Rect? = view?.let { v ->
    val at = IntArray(2).also(v::getLocationOnScreen)
    Rect(at[0], at[1], at[0] + v.width, at[1] + v.height)
  }

  private fun buildCard(items: List<Pair<Offer, Evaluation>>): View {
    val single = items.size == 1
    val border = if (single) accent(items[0].second) else Color.parseColor("#3A403C")
    return LinearLayout(service).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(18), dp(14), dp(18), dp(14))
      minimumWidth = dp(260)
      background = GradientDrawable().apply {
        cornerRadius = dp(20).toFloat()
        setColor(Color.parseColor("#F0111412"))
        setStroke(dp(3), border)
      }
      elevation = dp(8).toFloat()

      items.forEachIndexed { i, (offer, e) ->
        if (i > 0) addView(View(service), LinearLayout.LayoutParams(1, dp(10)))
        val color = accent(e)
        addView(text("${LABELS[e.color] ?: ""}  ${Evaluator.currency(offer.price)}", if (single) 20f else 17f, color, bold = true))
        addView(text("${Evaluator.currency(e.perKm)}/km  ·  ${Evaluator.currency(e.perHour)}/h", if (single) 16f else 14f, Color.WHITE))
        addView(text("Lucro ${Evaluator.currency(e.profit)}", if (single) 16f else 14f, Color.WHITE, bold = true))
        e.mainReason?.let { addView(text(it, 13f, Color.parseColor("#B8C0B9"))) }
      }
    }
  }

  private fun accent(e: Evaluation) = Color.parseColor(COLORS[e.color] ?: COLORS.getValue("red"))

  private fun text(value: String, sp: Float, color: Int, bold: Boolean = false) = TextView(service).apply {
    text = value
    setTextColor(color)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
    if (bold) setTypeface(typeface, Typeface.BOLD)
  }

  private fun makeDraggable(card: View, params: WindowManager.LayoutParams) {
    val slop = ViewConfiguration.get(service).scaledTouchSlop
    var downX = 0f
    var downY = 0f
    var startX = 0
    var startY = 0
    var dragging = false
    card.setOnTouchListener { _, ev ->
      when (ev.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = ev.rawX; downY = ev.rawY; startX = params.x; startY = params.y; dragging = false
          handler.removeCallbacks(autoHide)
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = ev.rawX - downX
          val dy = ev.rawY - downY
          if (dragging || abs(dx) > slop || abs(dy) > slop) {
            dragging = true
            params.x = startX + dx.toInt()
            params.y = startY + dy.toInt()
            runCatching { wm.updateViewLayout(card, params) }
          }
        }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
          if (dragging) {
            prefs.edit().putInt("overlayX", params.x).putInt("overlayY", params.y).apply()
            handler.postDelayed(autoHide, AUTO_HIDE_MS)
          } else {
            hide()
          }
        }
      }
      true
    }
  }

  private fun dp(v: Int) = (v * service.resources.displayMetrics.density).toInt()

  private companion object {
    const val AUTO_HIDE_MS = 15_000L
    const val MAX_ITEMS = 4
    val COLORS = mapOf("green" to "#4CD964", "yellow" to "#F5C518", "red" to "#FF5A52")
    val LABELS = mapOf("green" to "VALE A PENA", "yellow" to "TALVEZ", "red" to "NÃO VALE")
  }
}
