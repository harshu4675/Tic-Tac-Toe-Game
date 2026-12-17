package com.scrollblock.ai.nativeblocker

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.ViewManager
import org.json.JSONObject

class ScrollBlockUsageModule(private val reactCtx: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactCtx) {

    private val tracker = UsageStatsTracker(reactCtx)
    private val policyStore = TargetPolicyStore(reactCtx)
    private val overlayController = InterruptionOverlayController(reactCtx)

    override fun getName(): String = "ScrollBlockUsageModule"

    @ReactMethod
    fun hasUsageStatsPermission(promise: Promise) {
        promise.resolve(tracker.hasUsageStatsPermission())
    }

    @ReactMethod
    fun openUsageStatsSettings(promise: Promise) {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactCtx.startActivity(intent)
        promise.resolve(true)
    }

    @ReactMethod
    fun hasOverlayPermission(promise: Promise) {
        promise.resolve(overlayController.canDrawOverlays())
    }

    @ReactMethod
    fun openOverlaySettings(promise: Promise) {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${reactCtx.packageName}")
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactCtx.startActivity(intent)
        promise.resolve(true)
    }

    @ReactMethod
    fun isIgnoringBatteryOptimizations(promise: Promise) {
        val pm = reactCtx.getSystemService(Context.POWER_SERVICE) as PowerManager
        promise.resolve(pm.isIgnoringBatteryOptimizations(reactCtx.packageName))
    }

    @ReactMethod
    fun requestBatteryOptimizationExemption(promise: Promise) {
        val intent = Intent(
            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
            Uri.parse("package:${reactCtx.packageName}")
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactCtx.startActivity(intent)
        promise.resolve(true)
    }

    @ReactMethod
    fun isAccessibilityServiceEnabled(promise: Promise) {
        val am = reactCtx.getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
        val enabledServices = am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_GENERIC)
        val isEnabled = enabledServices.any {
            it.resolveInfo.serviceInfo.packageName == reactCtx.packageName &&
                it.resolveInfo.serviceInfo.name.contains("FocusAccessibilityService")
        }
        promise.resolve(isEnabled)
    }

    @ReactMethod
    fun openAccessibilitySettings(promise: Promise) {
        val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactCtx.startActivity(intent)
        promise.resolve(true)
    }

    @ReactMethod
    fun getDailyAppUsage(packageNames: ReadableArray, promise: Promise) {
        val pkgSet = mutableSetOf<String>()
        for (i in 0 until packageNames.size()) {
            packageNames.getString(i)?.let { pkgSet.add(it) }
        }
        val usageMap = tracker.getDailyUsageForPackages(pkgSet)
        val result = Arguments.createArray()
        for ((_, item) in usageMap) {
            val map = Arguments.createMap().apply {
                putString("packageName", item.packageName)
                putDouble("foregroundMinutes", item.foregroundMinutes)
                putDouble("lastTimeUsedMs", item.lastTimeUsedMs.toDouble())
            }
            result.pushMap(map)
        }
        promise.resolve(result)
    }

    @ReactMethod
    fun startMonitoring(configJson: String, promise: Promise) {
        policyStore.saveConfigJson(configJson)
        UsageSyncWorker.schedule(reactCtx)
        val serviceIntent = Intent(reactCtx, AppMonitorForegroundService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            reactCtx.startForegroundService(serviceIntent)
        } else {
            reactCtx.startService(serviceIntent)
        }
        promise.resolve(true)
    }

    @ReactMethod
    fun stopMonitoring(promise: Promise) {
        policyStore.setMonitoringEnabled(false)
        UsageSyncWorker.cancel(reactCtx)
        reactCtx.stopService(Intent(reactCtx, AppMonitorForegroundService::class.java))
        overlayController.dismiss()
        promise.resolve(true)
    }

    @ReactMethod
    fun triggerInterruptionShield(payloadJson: String, promise: Promise) {
        val json = JSONObject(payloadJson)
        overlayController.showShield(
            appName = json.optString("appName", "Distracting App"),
            mode = json.optString("mode", "male_cat"),
            message = json.optString("message", "Go back to your actual goals."),
            minutesUsed = json.optDouble("minutesUsed", 0.0),
            dailyLimit = json.optInt("dailyLimit", 20),
            strictMode = json.optBoolean("strictMode", false)
        )
        promise.resolve(true)
    }
}

class ScrollBlockPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(ScrollBlockUsageModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}
