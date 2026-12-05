package app.schooly.android

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews

class QuickActionsWidgetProvider : AppWidgetProvider() {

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

            val addGradePi = WidgetDataStore.openTabPendingIntent(context, "add-grade", 130)
            val addTaskPi = WidgetDataStore.openTabPendingIntent(context, "add-task", 131)
            val openSubjectsPi = WidgetDataStore.openTabPendingIntent(context, "subjects", 132)
            val openPlannerPi = WidgetDataStore.openTabPendingIntent(context, "planner", 133)
            val openHomePi = WidgetDataStore.openTabPendingIntent(context, "home", 134)

            for (appWidgetId in appWidgetIds) {
                val views = RemoteViews(context.packageName, R.layout.widget_quick_actions)

                views.setInt(R.id.widget_quick_actions_root, "setBackgroundResource", theme.cardBgRes)

                views.setInt(R.id.quick_grade_btn, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.quick_task_btn, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.quick_subjects_btn, "setBackgroundResource", theme.innerPanelRes)
                views.setInt(R.id.quick_calendar_btn, "setBackgroundResource", theme.innerPanelRes)

                views.setInt(R.id.quick_grade_icon, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.quick_grade_icon, "setColorFilter", theme.accent)

                views.setInt(R.id.quick_task_icon, "setBackgroundResource", theme.peachBadgeRes)
                views.setInt(R.id.quick_task_icon, "setColorFilter", theme.peachText)

                views.setInt(R.id.quick_subjects_icon, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.quick_subjects_icon, "setColorFilter", theme.accent)

                views.setInt(R.id.quick_calendar_icon, "setBackgroundResource", theme.accentBadgeRes)
                views.setInt(R.id.quick_calendar_icon, "setColorFilter", theme.accent)

                views.setTextColor(R.id.quick_grade_label, theme.textPrimary)
                views.setTextColor(R.id.quick_task_label, theme.textPrimary)
                views.setTextColor(R.id.quick_subjects_label, theme.textPrimary)
                views.setTextColor(R.id.quick_calendar_label, theme.textPrimary)

                views.setOnClickPendingIntent(R.id.widget_quick_actions_root, openHomePi)
                views.setOnClickPendingIntent(R.id.quick_grade_btn, addGradePi)
                views.setOnClickPendingIntent(R.id.quick_task_btn, addTaskPi)
                views.setOnClickPendingIntent(R.id.quick_subjects_btn, openSubjectsPi)
                views.setOnClickPendingIntent(R.id.quick_calendar_btn, openPlannerPi)

                appWidgetManager.updateAppWidget(appWidgetId, views)
            }
        }
    }
}
