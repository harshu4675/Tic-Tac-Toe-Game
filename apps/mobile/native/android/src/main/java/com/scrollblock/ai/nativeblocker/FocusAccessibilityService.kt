package com.scrollblock.ai.nativeblocker

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent

/**
 * Optional, opt-in AccessibilityService strictly scoped to TYPE_WINDOW_STATE_CHANGED
 * for responsive foreground package detection.
 *
 * Policy compliance:
 * - android:canRetrieveWindowContent="false" in accessibility_service_config.xml
 * - Never inspects window text, video content, passwords, or keystrokes.
 * - Only activates when explicitly enabled by the user in Android Accessibility Settings.
 */
class FocusAccessibilityService : AccessibilityService() {

    private lateinit var policyStore: TargetPolicyStore
    private lateinit var tracker: UsageStatsTracker
    private lateinit var overlayController: InterruptionOverlayController

    override fun onServiceConnected() {
        super.onServiceConnected()
        policyStore = TargetPolicyStore(this)
        tracker = UsageStatsTracker(this)
        overlayController = InterruptionOverlayController(this)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = event.packageName?.toString() ?: return
        if (!policyStore.isMonitoringEnabled()) return

        val config = policyStore.loadConfig() ?: return
        val matched = config.targets.find { it.enabled && it.androidPackage == pkg } ?: return

        val usage = tracker.getDailyUsageForPackages(setOf(pkg))[pkg]?.foregroundMinutes ?: 0.0
        val shouldBlock = usage >= matched.dailyLimitMinutes || policyStore.isInsideActiveSchedule(matched)
        if (!shouldBlock) return

        overlayController.showShield(
            appName = matched.appName,
            mode = config.interruptionMode,
            message = "Go back to your actual goals. ${matched.appName} target reached.",
            minutesUsed = usage,
            dailyLimit = matched.dailyLimitMinutes,
            strictMode = matched.strictMode
        )
    }

    override fun onInterrupt() {
        overlayController.dismiss()
    }
}
