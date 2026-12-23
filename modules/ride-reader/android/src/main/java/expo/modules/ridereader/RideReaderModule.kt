package expo.modules.ridereader

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import org.json.JSONObject
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class RideReaderModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun startScreenSharing() {
    context.startActivity(
      Intent(context, ScreenCaptureRequestActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    )
  }

  private fun tryStart(intent: Intent): Boolean =
    try {
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      true
    } catch (t: Throwable) {
      false
    }

  private fun openAppDetails() {
    tryStart(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
  }

  override fun definition() = ModuleDefinition {
    Name("RideReader")

    Function("isAccessibilityEnabled") {
      val am = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
      am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK).any {
        val s = it.resolveInfo.serviceInfo
        s.packageName == context.packageName && s.name == RideAccessibilityService::class.java.name
      }
    }

    Function("openAccessibilitySettings") {
      context.startActivity(
        Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }

    Function("isDebugMode") { DumpStore.isDebug(context) }

    Function("setDebugMode") { on: Boolean -> DumpStore.setDebug(context, on) }

    Function("hasConsent") { DumpStore.hasConsent(context) }

    Function("setConsent") { on: Boolean -> DumpStore.setConsent(context, on) }

    Function("getDumpStats") { DumpStore.stats(context) }

    Function("clearDumps") { DumpStore.clear(context) }

    AsyncFunction("exportDumps") { DumpStore.export(context) }

    Function("isCaptureUploadOn") { CaptureStore.isOn(context) }

    Function("setCaptureUploadOn") { on: Boolean -> CaptureStore.setOn(context, on) }

    Function("getCapturePendingBytes") { CaptureStore.pendingBytes(context).toDouble() }

    AsyncFunction("takeCaptureBatch") { CaptureStore.takeBatch(context) }

    Function("confirmCaptureBatch") { CaptureStore.confirmBatch(context) }

    Function("getAndroidSdk") { Build.VERSION.SDK_INT }

    Function("isScreenCaptureActive") { RideAccessibilityService.isImageReadingOn(context) }

    Function("usesScreenshot") { RideAccessibilityService.usesScreenshot }

    Function("getImageReadingError") { RideAccessibilityService.imageReadingError(context) }

    Function("startScreenCapture") {
      if (RideAccessibilityService.usesScreenshot) {
        RideAccessibilityService.setImageReading(context, true)
      } else {
        startScreenSharing()
      }
    }

    Function("startScreenSharing") { startScreenSharing() }

    Function("stopScreenCapture") { RideAccessibilityService.setImageReading(context, false) }

    Function("isBatteryUnrestricted") {
      val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    Function("isXiaomi") { Build.MANUFACTURER.lowercase() in XIAOMI_BRANDS }

    Function("openBatterySettings") {
      val label = context.applicationInfo.loadLabel(context.packageManager).toString()
      val miui = Intent("miui.intent.action.HIDDEN_APPS_CONFIG_ACTIVITY")
        .setClassName("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity")
        .putExtra("package_name", context.packageName)
        .putExtra("package_label", label)
      if (!tryStart(miui)) openAppDetails()
    }

    Function("openAutostartSettings") {
      val miui = Intent().setClassName(
        "com.miui.securitycenter",
        "com.miui.permcenter.autostart.AutoStartManagementActivity",
      )
      if (!tryStart(miui)) openAppDetails()
    }

    Function("openAppSettings") { openAppDetails() }

    Function("syncConfig") { json: String? -> ConfigCache.save(context, json) }

    Function("readOffers") { OfferQueue.read(context) }

    Function("removeOffers") { count: Int -> OfferQueue.remove(context, count) }

    Function("simulateOffer") { json: String ->
      val service = RideAccessibilityService.instance ?: return@Function false
      service.onOffer(ConfigCache.parseOffer(JSONObject(json)))
      true
    }
  }

  private companion object {
    val XIAOMI_BRANDS = setOf("xiaomi", "redmi", "poco")
  }
}
