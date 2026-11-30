package app.schooly.android

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.view.View
import android.widget.RemoteViews

class TodayTimetableWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateWidgets(context, appWidgetManager, appWidgetIds)
        WidgetSyncWorker.schedulePeriodic(context)
    }

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        WidgetSyncWorker.schedulePeriodic(context)
        WidgetSyncWorker.triggerImmediate(context)
    }

    companion object {
        private val ROW_IDS = intArrayOf(
            R.id.tt_row_1, R.id.tt_row_2, R.id.tt_row_3, R.id.tt_row_4, R.id.tt_row_5
        )
        private val SLOT_IDS = intArrayOf(
            R.id.tt_slot_1, R.id.tt_slot_2, R.id.tt_slot_3, R.id.tt_slot_4, R.id.tt_slot_5
        )
        private val NAME_IDS = intArrayOf(
            R.id.tt_name_1, R.id.tt_name_2, R.id.tt_name_3, R.id.tt_name_4, R.id.tt_name_5
        )
        private val LK_IDS = intArrayOf(
            R.id.tt_lk_1, R.id.tt_lk_2, R.id.tt_lk_3, R.id.tt_lk_4, R.id.tt_lk_5
        )

        fun updateWidgets(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
            val data = WidgetDataStore.loadSummary(context)
            val theme = WidgetTheme.forMode(context, data.colorMode)
            val openPlanner = WidgetDataStore.openTabPendingIntent(context, "planner", 105)
            val refreshPi = WidgetDataStore.refreshPendingIntent(context, 205)
            val checkBadge = WidgetBitmapRenderer.renderCheckDoneBadge(context, theme, 34f)

            for (appWidgetId in appWidgetIds) {
                val views = RemoteViews(context.packageName, R.layout.widget_today_timetable)

                views.setInt(R.id.widget_tt_root, "setBackgroundResource", theme.cardBgRes)
                views.setInt(R.id.tt_count_badge, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.tt_refresh_btn, "setColorFilter", theme.textMuted)
                views.setImageViewBitmap(R.id.tt_empty_icon, checkBadge)

                views.setTextColor(R.id.tt_weekday_title, theme.textPrimary)
                views.setTextColor(R.id.tt_count_badge, theme.accent)
                views.setTextColor(R.id.tt_empty_title, theme.textPrimary)
                views.setTextColor(R.id.tt_empty_sub, theme.textMuted)

                for (i in ROW_IDS.indices) {
                    views.setInt(ROW_IDS[i], "setBackgroundResource", theme.rowBgRes)
                    views.setInt(LK_IDS[i], "setBackgroundResource", theme.peachBadgeRes)
                    views.setTextColor(NAME_IDS[i], theme.textPrimary)
                    views.setTextColor(LK_IDS[i], theme.peachText)
                }

                if (!data.isSignedIn) {
                    views.setTextViewText(R.id.tt_weekday_title, "Stundenplan")
                    views.setTextViewText(R.id.tt_count_badge, "–")
                    views.setViewVisibility(R.id.tt_empty_box, View.GONE)
                    views.setViewVisibility(R.id.tt_list_container, View.VISIBLE)
                    views.setViewVisibility(R.id.tt_row_1, View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.tt_slot_1,
                        WidgetBitmapRenderer.renderSlotNumberPill(
                            context = context,
                            hexColor = null,
                            fallbackColor = theme.accent,
                            slotNumber = 1,
                            isLightSurface = theme.isLightAppearance,
                            sizeDp = 22f
                        )
                    )
                    views.setTextViewText(R.id.tt_name_1, context.getString(R.string.widget_login_hint))
                    views.setViewVisibility(R.id.tt_lk_1, View.GONE)
                    for (i in 1 until ROW_IDS.size) {
                        views.setViewVisibility(ROW_IDS[i], View.GONE)
                    }
                } else {
                    val tt = data.timetableToday
                    val lessons = tt.lessons
                    val baseTitle = tt.weekdayLabel.ifBlank { "Heute" }
                    val titleWithWeek = if (tt.abEnabled) "$baseTitle · ${tt.activeWeek}" else baseTitle
                    views.setTextViewText(R.id.tt_weekday_title, titleWithWeek)
                    views.setTextViewText(R.id.tt_count_badge, "${lessons.size} Std.")

                    if (lessons.isEmpty()) {
                        views.setViewVisibility(R.id.tt_list_container, View.GONE)
                        views.setViewVisibility(R.id.tt_empty_box, View.VISIBLE)
                        views.setTextViewText(R.id.tt_empty_title, "Unterrichtsfrei")
                        views.setTextViewText(
                            R.id.tt_empty_sub,
                            if (tt.weekdayKey == "sa" || tt.weekdayKey == "so") "Schönes Wochenende" else "Keine Stunden hinterlegt"
                        )
                    } else {
                        views.setViewVisibility(R.id.tt_empty_box, View.GONE)
                        views.setViewVisibility(R.id.tt_list_container, View.VISIBLE)
                        for (i in ROW_IDS.indices) {
                            if (i < lessons.size) {
                                val lesson = lessons[i]
                                views.setViewVisibility(ROW_IDS[i], View.VISIBLE)
                                views.setImageViewBitmap(
                                    SLOT_IDS[i],
                                    WidgetBitmapRenderer.renderSlotNumberPill(
                                        context = context,
                                        hexColor = lesson.color,
                                        fallbackColor = theme.accent,
                                        slotNumber = lesson.slot,
                                        isLightSurface = theme.isLightAppearance,
                                        sizeDp = 22f
                                    )
                                )
                                val metaParts = listOf(lesson.time, lesson.room).filter { it.isNotBlank() }
                                val displayLabel = if (metaParts.isNotEmpty()) {
                                    "${lesson.name} · ${metaParts.joinToString(" · ")}"
                                } else {
                                    lesson.name
                                }
                                views.setTextViewText(NAME_IDS[i], displayLabel)
                                views.setViewVisibility(LK_IDS[i], if (lesson.isLK) View.VISIBLE else View.GONE)
                            } else {
                                views.setViewVisibility(ROW_IDS[i], View.GONE)
                            }
                        }
                    }
                }

                views.setOnClickPendingIntent(R.id.widget_tt_root, openPlanner)
                views.setOnClickPendingIntent(R.id.tt_refresh_btn, refreshPi)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
