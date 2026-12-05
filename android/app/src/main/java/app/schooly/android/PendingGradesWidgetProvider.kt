package app.schooly.android

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.view.View
import android.widget.RemoteViews

class PendingGradesWidgetProvider : AppWidgetProvider() {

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
            R.id.pending_row_1, R.id.pending_row_2, R.id.pending_row_3, R.id.pending_row_4
        )
        private val BAR_IDS = intArrayOf(
            R.id.pending_bar_1, R.id.pending_bar_2, R.id.pending_bar_3, R.id.pending_bar_4
        )
        private val TITLE_IDS = intArrayOf(
            R.id.pending_title_1, R.id.pending_title_2, R.id.pending_title_3, R.id.pending_title_4
        )
        private val SUB_IDS = intArrayOf(
            R.id.pending_sub_1, R.id.pending_sub_2, R.id.pending_sub_3, R.id.pending_sub_4
        )
        private val ACTION_IDS = intArrayOf(
            R.id.pending_action_1, R.id.pending_action_2, R.id.pending_action_3, R.id.pending_action_4
        )

        fun updateWidgets(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
            val data = WidgetDataStore.loadSummary(context)
            val theme = WidgetTheme.forMode(context, data.colorMode)
            val openHome = WidgetDataStore.openTabPendingIntent(context, "home", 120)
            val addPendingPi = WidgetDataStore.openTabPendingIntent(context, "add-pending-grade", 121)
            val refreshPi = WidgetDataStore.refreshPendingIntent(context, 220)
            val checkBadge = WidgetBitmapRenderer.renderCheckDoneBadge(context, theme, 36f)

            for (appWidgetId in appWidgetIds) {
                val views = RemoteViews(context.packageName, R.layout.widget_pending_grades)

                views.setInt(R.id.widget_pending_grades_root, "setBackgroundResource", theme.cardBgRes)
                views.setInt(R.id.pending_count_badge, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.pending_add_btn, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.pending_add_btn, "setColorFilter", theme.accent)
                views.setInt(R.id.pending_refresh_btn, "setColorFilter", theme.textMuted)
                views.setImageViewBitmap(R.id.pending_empty_icon, checkBadge)

                views.setTextColor(R.id.pending_header_title, theme.textPrimary)
                views.setTextColor(R.id.pending_count_badge, theme.accent)
                views.setTextColor(R.id.pending_empty_text, theme.textMuted)

                for (i in ROW_IDS.indices) {
                    views.setInt(ROW_IDS[i], "setBackgroundResource", theme.rowBgRes)
                    views.setTextColor(TITLE_IDS[i], theme.textPrimary)
                    views.setTextColor(SUB_IDS[i], theme.textMuted)
                    views.setInt(ACTION_IDS[i], "setBackgroundResource", theme.accentBadgeRes)
                    views.setTextColor(ACTION_IDS[i], theme.accent)
                }

                if (!data.isSignedIn) {
                    views.setTextViewText(R.id.pending_count_badge, "–")
                    views.setViewVisibility(R.id.pending_empty_box, View.GONE)
                    views.setViewVisibility(R.id.pending_list_container, View.VISIBLE)
                    views.setViewVisibility(R.id.pending_row_1, View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.pending_bar_1,
                        WidgetBitmapRenderer.renderColorPillBar(context, null, theme.accent, 4f, 22f)
                    )
                    views.setTextViewText(R.id.pending_title_1, context.getString(R.string.widget_login_hint))
                    views.setViewVisibility(R.id.pending_sub_1, View.GONE)
                    views.setTextViewText(R.id.pending_action_1, "Tippen")
                    views.setOnClickPendingIntent(R.id.pending_row_1, openHome)
                    for (i in 1 until ROW_IDS.size) {
                        views.setViewVisibility(ROW_IDS[i], View.GONE)
                    }
                } else {
                    val items = data.pendingGrades.items
                    views.setTextViewText(R.id.pending_count_badge, data.pendingGrades.openCount.toString())

                    if (items.isEmpty()) {
                        views.setViewVisibility(R.id.pending_list_container, View.GONE)
                        views.setViewVisibility(R.id.pending_empty_box, View.VISIBLE)
                        views.setTextViewText(R.id.pending_empty_text, "Alles eingetragen")
                    } else {
                        views.setViewVisibility(R.id.pending_empty_box, View.GONE)
                        views.setViewVisibility(R.id.pending_list_container, View.VISIBLE)
                        for (i in ROW_IDS.indices) {
                            if (i < items.size) {
                                val item = items[i]
                                val subLine = listOf(item.subjectName, item.type, item.dateFormatted)
                                    .filter { it.isNotBlank() }
                                    .joinToString(" · ")

                                val barBmp = WidgetBitmapRenderer.renderColorPillBar(
                                    context = context,
                                    hexColor = item.subjectColor,
                                    fallbackColor = theme.accent,
                                    widthDp = 4f,
                                    heightDp = 24f
                                )
                                views.setViewVisibility(ROW_IDS[i], View.VISIBLE)
                                views.setImageViewBitmap(BAR_IDS[i], barBmp)
                                views.setTextViewText(TITLE_IDS[i], item.label.ifBlank { item.type })

                                if (subLine.isNotBlank()) {
                                    views.setViewVisibility(SUB_IDS[i], View.VISIBLE)
                                    views.setTextViewText(SUB_IDS[i], subLine)
                                } else {
                                    views.setViewVisibility(SUB_IDS[i], View.GONE)
                                }

                                views.setTextViewText(ACTION_IDS[i], "Eintragen ›")
                                val rowIntent = WidgetDataStore.openTabPendingIntent(
                                    context = context,
                                    tab = "pending-grade",
                                    requestCode = 301 + i,
                                    pendingGradeKey = item.key
                                )
                                views.setOnClickPendingIntent(ROW_IDS[i], rowIntent)
                            } else {
                                views.setViewVisibility(ROW_IDS[i], View.GONE)
                            }
                        }
                    }
                }

                views.setOnClickPendingIntent(R.id.widget_pending_grades_root, openHome)
                views.setOnClickPendingIntent(R.id.pending_add_btn, addPendingPi)
                views.setOnClickPendingIntent(R.id.pending_refresh_btn, refreshPi)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
