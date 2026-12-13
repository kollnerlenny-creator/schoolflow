package app.schooly.android

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color

data class WidgetTheme(
    val mode: String,
    val cardBgRes: Int,
    val innerPanelRes: Int,
    val rowBgRes: Int,
    val accentBadgeRes: Int,
    val peachBadgeRes: Int,
    val urgentBadgeRes: Int,
    val mutedBadgeRes: Int,
    val dotRes: Int,
    val appBgColor: Int,
    val textPrimary: Int,
    val textMuted: Int,
    val accent: Int,
    val accentBright: Int,
    val trackColor: Int,
    val amberColor: Int,
    val peachText: Int,
    val urgent: Int,
    val isLightAppearance: Boolean
) {
    companion object {
        fun normalizeMode(mode: String?): String? {
            return when (mode?.trim()?.lowercase()) {
                "light", "evening", "dim", "dark", "material_you" -> mode.trim().lowercase()
                "materialyou", "system", "dynamic" -> "material_you"
                else -> null
            }
        }

        fun resolveEffectiveMode(context: Context, explicitMode: String?): String {
            normalizeMode(explicitMode)?.let { return it }
            normalizeMode(WidgetDataStore.getColorMode(context))?.let { return it }
            val nightFlags = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
            return if (nightFlags == Configuration.UI_MODE_NIGHT_YES) "dark" else "light"
        }

        private fun safeResColor(context: Context, resId: Int, fallback: Int): Int {
            return try {
                context.resources.getColor(resId, context.theme)
            } catch (_: Exception) {
                fallback
            }
        }

        fun forMode(context: Context, explicitMode: String? = null): WidgetTheme {
            return when (resolveEffectiveMode(context, explicitMode)) {
                "material_you" -> {
                    val nightFlags = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                    val isNight = nightFlags == Configuration.UI_MODE_NIGHT_YES
                    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
                        val accentCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_accent1_200 else android.R.color.system_accent1_600,
                            if (isNight) Color.parseColor("#5EC28F") else Color.parseColor("#2D694C")
                        )
                        val accentBrightCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_accent1_100 else android.R.color.system_accent1_400,
                            if (isNight) Color.parseColor("#88DFB3") else Color.parseColor("#47996F")
                        )
                        val surfaceBgCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_neutral1_900 else android.R.color.system_neutral1_50,
                            if (isNight) Color.parseColor("#111412") else Color.parseColor("#F2ECE1")
                        )
                        val trackCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_neutral2_700 else android.R.color.system_neutral2_200,
                            if (isNight) Color.parseColor("#2B3530") else Color.parseColor("#DFD5C5")
                        )
                        val textMainCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_neutral1_50 else android.R.color.system_neutral1_900,
                            if (isNight) Color.parseColor("#F5F0E6") else Color.parseColor("#26231E")
                        )
                        val textSubCol = safeResColor(
                            context,
                            if (isNight) android.R.color.system_neutral2_300 else android.R.color.system_neutral2_600,
                            if (isNight) Color.parseColor("#ABA396") else Color.parseColor("#6E665E")
                        )
                        WidgetTheme(
                            mode = "material_you",
                            cardBgRes = if (isNight) R.drawable.widget_card_bg_dark else R.drawable.widget_card_bg_light,
                            innerPanelRes = if (isNight) R.drawable.widget_inner_panel_dark else R.drawable.widget_inner_panel_light,
                            rowBgRes = if (isNight) R.drawable.widget_row_bg_dark else R.drawable.widget_row_bg_light,
                            accentBadgeRes = if (isNight) R.drawable.widget_accent_badge_dark else R.drawable.widget_accent_badge_light,
                            peachBadgeRes = if (isNight) R.drawable.widget_peach_badge_dark else R.drawable.widget_peach_badge_light,
                            urgentBadgeRes = if (isNight) R.drawable.widget_urgent_badge_dark else R.drawable.widget_urgent_badge_light,
                            mutedBadgeRes = if (isNight) R.drawable.widget_muted_badge_dark else R.drawable.widget_muted_badge_light,
                            dotRes = if (isNight) R.drawable.widget_dot_dark else R.drawable.widget_dot_light,
                            appBgColor = surfaceBgCol,
                            textPrimary = textMainCol,
                            textMuted = textSubCol,
                            accent = accentCol,
                            accentBright = accentBrightCol,
                            trackColor = trackCol,
                            amberColor = if (isNight) Color.parseColor("#FBBF24") else Color.parseColor("#C27A14"),
                            peachText = if (isNight) Color.parseColor("#FFD89C") else Color.parseColor("#7A4E00"),
                            urgent = if (isNight) Color.parseColor("#F87171") else Color.parseColor("#B91C1C"),
                            isLightAppearance = !isNight
                        )
                    } else {
                        forMode(context, if (isNight) "dark" else "light")
                    }
                }
                "evening" -> WidgetTheme(
                    mode = "evening",
                    cardBgRes = R.drawable.widget_card_bg_evening,
                    innerPanelRes = R.drawable.widget_inner_panel_evening,
                    rowBgRes = R.drawable.widget_row_bg_evening,
                    accentBadgeRes = R.drawable.widget_accent_badge_evening,
                    peachBadgeRes = R.drawable.widget_peach_badge_evening,
                    urgentBadgeRes = R.drawable.widget_urgent_badge_light,
                    mutedBadgeRes = R.drawable.widget_muted_badge_light,
                    dotRes = R.drawable.widget_dot_light,
                    appBgColor = Color.parseColor("#EADCC7"),
                    textPrimary = Color.parseColor("#2C241C"),
                    textMuted = Color.parseColor("#6B5B47"),
                    accent = Color.parseColor("#2D694C"),
                    accentBright = Color.parseColor("#47996F"),
                    trackColor = Color.parseColor("#D4C2A8"),
                    amberColor = Color.parseColor("#C27A14"),
                    peachText = Color.parseColor("#6E4400"),
                    urgent = Color.parseColor("#B91C1C"),
                    isLightAppearance = true
                )
                "dim" -> WidgetTheme(
                    mode = "dim",
                    cardBgRes = R.drawable.widget_card_bg_dim,
                    innerPanelRes = R.drawable.widget_inner_panel_dim,
                    rowBgRes = R.drawable.widget_row_bg_dim,
                    accentBadgeRes = R.drawable.widget_accent_badge_dim,
                    peachBadgeRes = R.drawable.widget_peach_badge_dim,
                    urgentBadgeRes = R.drawable.widget_urgent_badge_dark,
                    mutedBadgeRes = R.drawable.widget_muted_badge_dark,
                    dotRes = R.drawable.widget_dot_dark,
                    appBgColor = Color.parseColor("#252B28"),
                    textPrimary = Color.parseColor("#F3EFE6"),
                    textMuted = Color.parseColor("#B4AEA2"),
                    accent = Color.parseColor("#5EC28F"),
                    accentBright = Color.parseColor("#88DFB3"),
                    trackColor = Color.parseColor("#424F49"),
                    amberColor = Color.parseColor("#F59E0B"),
                    peachText = Color.parseColor("#FFCF87"),
                    urgent = Color.parseColor("#F87171"),
                    isLightAppearance = false
                )
                "dark" -> WidgetTheme(
                    mode = "dark",
                    cardBgRes = R.drawable.widget_card_bg_dark,
                    innerPanelRes = R.drawable.widget_inner_panel_dark,
                    rowBgRes = R.drawable.widget_row_bg_dark,
                    accentBadgeRes = R.drawable.widget_accent_badge_dark,
                    peachBadgeRes = R.drawable.widget_peach_badge_dark,
                    urgentBadgeRes = R.drawable.widget_urgent_badge_dark,
                    mutedBadgeRes = R.drawable.widget_muted_badge_dark,
                    dotRes = R.drawable.widget_dot_dark,
                    appBgColor = Color.parseColor("#111412"),
                    textPrimary = Color.parseColor("#F5F0E6"),
                    textMuted = Color.parseColor("#ABA396"),
                    accent = Color.parseColor("#5EC28F"),
                    accentBright = Color.parseColor("#88DFB3"),
                    trackColor = Color.parseColor("#2B3530"),
                    amberColor = Color.parseColor("#FBBF24"),
                    peachText = Color.parseColor("#FFD89C"),
                    urgent = Color.parseColor("#F87171"),
                    isLightAppearance = false
                )
                else -> WidgetTheme(
                    mode = "light",
                    cardBgRes = R.drawable.widget_card_bg_light,
                    innerPanelRes = R.drawable.widget_inner_panel_light,
                    rowBgRes = R.drawable.widget_row_bg_light,
                    accentBadgeRes = R.drawable.widget_accent_badge_light,
                    peachBadgeRes = R.drawable.widget_peach_badge_light,
                    urgentBadgeRes = R.drawable.widget_urgent_badge_light,
                    mutedBadgeRes = R.drawable.widget_muted_badge_light,
                    dotRes = R.drawable.widget_dot_light,
                    appBgColor = Color.parseColor("#F2ECE1"),
                    textPrimary = Color.parseColor("#26231E"),
                    textMuted = Color.parseColor("#6E665E"),
                    accent = Color.parseColor("#2D694C"),
                    accentBright = Color.parseColor("#47996F"),
                    trackColor = Color.parseColor("#DFD5C5"),
                    amberColor = Color.parseColor("#C27A14"),
                    peachText = Color.parseColor("#7A4E00"),
                    urgent = Color.parseColor("#B91C1C"),
                    isLightAppearance = true
                )
            }
        }
    }
}
