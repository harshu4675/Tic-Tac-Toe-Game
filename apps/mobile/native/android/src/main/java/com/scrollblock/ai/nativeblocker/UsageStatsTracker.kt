package com.scrollblock.ai.nativeblocker

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process
import java.util.Calendar

data class AppDailyUsage(
    val packageName: String,
    val foregroundMinutes: Double,
    val lastTimeUsedMs: Long
)

class UsageStatsTracker(private val context: Context) {

    fun hasUsageStatsPermission(): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = appOps.unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName
        )
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun getTodayStartMillis(): Long {
        val cal = Calendar.getInstance()
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis
    }

    fun getDailyUsageForPackages(targetPackages: Set<String>): Map<String, AppDailyUsage> {
        if (!hasUsageStatsPermission() || targetPackages.isEmpty()) {
            return emptyMap()
        }

        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val startMs = getTodayStartMillis()
        val nowMs = System.currentTimeMillis()
        val events = usm.queryEvents(startMs, nowMs)

        val activeStart = mutableMapOf<String, Long>()
        val totalMs = mutableMapOf<String, Long>()
        val lastUsed = mutableMapOf<String, Long>()
        val event = UsageEvents.Event()

        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val pkg = event.packageName ?: continue
            if (!targetPackages.contains(pkg)) continue

            when (event.eventType) {
                UsageEvents.Event.ACTIVITY_RESUMED -> {
                    activeStart[pkg] = event.timeStamp
                    lastUsed[pkg] = event.timeStamp
                }
                UsageEvents.Event.ACTIVITY_PAUSED,
                UsageEvents.Event.ACTIVITY_STOPPED -> {
                    val started = activeStart.remove(pkg)
                    if (started != null && event.timeStamp > started) {
                        totalMs[pkg] = (totalMs[pkg] ?: 0L) + (event.timeStamp - started)
                    }
                    lastUsed[pkg] = event.timeStamp
                }
            }
        }

        for ((pkg, started) in activeStart) {
            if (nowMs > started) {
                totalMs[pkg] = (totalMs[pkg] ?: 0L) + (nowMs - started)
            }
        }

        return targetPackages.associateWith { pkg ->
            val ms = totalMs[pkg] ?: 0L
            AppDailyUsage(
                packageName = pkg,
                foregroundMinutes = Math.round((ms / 60000.0) * 10.0) / 10.0,
                lastTimeUsedMs = lastUsed[pkg] ?: 0L
            )
        }
    }

    fun getCurrentForegroundPackage(): String? {
        if (!hasUsageStatsPermission()) return null
        val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val now = System.currentTimeMillis()
        val events = usm.queryEvents(now - 15_000L, now)
        val event = UsageEvents.Event()
        var currentPkg: String? = null
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                currentPkg = event.packageName
            }
        }
        return currentPkg
    }
}
