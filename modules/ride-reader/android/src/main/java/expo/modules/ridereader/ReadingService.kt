package expo.modules.ridereader

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.os.Build
import android.os.IBinder
import android.util.Log

class ReadingService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      RideAccessibilityService.setImageReading(this, false)
      stopSelf()
      return START_NOT_STICKY
    }
    try {
      goForeground()
    } catch (t: Throwable) {
      Log.w(TAG, "serviço de leitura não ficou em primeiro plano", t)
      stopSelf()
    }
    return START_STICKY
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
      Intent(this, ReadingService::class.java).setAction(ACTION_STOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 1, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    val notification = builder
      .setContentTitle("ValeApena lendo ofertas")
      .setContentText("O semáforo aparece quando chegar oferta na Uber ou na 99.")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setOngoing(true)
      .setContentIntent(open)
      .addAction(
        Notification.Action.Builder(
          Icon.createWithResource(this, android.R.drawable.ic_menu_close_clear_cancel),
          "Parar",
          stop,
        ).build(),
      )
      .build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  companion object {
    private const val TAG = "RideReader"
    private const val CHANNEL = "ride_reader_reading"
    private const val NOTIFICATION_ID = 4102
    private const val ACTION_STOP = "expo.modules.ridereader.STOP_READING"

    fun start(c: Context) {
      try {
        val intent = Intent(c, ReadingService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(intent) else c.startService(intent)
      } catch (t: Throwable) {
        Log.w(TAG, "serviço de leitura não iniciou", t)
      }
    }

    fun stop(c: Context) {
      c.stopService(Intent(c, ReadingService::class.java))
    }
  }
}
