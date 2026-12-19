package app.schooly.android

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.view.View
import android.widget.RemoteViews

class DashboardOverviewWidgetProvider : AppWidgetProvider() {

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
        fun updateWidgets(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
            val data = WidgetDataStore.loadSummary(context)
            val theme = WidgetTheme.forMode(context, data.colorMode)
            val openHome = WidgetDataStore.openTabPendingIntent(context, "home", 106)
            val openSubjects = WidgetDataStore.openTabPendingIntent(context, "subjects", 107)
            val openPlanner = WidgetDataStore.openTabPendingIntent(context, "planner", 108)
            val openTasks = WidgetDataStore.openTabPendingIntent(context, "tasks", 109)
            val addTaskPi = WidgetDataStore.openTabPendingIntent(context, "add-task", 110)
            val refreshPi = WidgetDataStore.refreshPendingIntent(context, 206)

            val gaugeBitmap = WidgetBitmapRenderer.renderAverageGauge(
                context = context,
                theme = theme,
                progressRatio = data.average.progressRatio,
                hasGrades = data.isSignedIn && data.average.hasGrades,
                sizeDp = 82f,
                strokeDp = 7.5f
            )

            val exam = if (data.isSignedIn) data.nextExam else null
            val examBarBitmap = WidgetBitmapRenderer.renderColorPillBar(
                context = context,
                hexColor = exam?.subjectColor,
                fallbackColor = theme.accent,
                widthDp = 4f,
                heightDp = 30f
            )

            for (appWidgetId in appWidgetIds) {
                val views = RemoteViews(context.packageName, R.layout.widget_dashboard_overview)

                views.setInt(R.id.widget_cockpit_root, "setBackgroundResource", theme.cardBgRes)
                views.setInt(R.id.cockpit_halfyear_badge, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.cockpit_add_btn, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.cockpit_add_btn, "setColorFilter", theme.accent)
                views.setInt(R.id.cockpit_refresh_btn, "setColorFilter", theme.textMuted)

                views.setInt(R.id.cockpit_avg_card, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.cockpit_exam_card, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.cockpit_tt_card, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.cockpit_tasks_card, "setBackgroundResource", theme.innerPanelRes)

                views.setImageViewBitmap(R.id.cockpit_gauge_img, gaugeBitmap)
                views.setImageViewBitmap(R.id.cockpit_exam_bar, examBarBitmap)

                views.setTextColor(R.id.cockpit_brand_title, theme.textPrimary)
                views.setTextColor(R.id.cockpit_halfyear_badge, theme.accent)
                views.setTextColor(R.id.cockpit_updated_text, theme.textMuted)
                views.setTextColor(R.id.cockpit_avg_value, theme.textPrimary)
                views.setTextColor(R.id.cockpit_avg_unit, theme.textMuted)
                views.setTextColor(R.id.cockpit_avg_secondary, theme.accent)
                views.setTextColor(R.id.cockpit_exam_label, theme.textMuted)
                views.setTextColor(R.id.cockpit_exam_title, theme.textPrimary)
                views.setTextColor(R.id.cockpit_tt_label, theme.textMuted)
                views.setTextColor(R.id.cockpit_tt_value, theme.textPrimary)
                views.setTextColor(R.id.cockpit_tt_sub, theme.accent)
                views.setTextColor(R.id.cockpit_tasks_label, theme.textMuted)
                views.setTextColor(R.id.cockpit_tasks_value, theme.textPrimary)

                if (!data.isSignedIn) {
                    views.setViewVisibility(R.id.cockpit_halfyear_badge, View.GONE)
                    views.setTextViewText(R.id.cockpit_updated_text, "")
                    views.setTextViewText(R.id.cockpit_avg_value, "–")
                    views.setTextViewText(R.id.cockpit_avg_unit, "")
                    views.setTextViewText(R.id.cockpit_avg_secondary, "Nicht verknüpft")

                    views.setInt(R.id.cockpit_exam_badge, "setBackgroundResource", theme.peachBadgeRes)
                    views.setTextColor(R.id.cockpit_exam_badge, theme.peachText)
                    views.setTextViewText(R.id.cockpit_exam_label, "Schooly")
                    views.setTextViewText(R.id.cockpit_exam_badge, "Login")
                    views.setTextViewText(R.id.cockpit_exam_title, context.getString(R.string.widget_login_hint))

                    views.setTextViewText(R.id.cockpit_tt_label, "Stundenplan")
                    views.setTextViewText(R.id.cockpit_tt_value, "–")
                    views.setTextViewText(R.id.cockpit_tt_sub, "Tippen")
                    views.setViewVisibility(R.id.cockpit_tt_mascot, View.GONE)

                    views.setTextViewText(R.id.cockpit_tasks_label, "Aufgaben")
                    views.setTextViewText(R.id.cockpit_tasks_value, "–")
                    views.setTextColor(R.id.cockpit_tasks_sub, theme.accent)
                    views.setTextViewText(R.id.cockpit_tasks_sub, "Tippen")
                } else {
                    if (data.average.halfYear.isNotBlank()) {
                        views.setViewVisibility(R.id.cockpit_halfyear_badge, View.VISIBLE)
                        views.setTextViewText(R.id.cockpit_halfyear_badge, data.average.halfYear)
                    } else {
                        views.setViewVisibility(R.id.cockpit_halfyear_badge, View.GONE)
                    }
                    views.setTextViewText(R.id.cockpit_updated_text, data.updatedHm)

                    views.setTextViewText(R.id.cockpit_avg_value, data.average.displayValue)
                    views.setTextViewText(
                        R.id.cockpit_avg_unit,
                        if (data.average.hasGrades) data.average.unitLabel else ""
                    )
                    views.setTextViewText(
                        R.id.cockpit_avg_secondary,
                        if (data.average.hasGrades) data.average.secondaryLabel else "Keine Noten"
                    )

                    if (exam == null) {
                        views.setInt(R.id.cockpit_exam_badge, "setBackgroundResource", theme.accentBadgeRes)
                        views.setTextColor(R.id.cockpit_exam_badge, theme.accent)
                        views.setTextViewText(R.id.cockpit_exam_label, "Nächste Prüfung")
                        views.setTextViewText(R.id.cockpit_exam_badge, "Frei")
                        views.setTextViewText(R.id.cockpit_exam_title, "Keine offene Klausur")
                    } else {
                        val isUrgent = exam.daysUntil <= 1
                        views.setInt(
                            R.id.cockpit_exam_badge,
                            "setBackgroundResource",
                            if (isUrgent) theme.urgentBadgeRes else theme.peachBadgeRes
                        )
                        views.setTextColor(
                            R.id.cockpit_exam_badge,
                            if (isUrgent) theme.urgent else theme.peachText
                        )
                        val examMeta = listOf(exam.type, exam.subjectName).filter { it.isNotBlank() }.joinToString(" · ")
                        views.setTextViewText(R.id.cockpit_exam_label, examMeta)
                        views.setTextViewText(R.id.cockpit_exam_badge, exam.countdownLabel)
                        views.setTextViewText(R.id.cockpit_exam_title, exam.title)
                    }

                    val tt = data.timetableToday
                    views.setTextViewText(R.id.cockpit_tt_label, tt.weekdayLabel.ifBlank { "Heute" })
                    views.setTextViewText(R.id.cockpit_tt_value, "${tt.lessons.size} Std.")
                    val ttPreview = if (tt.lessons.isEmpty()) {
                        "Unterrichtsfrei"
                    } else {
                        tt.lessons.take(2).joinToString(", ") { it.name }
                    }
                    views.setTextViewText(R.id.cockpit_tt_sub, ttPreview)
                    views.setImageViewResource(R.id.cockpit_tt_mascot, R.drawable.mascot_chill)
                    views.setViewVisibility(R.id.cockpit_tt_mascot, if (tt.lessons.isEmpty()) View.VISIBLE else View.GONE)

                    val openCount = data.tasks.openCount
                    val nextTask = data.tasks.items.firstOrNull()
                    views.setTextViewText(R.id.cockpit_tasks_label, "Aufgaben")
                    views.setTextViewText(R.id.cockpit_tasks_value, "$openCount offen")
                    if (nextTask != null) {
                        val nextUrgent = nextTask.daysUntil <= 1
                        views.setTextColor(R.id.cockpit_tasks_sub, if (nextUrgent) theme.urgent else theme.accent)
                        views.setTextViewText(R.id.cockpit_tasks_sub, "${nextTask.dueLabel} · ${nextTask.title}")
                    } else {
                        views.setTextColor(R.id.cockpit_tasks_sub, theme.accent)
                        views.setTextViewText(R.id.cockpit_tasks_sub, "Alles erledigt")
                    }
                }

                views.setOnClickPendingIntent(R.id.widget_cockpit_root, openHome)
                views.setOnClickPendingIntent(R.id.cockpit_avg_card, openSubjects)
                views.setOnClickPendingIntent(R.id.cockpit_exam_card, openPlanner)
                views.setOnClickPendingIntent(R.id.cockpit_tt_card, openPlanner)
                views.setOnClickPendingIntent(R.id.cockpit_tasks_card, openTasks)
                views.setOnClickPendingIntent(R.id.cockpit_add_btn, addTaskPi)
                views.setOnClickPendingIntent(R.id.cockpit_refresh_btn, refreshPi)
                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
