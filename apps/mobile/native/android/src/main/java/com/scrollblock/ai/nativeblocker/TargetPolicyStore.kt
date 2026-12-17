package com.scrollblock.ai.nativeblocker

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

data class FocusWindowRule(
    val days: Set<Int>,
    val startMinutes: Int,
    val endMinutes: Int,
    val enabled: Boolean
)

data class TargetPolicy(
    val appKey: String,
    val appName: String,
    val androidPackage: String,
    val dailyLimitMinutes: Int,
    val strictMode: Boolean,
    val enabled: Boolean,
    val schedules: List<FocusWindowRule>
)

data class MonitoringConfig(
    val targets: List<TargetPolicy>,
    val interruptionMode: String,
    val intensity: String,
    val language: String,
    val emergencyCooldownMinutes: Int
)

class TargetPolicyStore(context: Context) {
    private val prefs = context.getSharedPreferences("scrollblock_native_policy", Context.MODE_PRIVATE)

    fun saveConfigJson(rawJson: String) {
        prefs.edit().putString(KEY_CONFIG, rawJson).putBoolean(KEY_MONITORING_ENABLED, true).apply()
    }

    fun setMonitoringEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_MONITORING_ENABLED, enabled).apply()
    }

    fun isMonitoringEnabled(): Boolean = prefs.getBoolean(KEY_MONITORING_ENABLED, false)

    fun loadConfig(): MonitoringConfig? {
        val raw = prefs.getString(KEY_CONFIG, null) ?: return null
        return runCatching {
            val root = JSONObject(raw)
            val arr = root.optJSONArray("targets") ?: JSONArray()
            val list = mutableListOf<TargetPolicy>()
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val pkg = obj.optString("androidPackage", "").trim()
                if (pkg.isEmpty()) continue

                val schedArr = obj.optJSONArray("focusSchedules") ?: JSONArray()
                val schedules = mutableListOf<FocusWindowRule>()
                for (j in 0 until schedArr.length()) {
                    val s = schedArr.getJSONObject(j)
                    val daysJson = s.optJSONArray("days") ?: JSONArray()
                    val days = mutableSetOf<Int>()
                    for (k in 0 until daysJson.length()) {
                        days.add(daysJson.getInt(k))
                    }
                    schedules.add(
                        FocusWindowRule(
                            days = days,
                            startMinutes = parseHHMM(s.optString("startTime", "09:00")),
                            endMinutes = parseHHMM(s.optString("endTime", "17:00")),
                            enabled = s.optBoolean("enabled", true)
                        )
                    )
                }

                list.add(
                    TargetPolicy(
                        appKey = obj.optString("appKey"),
                        appName = obj.optString("appName", pkg),
                        androidPackage = pkg,
                        dailyLimitMinutes = obj.optInt("dailyLimitMinutes", 20),
                        strictMode = obj.optBoolean("strictMode", false),
                        enabled = obj.optBoolean("enabled", true),
                        schedules = schedules
                    )
                )
            }
            MonitoringConfig(
                targets = list,
                interruptionMode = root.optString("interruptionMode", "male_cat"),
                intensity = root.optString("intensity", "annoying"),
                language = root.optString("language", "mixed"),
                emergencyCooldownMinutes = root.optInt("emergencyCooldownMinutes", 15)
            )
        }.getOrNull()
    }

    fun isInsideActiveSchedule(policy: TargetPolicy, cal: Calendar = Calendar.getInstance()): Boolean {
        val dayOfWeekZeroBased = cal.get(Calendar.DAY_OF_WEEK) - 1
        val nowMins = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        return policy.schedules.any { rule ->
            if (!rule.enabled || !rule.days.contains(dayOfWeekZeroBased)) return@any false
            if (rule.startMinutes <= rule.endMinutes) {
                nowMins in rule.startMinutes until rule.endMinutes
            } else {
                nowMins >= rule.startMinutes || nowMins < rule.endMinutes
            }
        }
    }

    private fun parseHHMM(time: String): Int {
        val parts = time.split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
        return h * 60 + m
    }

    companion object {
        private const val KEY_CONFIG = "monitoring_config_json"
        private const val KEY_MONITORING_ENABLED = "monitoring_enabled"
    }
}
