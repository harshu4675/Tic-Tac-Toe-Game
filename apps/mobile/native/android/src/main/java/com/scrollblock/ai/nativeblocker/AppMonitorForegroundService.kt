package com.scrollblock.ai.nativeblocker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat

class AppMonitorForegroundService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var tracker: UsageStatsTracker
    private lateinit var policyStore: TargetPolicyStore
    private lateinit var overlayController: InterruptionOverlayController
    private var lastTriggeredPackage: String? = null
    private var lastTriggerTimestampMs: Long = 0L

    private val pollRunnable = object : Runnable {
        override fun run() {
            evaluateForegroundUsage()
            handler.postDelayed(this, POLL_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        tracker = UsageStatsTracker(this)
        policyStore = TargetPolicyStore(this)
        overlayController = InterruptionOverlayController(this)
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForeground(NOTIFICATION_ID, buildNotification())
        handler.removeCallbacks(pollRunnable)
        handler.post(pollRunnable)
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(pollRunnable)
        overlayController.dismiss()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun evaluateForegroundUsage() {
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        if (!powerManager.isInteractive) return
        if (!policyStore.isMonitoringEnabled()) {
            stopSelf()
            return
        }

        val config = policyStore.loadConfig() ?: return
        val enabledTargets = config.targets.filter { it.enabled }
        if (enabledTargets.isEmpty()) return

        val foregroundPkg = tracker.getCurrentForegroundPackage() ?: return
        val matchedPolicy = enabledTargets.find { it.androidPackage == foregroundPkg } ?: return

        val usageMap = tracker.getDailyUsageForPackages(setOf(foregroundPkg))
        val minutesUsed = usageMap[foregroundPkg]?.foregroundMinutes ?: 0.0
        val scheduleBlocked = policyStore.isInsideActiveSchedule(matchedPolicy)
        val limitExceeded = minutesUsed >= matchedPolicy.dailyLimitMinutes

        if (!scheduleBlocked && !limitExceeded) return

        val now = System.currentTimeMillis()
        if (lastTriggeredPackage == foregroundPkg && now - lastTriggerTimestampMs < 20_000L) {
            return
        }

        lastTriggeredPackage = foregroundPkg
        lastTriggerTimestampMs = now

        val message = selectLocalMessage(matchedPolicy.appName, minutesUsed.toInt(), matchedPolicy.dailyLimitMinutes, config.language)
        overlayController.showShield(
            appName = matchedPolicy.appName,
            mode = config.interruptionMode,
            message = message,
            minutesUsed = minutesUsed,
            dailyLimit = matchedPolicy.dailyLimitMinutes,
            strictMode = matchedPolicy.strictMode,
            minimumLockSeconds = if (config.intensity == "relentless") 15 else 8
        )
    }

    private fun selectLocalMessage(appName: String, minutes: Int, limit: Int, language: String): String {
        val hinglish = listOf(
            "Bro, ab kitni $appName reels dekhega?",
            "Scroll karna band kar, kaam kar.",
            "Limit ${limit}m thi, tu ${minutes}m pahunch gaya. Band kar."
        )
        val english = listOf(
            "Your 5-minute break became ${maxOf(minutes, 15)} minutes.",
            "Go back to your actual goals.",
            "$appName daily target (${limit}m) is exhausted."
        )
        val pool = when (language) {
            "hinglish" -> hinglish
            "en" -> english
            else -> hinglish + english
        }
        return pool.random()
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                "ScrollBlock Active Focus Monitor",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Visible notification while ScrollBlock AI monitors configured distracting app limits."
            }
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("ScrollBlock AI Active")
            .setContentText("Monitoring your configured daily limits and focus schedules.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "scrollblock_monitor_channel"
        private const val NOTIFICATION_ID = 4675
        private const val POLL_INTERVAL_MS = 4_000L
    }
}
