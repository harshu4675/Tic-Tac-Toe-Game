package com.scrollblock.ai.nativeblocker

import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.os.CountDownTimer
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class InterruptionOverlayController(private val context: Context) {

    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val mainHandler = Handler(Looper.getMainLooper())
    private var activeOverlayView: View? = null
    private var lockTimer: CountDownTimer? = null

    fun canDrawOverlays(): Boolean = Settings.canDrawOverlays(context)

    fun showShield(
        appName: String,
        mode: String,
        message: String,
        minutesUsed: Double,
        dailyLimit: Int,
        strictMode: Boolean,
        minimumLockSeconds: Int = 8
    ) {
        if (!canDrawOverlays()) return

        mainHandler.post {
            dismissInternal()

            val container = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                setBackgroundColor(Color.parseColor("#F509090B"))
                setPadding(64, 96, 64, 96)
            }

            val card = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                setBackgroundColor(Color.WHITE)
                setPadding(56, 64, 56, 64)
            }

            val header = TextView(context).apply {
                text = "SCROLLBLOCK SHIELD ACTIVE"
                textSize = 11f
                typeface = Typeface.MONOSPACE
                setTextColor(Color.parseColor("#71717A"))
            }

            val usageLine = TextView(context).apply {
                text = "$appName: ${minutesUsed.toInt()}m / ${dailyLimit}m limit"
                textSize = 12f
                setTextColor(Color.parseColor("#52525B"))
                setPadding(0, 8, 0, 28)
            }

            if (mode == "male_cat") {
                val catView = StaringCatCanvasView(context).apply {
                    layoutParams = LinearLayout.LayoutParams(360, 320)
                }
                card.addView(catView)
            }

            val headline = TextView(context).apply {
                text = message
                textSize = 20f
                typeface = Typeface.DEFAULT_BOLD
                gravity = Gravity.CENTER
                setTextColor(Color.parseColor("#09090B"))
                setPadding(0, 24, 0, 16)
            }

            val subtext = TextView(context).apply {
                text = if (strictMode) {
                    "Strict mode enabled. Exit $appName or complete a Focus Challenge in ScrollBlock AI."
                } else {
                    "Close $appName and return to your real priorities."
                }
                textSize = 13f
                gravity = Gravity.CENTER
                setTextColor(Color.parseColor("#52525B"))
                setPadding(0, 0, 0, 36)
            }

            val exitToHomeButton = Button(context).apply {
                text = "Return to Focus (Leave $appName)"
                setBackgroundColor(Color.parseColor("#09090B"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    dismissInternal()
                    val homeIntent = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_HOME)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    context.startActivity(homeIntent)
                }
            }

            val dismissButton = Button(context).apply {
                isEnabled = false
                text = if (strictMode) "Open Focus Challenge" else "Locked (${minimumLockSeconds}s)"
                setBackgroundColor(Color.parseColor("#F4F4F5"))
                setTextColor(Color.parseColor("#52525B"))
                setOnClickListener {
                    dismissInternal()
                    if (strictMode) {
                        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        if (launchIntent != null) context.startActivity(launchIntent)
                    }
                }
            }

            card.addView(header)
            card.addView(usageLine)
            card.addView(headline)
            card.addView(subtext)
            card.addView(exitToHomeButton)
            card.addView(dismissButton)
            container.addView(card)

            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            )

            windowManager.addView(container, params)
            activeOverlayView = container

            if (!strictMode) {
                lockTimer = object : CountDownTimer(minimumLockSeconds * 1000L, 1000L) {
                    override fun onTick(millisUntilFinished: Long) {
                        dismissButton.text = "Wait ${millisUntilFinished / 1000 + 1}s"
                    }

                    override fun onFinish() {
                        dismissButton.isEnabled = true
                        dismissButton.text = "Dismiss Temporarily"
                    }
                }.start()
            } else {
                dismissButton.isEnabled = true
            }
        }
    }

    fun dismiss() {
        mainHandler.post { dismissInternal() }
    }

    private fun dismissInternal() {
        lockTimer?.cancel()
        lockTimer = null
        activeOverlayView?.let { view ->
            runCatching { windowManager.removeView(view) }
        }
        activeOverlayView = null
    }
}

private class StaringCatCanvasView(context: Context) : View(context) {
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 7f
        color = Color.parseColor("#09090B")
    }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = Color.parseColor("#09090B")
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val cx = width / 2f
        val cy = height / 2f + 16f
        val r = (minOf(width, height) * 0.34f)

        // Ears
        canvas.drawLine(cx - r * 0.85f, cy - r * 0.35f, cx - r * 0.95f, cy - r * 1.25f, strokePaint)
        canvas.drawLine(cx - r * 0.95f, cy - r * 1.25f, cx - r * 0.25f, cy - r * 0.85f, strokePaint)
        canvas.drawLine(cx + r * 0.85f, cy - r * 0.35f, cx + r * 0.95f, cy - r * 1.25f, strokePaint)
        canvas.drawLine(cx + r * 0.95f, cy - r * 1.25f, cx + r * 0.25f, cy - r * 0.85f, strokePaint)

        // Head
        canvas.drawCircle(cx, cy, r, strokePaint)

        // Unimpressed staring eyes
        val eyeY = cy - r * 0.12f
        val eyeOffsetX = r * 0.38f
        canvas.drawCircle(cx - eyeOffsetX, eyeY, r * 0.2f, strokePaint)
        canvas.drawCircle(cx + eyeOffsetX, eyeY, r * 0.2f, strokePaint)
        canvas.drawCircle(cx - eyeOffsetX, eyeY, r * 0.08f, fillPaint)
        canvas.drawCircle(cx + eyeOffsetX, eyeY, r * 0.08f, fillPaint)

        // Heavy judging eyelids
        canvas.drawLine(cx - eyeOffsetX - r * 0.22f, eyeY - r * 0.12f, cx - eyeOffsetX + r * 0.22f, eyeY - r * 0.04f, strokePaint)
        canvas.drawLine(cx + eyeOffsetX + r * 0.22f, eyeY - r * 0.12f, cx + eyeOffsetX - r * 0.22f, eyeY - r * 0.04f, strokePaint)

        // Flat stern mouth
        canvas.drawLine(cx - r * 0.22f, cy + r * 0.36f, cx + r * 0.22f, cy + r * 0.36f, strokePaint)
    }
}
