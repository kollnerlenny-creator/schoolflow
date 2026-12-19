package app.schooly.android

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View
import android.view.animation.DecelerateInterpolator
import androidx.core.graphics.PathParser
import kotlin.math.abs
import kotlin.math.min

class NativeSplashOverlayView(
    context: Context,
    theme: WidgetTheme
) : View(context) {

    private val isLightAppearance: Boolean = theme.isLightAppearance

    private val splashBgColor: Int = when (theme.mode) {
        "evening" -> Color.parseColor("#EADCC7")
        "dim" -> Color.parseColor("#252B28")
        "dark" -> Color.parseColor("#111412")
        else -> Color.parseColor("#F7F3EB")
    }

    private val primaryColor: Int = if (theme.isLightAppearance) {
        Color.parseColor("#21543A")
    } else {
        Color.parseColor("#FFFFFF")
    }

    private val accentColor: Int = if (theme.isLightAppearance) {
        Color.parseColor("#CF6500")
    } else {
        Color.parseColor("#F59614")
    }

    private val statusTextColor: Int = if (theme.isLightAppearance) {
        Color.argb(185, 45, 105, 76)
    } else {
        Color.argb(215, 126, 232, 178)
    }

    private val statusDotColor: Int = if (theme.isLightAppearance) {
        Color.parseColor("#2D694C")
    } else {
        Color.parseColor("#6EE7B7")
    }

    private val primaryPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = primaryColor
    }

    private val accentPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = accentColor
    }

    private val cutoutPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = splashBgColor
    }

    private val statusTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = statusTextColor
        textAlign = Paint.Align.CENTER
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
    }

    private val statusDotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = statusDotColor
    }

    private val statusPulsePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = statusDotColor
    }

    private val baseBodyPath: Path = PathParser.createPathFromPathData(
        "M 60 94 H 196 C 212.0 94, 224 106.0, 224 122 V 190 C 224 214.0, 206.0 230, 182 230 H 74 C 48.0 230, 32 214.0, 32 188 V 122 C 32 106.0, 44.0 94, 60 94 Z"
    )

    private val smilePath: Path = PathParser.createPathFromPathData(
        "M 78 171 C 83 166, 91 167, 96 172 C 105 181, 117 185, 130 182 C 145 179, 159 173, 170 165 C 175 161, 183 162, 187 167 C 191 172, 189 179, 183 184 C 167 197, 148 206, 125 208 C 103 210, 86 201, 76 188 C 72 183, 73 176, 78 171 Z"
    )

    private val midBarPath: Path = PathParser.createPathFromPathData(
        "M 68 60 H 188 C 197.0 60, 204 67.0, 204 75.0 C 204 78.0, 201.5 80, 198 80 H 58 C 54.5 80, 52 78.0, 52 75.0 C 52 67.0, 59.0 60, 68 60 Z"
    )

    private val topBarPath: Path = PathParser.createPathFromPathData(
        "M 90 26 H 166 C 175.0 26, 182 33.0, 182 41.0 C 182 44.0, 179.5 46, 176 46 H 80 C 76.5 46, 74 44.0, 74 41.0 C 74 33.0, 81.0 26, 90 26 Z"
    )

    private val wordPrimaryPath: Path = PathParser.createPathFromPathData(
        "M 51.5 34.0 C 54.0 39.5, 47.0 45.0, 40.5 41.5 C 36.0 39.0, 31.5 37.5, 26.5 37.5 C 22.5 37.5, 20.5 39.0, 20.5 40.8 C 20.5 43.2, 24.5 44.2, 33.0 45.6 C 48.0 48.0, 56.0 54.0, 56.0 64.5 C 56.0 75.5, 45.0 81.5, 29.0 81.5 C 15.5 81.5, 5.5 75.8, 3.0 67.2 C 1.4 61.8, 7.2 56.5, 13.5 59.5 C 18.0 61.6, 22.5 66.5, 29.5 66.5 C 35.0 66.5, 37.5 64.8, 37.5 62.6 C 37.5 59.8, 33.5 58.6, 24.5 57.0 C 10.5 54.5, 2.5 49.0, 2.5 38.8 C 2.5 28.5, 13.0 22.0, 28.0 22.0 C 40.5 22.0, 48.8 26.8, 51.5 34.0 Z " +
            "M 111.5 34.5 C 115.5 39.5, 110.0 46.5, 103.5 44.0 C 99.0 42.2, 94.5 38.5, 88.5 38.5 C 81.5 38.5, 77.5 43.5, 77.5 51.8 C 77.5 60.0, 81.5 65.0, 88.5 65.0 C 94.5 65.0, 99.0 61.3, 103.5 59.5 C 110.0 57.0, 115.5 64.0, 111.5 69.0 C 105.5 76.5, 96.5 81.5, 86.5 81.5 C 70.0 81.5, 59.5 69.0, 59.5 51.8 C 59.5 34.5, 70.0 22.0, 86.5 22.0 C 96.5 22.0, 105.5 27.0, 111.5 34.5 Z " +
            "M 129.0 5.0 C 134.8 5.0, 139.0 9.4, 139.0 15.0 V 29.5 C 143.8 24.5, 150.5 22.0, 158.0 22.0 C 171.0 22.0, 179.0 31.0, 179.0 46.5 V 70.5 C 179.0 76.0, 174.5 80.5, 169.0 80.5 C 163.5 80.5, 159.0 76.0, 159.0 70.5 V 48.5 C 159.0 42.0, 154.8 38.5, 148.8 38.5 C 142.2 38.5, 139.0 43.0, 139.0 50.5 V 70.5 C 139.0 76.0, 134.5 80.5, 129.0 80.5 C 123.5 80.5, 119.0 76.0, 119.0 70.5 V 15.0 C 119.0 9.4, 123.5 5.0, 129.0 5.0 Z " +
            "M 317.0 5.0 C 322.5 5.0, 327.0 9.5, 327.0 15.0 V 70.5 C 327.0 76.0, 322.5 80.5, 317.0 80.5 C 311.5 80.5, 307.0 76.0, 307.0 70.5 V 15.0 C 307.0 9.5, 311.5 5.0, 317.0 5.0 Z " +
            "M 344.0 22.5 C 349.5 22.5, 354.0 27.0, 354.0 32.5 V 51.5 C 354.0 58.0, 358.5 62.0, 366.0 62.0 C 373.5 62.0, 378.0 58.0, 378.0 51.5 V 32.5 C 378.0 27.0, 382.5 22.5, 388.0 22.5 C 393.5 22.5, 398.0 27.0, 398.0 32.5 V 68.5 C 398.0 90.0, 383.5 102.0, 362.0 102.0 C 351.5 102.0, 342.8 99.0, 337.5 93.8 C 333.6 90.0, 334.0 83.8, 338.2 80.2 C 342.2 76.8, 348.2 77.5, 352.0 80.8 C 355.2 83.5, 358.8 84.8, 363.5 84.8 C 372.5 84.8, 378.0 79.5, 378.0 70.0 V 67.5 C 373.2 73.2, 366.0 76.5, 358.0 76.5 C 343.5 76.5, 334.0 66.5, 334.0 51.5 V 32.5 C 334.0 27.0, 338.5 22.5, 344.0 22.5 Z"
    )

    private val wordAccentPath: Path = PathParser.createPathFromPathData(
        "M 212 19.5 C 228.02 19.5, 241 32.48, 241 48.5 C 241 64.52, 228.02 77.5, 212 77.5 C 195.98 77.5, 183 64.52, 183 48.5 C 183 32.48, 195.98 19.5, 212 19.5 Z " +
            "M 209 37.5 C 204.86 37.5, 201.5 41.31, 201.5 46 C 201.5 50.69, 204.86 54.5, 209 54.5 C 213.14 54.5, 216.5 50.69, 216.5 46 C 216.5 41.31, 213.14 37.5, 209 37.5 Z " +
            "M 272 25.5 C 288.02 25.5, 301 38.48, 301 54.5 C 301 70.52, 288.02 83.5, 272 83.5 C 255.98 83.5, 243 70.52, 243 54.5 C 243 38.48, 255.98 25.5, 272 25.5 Z " +
            "M 269 43.5 C 264.86 43.5, 261.5 47.31, 261.5 52 C 261.5 56.69, 264.86 60.5, 269 60.5 C 273.14 60.5, 276.5 56.69, 276.5 52 C 276.5 47.31, 273.14 43.5, 269 43.5 Z"
    ).apply {
        fillType = Path.FillType.EVEN_ODD
    }

    private var elapsedMs: Float = 0f
    private var hasStartedTimeline: Boolean = false
    private var timelineAnimator: ValueAnimator? = null
    private var pulseAnimator: ValueAnimator? = null
    private var pulsePhase: Float = 0f
    private val eyeRect = RectF()

    init {
        setBackgroundColor(splashBgColor)
    }

    fun startAnimation() {
        stopAnimation()
        hasStartedTimeline = true
        timelineAnimator = ValueAnimator.ofFloat(0f, 1750f).apply {
            duration = 1750L
            interpolator = DecelerateInterpolator(1.0f)
            addUpdateListener { anim ->
                elapsedMs = anim.animatedValue as Float
                invalidate()
            }
            start()
        }
        pulseAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 1100L
            repeatCount = ValueAnimator.INFINITE
            repeatMode = ValueAnimator.RESTART
            addUpdateListener { anim ->
                pulsePhase = anim.animatedValue as Float
                invalidate()
            }
            start()
        }
    }

    fun stopAnimation() {
        timelineAnimator?.cancel()
        timelineAnimator = null
        pulseAnimator?.cancel()
        pulseAnimator = null
    }

    override fun onDetachedFromWindow() {
        stopAnimation()
        super.onDetachedFromWindow()
    }

    private fun progress(startMs: Float, durationMs: Float): Float {
        if (elapsedMs <= startMs) return 0f
        if (elapsedMs >= startMs + durationMs) return 1f
        val linear = (elapsedMs - startMs) / durationMs
        return 1f - (1f - linear) * (1f - linear) * (1f - linear)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0f || h <= 0f) return

        val density = resources.displayMetrics.density.coerceAtLeast(1f)
        val targetWidth = min(w * 0.72f, 290f * density)
        val lockupViewW = 862f
        val lockupViewH = 228f
        val scale = targetWidth / lockupViewW
        val lockupW = lockupViewW * scale
        val lockupH = lockupViewH * scale

        val originX = (w - lockupW) / 2f
        val originY = (h - lockupH) / 2f - 14f * density

        val baseP = 1f
        val midP = if (hasStartedTimeline) progress(40f, 280f) else 1f
        val topP = if (hasStartedTimeline) progress(120f, 280f) else 1f
        val wordP = if (hasStartedTimeline) progress(85f, 320f) else 0f
        val ooP = if (hasStartedTimeline) progress(175f, 320f) else 0f

        val winkRatio = if (hasStartedTimeline && elapsedMs in 480f..1180f) {
            val wt = (elapsedMs - 480f) / 700f
            when {
                wt < 0.28f -> {
                    val p = wt / 0.28f
                    1f - 0.94f * p * p
                }
                wt <= 0.64f -> 0.06f
                wt < 0.86f -> {
                    val p = (wt - 0.64f) / 0.22f
                    0.06f + 1.02f * p
                }
                else -> {
                    val p = (wt - 0.86f) / 0.14f
                    1.08f - 0.08f * p
                }
            }
        } else {
            1f
        }
        val winkIntensity = (1f - winkRatio.coerceIn(0f, 1f)).coerceIn(0f, 1f)

        canvas.save()
        canvas.translate(originX, originY)
        canvas.scale(scale, scale)
        // Shift from viewBox(16, 14, 862, 228) origin
        canvas.translate(-16f, -14f)

        // Bubble-Stapel Icon group
        canvas.save()
        canvas.translate(14f, 18f)
        canvas.scale(0.86f, 0.86f)

        // 1. Base smiling face bubble (sofort sichtbar ab Frame 0, subtiler Wink-Bounce)
        if (baseP > 0f) {
            canvas.save()
            if (winkIntensity > 0.01f) {
                canvas.translate(128f, 162f + winkIntensity * 2.5f)
                canvas.rotate(-1.4f * winkIntensity)
                val bounceScale = 1f + 0.022f * winkIntensity
                canvas.scale(bounceScale, 1f - 0.015f * winkIntensity)
                canvas.translate(-128f, -162f)
            }
            primaryPaint.alpha = 255
            cutoutPaint.alpha = 255
            canvas.drawPath(baseBodyPath, primaryPaint)
            canvas.drawCircle(96f, 134f, 13f, cutoutPaint)

            val eyeRy = (13f * winkRatio).coerceAtLeast(1.1f)
            val eyeRx = 13f * (1f + 0.24f * winkIntensity)
            eyeRect.set(160f - eyeRx, 134f - eyeRy, 160f + eyeRx, 134f + eyeRy)
            canvas.drawOval(eyeRect, cutoutPaint)
            canvas.drawPath(smilePath, cutoutPaint)
            canvas.restore()
        }

        // 2. Middle bar
        if (midP > 0f) {
            canvas.save()
            val dy = -(1f - midP) * 14f
            val sx = 0.90f + 0.10f * midP
            canvas.translate(128f, 70f + dy)
            canvas.scale(sx, 1f)
            canvas.translate(-128f, -70f)
            primaryPaint.alpha = (midP * 255).toInt().coerceIn(0, 255)
            canvas.drawPath(midBarPath, primaryPaint)
            canvas.restore()
        }

        // 3. Top amber bar
        if (topP > 0f) {
            canvas.save()
            val dy = -(1f - topP) * 14f
            val sx = 0.90f + 0.10f * topP
            canvas.translate(128f, 36f + dy)
            canvas.scale(sx, 1f)
            canvas.translate(-128f, -36f)
            accentPaint.alpha = (topP * 255).toInt().coerceIn(0, 255)
            canvas.drawPath(topBarPath, accentPaint)
            canvas.restore()
        }
        canvas.restore()

        // Wordmark group
        canvas.save()
        canvas.translate(256f, 46f)
        canvas.scale(1.52f, 1.52f)
        if (wordP > 0f) {
            canvas.save()
            canvas.translate(-(1f - wordP) * 10f, 0f)
            primaryPaint.alpha = (wordP * 255).toInt().coerceIn(0, 255)
            canvas.drawPath(wordPrimaryPath, primaryPaint)
            canvas.restore()
        }
        if (ooP > 0f) {
            canvas.save()
            val dy = (1f - ooP) * 8f
            val sc = 0.88f + 0.12f * ooP
            canvas.translate(242f, 51f + dy)
            canvas.scale(sc, sc)
            canvas.translate(-242f, -51f)
            accentPaint.alpha = (ooP * 255).toInt().coerceIn(0, 255)
            canvas.drawPath(wordAccentPath, accentPaint)
            canvas.restore()
        }
        canvas.restore()

        canvas.restore()

        // Subtle "Schooly startet..." label + pulsing dot below lockup
        val labelAlpha = (progress(150f, 350f) * 255).toInt().coerceIn(0, 255)
        if (labelAlpha > 0) {
            val statusY = originY + lockupH + 26f * density
            val labelText = "Schooly startet..."
            statusTextPaint.textSize = 12.5f * density
            statusTextPaint.alpha = (labelAlpha * (if (isLightAppearance) 0.72f else 0.85f)).toInt()
            val textWidth = statusTextPaint.measureText(labelText)
            val dotRadius = 3.6f * density
            val totalRowW = dotRadius * 2f + 8f * density + textWidth
            val rowLeft = (w - totalRowW) / 2f
            val dotCx = rowLeft + dotRadius
            val dotCy = statusY - 4f * density

            statusPulsePaint.alpha = ((1f - pulsePhase) * 140f * (labelAlpha / 255f)).toInt().coerceIn(0, 255)
            canvas.drawCircle(dotCx, dotCy, dotRadius * (1f + pulsePhase * 1.4f), statusPulsePaint)
            statusDotPaint.alpha = labelAlpha
            canvas.drawCircle(dotCx, dotCy, dotRadius, statusDotPaint)

            canvas.drawText(labelText, rowLeft + dotRadius * 2f + 8f * density + textWidth / 2f, statusY, statusTextPaint)
        }
    }
}
