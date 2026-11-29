package app.schooly.android

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

object WidgetBitmapRenderer {

    private fun dp(context: Context, value: Float): Float =
        value * context.resources.displayMetrics.density.coerceIn(1.5f, 4f)

    fun parseColorSafe(hex: String?, fallback: Int): Int {
        if (hex.isNullOrBlank()) return fallback
        return try {
            Color.parseColor(hex.trim())
        } catch (_: Exception) {
            fallback
        }
    }

    private fun withAlpha(color: Int, alpha: Int): Int =
        Color.argb(alpha.coerceIn(0, 255), Color.red(color), Color.green(color), Color.blue(color))

    fun renderAverageGauge(
        context: Context,
        theme: WidgetTheme,
        progressRatio: Float,
        hasGrades: Boolean,
        sizeDp: Float = 112f,
        strokeDp: Float = 9.5f
    ): Bitmap {
        val sizePx = dp(context, sizeDp).roundToInt().coerceAtLeast(96)
        val strokePx = dp(context, strokeDp)
        val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val pad = strokePx * 1.15f
        val rect = RectF(pad, pad, sizePx - pad, sizePx - pad)
        val cx = sizePx / 2f
        val cy = sizePx / 2f
        val radius = (sizePx - pad * 2f) / 2f

        val startAngle = 148f
        val sweepTotal = 244f

        // Subtle inner glow halo behind gauge
        val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = strokePx * 1.9f
            strokeCap = Paint.Cap.ROUND
            color = withAlpha(theme.accent, if (theme.isLightAppearance) 16 else 26)
        }
        canvas.drawArc(rect, startAngle, sweepTotal, false, haloPaint)

