package expo.modules.ridereader

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.graphics.drawable.Icon
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.util.Log
import android.view.WindowManager
import kotlin.math.min
import kotlin.math.roundToInt

class ScreenCaptureService : Service() {
  private var projection: MediaProjection? = null
  private var display: VirtualDisplay? = null
  private var reader: ImageReader? = null
  private var thread: HandlerThread? = null
  private val lock = Any()
  private var latest: Image? = null

  @Volatile
  var frames = 0L
    private set

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      stopSelf()
      return START_NOT_STICKY
    }
    val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED) ?: Activity.RESULT_CANCELED
    val data: Intent? = intent?.let {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        it.getParcelableExtra(EXTRA_DATA, Intent::class.java)
      } else {
        @Suppress("DEPRECATION")
        it.getParcelableExtra(EXTRA_DATA)
      }
    }
    if (resultCode != Activity.RESULT_OK || data == null || projection != null) {
      if (projection == null) stopSelf()
      return START_NOT_STICKY
    }

    goForeground()
    try {
      start(resultCode, data)
    } catch (t: Throwable) {
      Log.w(TAG, "captura de tela não iniciou", t)
      stopSelf()
    }
    return START_NOT_STICKY
  }

  private fun goForeground() {
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL, "Leitura de ofertas", NotificationManager.IMPORTANCE_LOW),
      )
    }
    val stop = PendingIntent.getService(
      this,
      0,
      Intent(this, ScreenCaptureService::class.java).setAction(ACTION_STOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    val notification = builder
      .setContentTitle("ValeApena lendo ofertas")
      .setContentText("A tela só é lida enquanto a Uber estiver aberta.")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setOngoing(true)
      .addAction(
        Notification.Action.Builder(
          Icon.createWithResource(this, android.R.drawable.ic_menu_close_clear_cancel),
          "Parar",
          stop,
        ).build(),
      )
      .build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun start(resultCode: Int, data: Intent) {
    val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    val mp = mpm.getMediaProjection(resultCode, data) ?: run {
      stopSelf()
      return
    }
    val t = HandlerThread("screen-capture").also { it.start() }
    val handler = Handler(t.looper)
    mp.registerCallback(
      object : MediaProjection.Callback() {
        override fun onStop() {
          Log.i(TAG, "captura de tela encerrada pelo sistema")
          stopSelf()
        }
      },
      handler,
    )

    val metrics = resources.displayMetrics
    val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val (fullW, fullH) = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      wm.maximumWindowMetrics.bounds.let { it.width() to it.height() }
    } else {
      metrics.widthPixels to metrics.heightPixels
    }
    val scale = min(1f, MAX_WIDTH.toFloat() / fullW)
    val w = (fullW * scale).roundToInt()
    val h = (fullH * scale).roundToInt()

    val r = ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 3)
    r.setOnImageAvailableListener({ ir ->
      val img = try {
        ir.acquireLatestImage()
      } catch (e: IllegalStateException) {
        null
      } ?: return@setOnImageAvailableListener
      synchronized(lock) {
        latest?.close()
        latest = img
      }
      frames++
    }, handler)

    display = mp.createVirtualDisplay(
      "valeapena-ocr",
      w,
      h,
      metrics.densityDpi,
      DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
      r.surface,
      null,
      handler,
    )
    projection = mp
    reader = r
    thread = t
    instance = this
    Log.i(TAG, "captura de tela ativa ${w}x$h")
  }

  fun grab(cropTopFraction: Float): Bitmap? = synchronized(lock) {
    val img = latest ?: return null
    try {
      val plane = img.planes[0]
      val pixelStride = plane.pixelStride
      val rowPadding = plane.rowStride - pixelStride * img.width
      val padded = Bitmap.createBitmap(img.width + rowPadding / pixelStride, img.height, Bitmap.Config.ARGB_8888)
      padded.copyPixelsFromBuffer(plane.buffer.rewind())
      val top = (img.height * cropTopFraction).roundToInt()
      val out = Bitmap.createBitmap(padded, 0, top, img.width, img.height - top)
      if (out !== padded) padded.recycle()
      out
    } catch (t: Throwable) {
      Log.w(TAG, "falha ao copiar quadro", t)
      null
    }
  }

  override fun onDestroy() {
    instance = null
    synchronized(lock) {
      latest?.close()
      latest = null
    }
    display?.release()
    display = null
    reader?.close()
    reader = null
    projection?.stop()
    projection = null
    thread?.quitSafely()
    thread = null
    super.onDestroy()
  }

  companion object {
    private const val TAG = "RideReader"
    private const val CHANNEL = "ride_reader_capture"
    private const val NOTIFICATION_ID = 4207
    private const val MAX_WIDTH = 720
    const val ACTION_STOP = "expo.modules.ridereader.STOP_CAPTURE"
    const val EXTRA_RESULT_CODE = "resultCode"
    const val EXTRA_DATA = "data"

    @Volatile
    var instance: ScreenCaptureService? = null
      private set

    val isActive: Boolean get() = instance != null

    fun stop(c: Context) {
      c.stopService(Intent(c, ScreenCaptureService::class.java))
    }
  }
}