        // Track arc
        val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = strokePx
            strokeCap = Paint.Cap.ROUND
            color = theme.trackColor
        }
        canvas.drawArc(rect, startAngle, sweepTotal, false, trackPaint)

        // Precision tick marks on inner ring
        val tickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = dp(context, 1.3f)
            strokeCap = Paint.Cap.ROUND
            color = withAlpha(theme.textMuted, if (theme.isLightAppearance) 90 else 105)
        }
        val tickInnerR = radius - strokePx * 0.95f
        val tickOuterR = radius - strokePx * 0.65f
        for (step in 0..4) {
            val deg = startAngle + (sweepTotal * (step / 4f))
            val rad = Math.toRadians(deg.toDouble())
            val x1 = cx + (tickInnerR * cos(rad)).toFloat()
            val y1 = cy + (tickInnerR * sin(rad)).toFloat()
            val x2 = cx + (tickOuterR * cos(rad)).toFloat()
            val y2 = cy + (tickOuterR * sin(rad)).toFloat()
            canvas.drawLine(x1, y1, x2, y2, tickPaint)
        }

        val ratio = if (hasGrades) progressRatio.coerceIn(0.06f, 1f) else 0f
        if (ratio > 0f) {
            val activeSweep = sweepTotal * ratio
            val activePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                strokeWidth = strokePx
                strokeCap = Paint.Cap.ROUND
                shader = LinearGradient(
                    0f, sizePx.toFloat(), sizePx.toFloat(), 0f,
                    intArrayOf(theme.accent, theme.accentBright),
                    null,
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawArc(rect, startAngle, activeSweep, false, activePaint)

            // Endpoint indicator dot
            val endRad = Math.toRadians((startAngle + activeSweep).toDouble())
            val dotX = cx + (radius * cos(endRad)).toFloat()
            val dotY = cy + (radius * sin(endRad)).toFloat()

            val dotRingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.FILL
                color = withAlpha(theme.accentBright, 90)
            }
            canvas.drawCircle(dotX, dotY, strokePx * 0.68f, dotRingPaint)

            val dotCorePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.FILL
                color = if (theme.isLightAppearance) Color.WHITE else theme.textPrimary
            }
            canvas.drawCircle(dotX, dotY, strokePx * 0.34f, dotCorePaint)
        }

        return bitmap
    }

    fun renderExamRing(
        context: Context,
        theme: WidgetTheme,
        daysUntil: Int,
        hasExam: Boolean,
        sizeDp: Float = 104f
    ): Bitmap {
        val sizePx = dp(context, sizeDp).roundToInt().coerceAtLeast(88)
        val strokePx = dp(context, 8.5f)
        val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val pad = strokePx * 1.15f
        val rect = RectF(pad, pad, sizePx - pad, sizePx - pad)
        val cx = sizePx / 2f
        val cy = sizePx / 2f
        val radius = (sizePx - pad * 2f) / 2f

        val startAngle = 140f
        val sweepTotal = 260f

        val ringColor = when {
            !hasExam -> theme.accent
            daysUntil <= 1 -> theme.urgent
            daysUntil <= 7 -> theme.amberColor
            else -> theme.accentBright
        }

        val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = strokePx * 1.85f
            strokeCap = Paint.Cap.ROUND
            color = withAlpha(ringColor, if (theme.isLightAppearance) 18 else 30)
        }
        canvas.drawArc(rect, startAngle, sweepTotal, false, haloPaint)

        val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = strokePx
            strokeCap = Paint.Cap.ROUND
            color = theme.trackColor
        }
        canvas.drawArc(rect, startAngle, sweepTotal, false, trackPaint)

        val urgencyRatio = if (!hasExam) {
            0.22f
        } else {
            (1f - (daysUntil.coerceIn(0, 21) / 21f)).coerceIn(0.14f, 1f)
        }
        val activeSweep = sweepTotal * urgencyRatio

        val arcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = strokePx
            strokeCap = Paint.Cap.ROUND
            color = ringColor
        }
        canvas.drawArc(rect, startAngle, activeSweep, false, arcPaint)

        val endRad = Math.toRadians((startAngle + activeSweep).toDouble())
        val dotX = cx + (radius * cos(endRad)).toFloat()
        val dotY = cy + (radius * sin(endRad)).toFloat()
        val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = if (theme.isLightAppearance) Color.WHITE else theme.textPrimary
        }
        canvas.drawCircle(dotX, dotY, strokePx * 0.34f, dotPaint)

        return bitmap
    }

    fun renderColorPillBar(
        context: Context,
        hexColor: String?,
        fallbackColor: Int,
        widthDp: Float = 4.5f,
        heightDp: Float = 22f
    ): Bitmap {
        val w = dp(context, widthDp).roundToInt().coerceAtLeast(6)
        val h = dp(context, heightDp).roundToInt().coerceAtLeast(24)
        val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val color = parseColorSafe(hexColor, fallbackColor)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            this.color = color
        }
        val radius = w / 2f
        canvas.drawRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), radius, radius, paint)
        return bitmap
    }

    fun renderColorDot(
        context: Context,
        hexColor: String?,
        fallbackColor: Int,
        sizeDp: Float = 10f
    ): Bitmap {
        val s = dp(context, sizeDp).roundToInt().coerceAtLeast(16)
        val bitmap = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val color = parseColorSafe(hexColor, fallbackColor)
        val outerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            this.color = withAlpha(color, 55)
        }
        val innerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            this.color = color
        }
        val r = s / 2f
        canvas.drawCircle(r, r, r, outerPaint)
        canvas.drawCircle(r, r, r * 0.65f, innerPaint)
        return bitmap
    }

    fun renderSlotNumberPill(
        context: Context,
        hexColor: String?,
        fallbackColor: Int,
        slotNumber: Int,
        isLightSurface: Boolean,
        sizeDp: Float = 24f
    ): Bitmap {
        val s = dp(context, sizeDp).roundToInt().coerceAtLeast(40)
        val bitmap = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val color = parseColorSafe(hexColor, fallbackColor)

        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            this.color = withAlpha(color, if (isLightSurface) 34 else 52)
        }
        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = dp(context, 1.25f)
            this.color = withAlpha(color, if (isLightSurface) 140 else 185)
        }
        val pad = dp(context, 1f)
        val rect = RectF(pad, pad, s - pad, s - pad)
        val corner = dp(context, 8f)
        canvas.drawRoundRect(rect, corner, corner, bgPaint)
        canvas.drawRoundRect(rect, corner, corner, borderPaint)

        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = if (isLightSurface) color else Color.WHITE
            textAlign = Paint.Align.CENTER
            textSize = s * 0.48f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val fm = textPaint.fontMetrics
        val textY = s / 2f - (fm.ascent + fm.descent) / 2f
        canvas.drawText("$slotNumber", s / 2f, textY, textPaint)

        return bitmap
    }

    fun renderCheckDoneBadge(
        context: Context,
        theme: WidgetTheme,
        sizeDp: Float = 38f
    ): Bitmap {
        val s = dp(context, sizeDp).roundToInt().coerceAtLeast(48)
        val bitmap = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = withAlpha(theme.accent, if (theme.isLightAppearance) 28 else 40)
        }
        val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = dp(context, 2f)
            color = theme.accent
        }
        val r = s / 2f
        canvas.drawCircle(r, r, r - dp(context, 2f), bgPaint)
        canvas.drawCircle(r, r, r - dp(context, 2f), ringPaint)

        val checkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = dp(context, 2.8f)
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
            color = theme.accent
        }
        val path = Path().apply {
            moveTo(s * 0.29f, s * 0.52f)
            lineTo(s * 0.44f, s * 0.67f)
            lineTo(s * 0.72f, s * 0.36f)
        }
        canvas.drawPath(path, checkPaint)
        return bitmap
    }
}
