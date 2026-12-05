package app.schooly.android

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import org.json.JSONArray
import org.json.JSONObject

data class AverageWidgetData(
    val hasGrades: Boolean = false,
    val displayValue: String = "–",
    val unitLabel: String = "Pkt.",
    val secondaryLabel: String = "Schooly",
    val halfYear: String = "",
    val activeSubjectsCount: Int = 0,
    val progressRatio: Float = 0f
)

data class ExamWidgetData(
    val id: String = "",
    val title: String = "",
    val type: String = "Klausur",
    val subjectName: String = "",
    val subjectColor: String = "#2D694C",
    val dateFormatted: String = "",
    val daysUntil: Int = 0,
    val countdownLabel: String = ""
)

data class TaskRowData(
    val id: String = "",
    val title: String = "",
    val type: String = "Aufgabe",
    val subjectName: String = "",
    val subjectColor: String = "#2D694C",
    val dueLabel: String = "",
    val dateFormatted: String = "",
    val daysUntil: Int = 0
)

data class TasksWidgetData(
    val openCount: Int = 0,
    val items: List<TaskRowData> = emptyList()
)

data class PendingGradeRowData(
    val key: String = "",
    val isFromPlanner: Boolean = false,
    val taskId: String = "",
    val gradeId: String = "",
    val subjectId: String = "",
    val subjectName: String = "",
    val subjectColor: String = "#2D694C",
    val label: String = "",
    val type: String = "Klausur",
    val date: String = "",
    val dateFormatted: String = ""
)

data class PendingGradesWidgetData(
    val openCount: Int = 0,
    val items: List<PendingGradeRowData> = emptyList()
)

data class TimetableLessonData(
    val id: String = "",
    val name: String = "",
    val color: String = "#2D694C",
    val isLK: Boolean = false,
    val slot: Int = 1,
    val time: String = "",
    val room: String = "",
    val teacher: String = ""
)

data class TimetableTodayData(
    val weekdayKey: String = "",
    val weekdayLabel: String = "Heute",
    val weekdayShort: String = "He",
    val activeWeek: String = "A",
    val abEnabled: Boolean = false,
    val lessons: List<TimetableLessonData> = emptyList()
)

data class CategoryReminderRule(
    val enabled: Boolean = true,
    val daysList: List<Int> = listOf(1)
)

data class ReminderSettingsData(
    val enabled: Boolean = false,
    val daysBefore: Int = 1,
    val daysList: List<Int> = listOf(1),
    val time: String = "18:00",
    val rules: Map<String, CategoryReminderRule> = emptyMap()
) {
    fun ruleFor(category: String): CategoryReminderRule {
        rules[category]?.let { return it }
        return if (category == "Hausaufgabe") {
            CategoryReminderRule(enabled = false, daysList = listOf(1, 0))
        } else {
            CategoryReminderRule(enabled = true, daysList = daysList.ifEmpty { listOf(daysBefore) })
        }
    }
}

data class ApkUpdateData(
    val active: Boolean = false,
    val announcementId: String = "",
    val title: String = "",
    val message: String = "",
    val versionLabel: String = "",
    val downloadUrl: String = "",
    val targetAudience: String = "all"
)

data class SchoolyWidgetSummary(
    val isSignedIn: Boolean = false,
    val colorMode: String? = null,
    val average: AverageWidgetData = AverageWidgetData(),
    val nextExam: ExamWidgetData? = null,
    val tasks: TasksWidgetData = TasksWidgetData(),
    val pendingGrades: PendingGradesWidgetData = PendingGradesWidgetData(),
    val timetableToday: TimetableTodayData = TimetableTodayData(),
    val reminders: ReminderSettingsData = ReminderSettingsData(),
    val apkUpdate: ApkUpdateData? = null,
    val updatedHm: String = ""
)

object WidgetDataStore {
    private const val PREFS_NAME = "schooly_widget_store"
    private const val KEY_API_URL = "api_url"
    private const val KEY_TOKEN = "widget_token"
    private const val KEY_SUMMARY_JSON = "summary_json"
    private const val KEY_SIGNED_IN = "signed_in"
    private const val KEY_COLOR_MODE = "color_mode"

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveColorMode(context: Context, rawMode: String?, refreshWidgets: Boolean = true) {
        val normalized = WidgetTheme.normalizeMode(rawMode) ?: return
        val current = prefs(context).getString(KEY_COLOR_MODE, null)
        if (current != normalized) {
            prefs(context).edit().putString(KEY_COLOR_MODE, normalized).apply()
            if (refreshWidgets) {
                updateAllWidgets(context)
            }
        }
    }

    fun getColorMode(context: Context): String? =
        WidgetTheme.normalizeMode(prefs(context).getString(KEY_COLOR_MODE, null))

    fun saveFullBridgePayload(context: Context, rawPayloadJson: String) {
        try {
            val obj = JSONObject(rawPayloadJson)
            val apiUrl = obj.optString("apiUrl", "").trim()
            val token = obj.optString("token", "").trim()
            val summaryObj = obj.optJSONObject("summary")

            val editor = prefs(context).edit()
            if (apiUrl.startsWith("https://")) {
                editor.putString(KEY_API_URL, apiUrl)
            }
            if (token.isNotEmpty()) {
                editor.putString(KEY_TOKEN, token)
            }
            if (summaryObj != null) {
                editor.putString(KEY_SUMMARY_JSON, summaryObj.toString())
                WidgetTheme.normalizeMode(summaryObj.optString("colorMode", ""))?.let {
                    editor.putString(KEY_COLOR_MODE, it)
                }
            }
            editor.putBoolean(KEY_SIGNED_IN, true)
            editor.apply()

            updateAllWidgets(context)
        } catch (_: Exception) {
        }
    }

    fun saveSummaryOnly(context: Context, summaryJson: String) {
        if (summaryJson.isBlank()) return
        try {
            val parsed = JSONObject(summaryJson)
            val editor = prefs(context).edit()
                .putString(KEY_SUMMARY_JSON, parsed.toString())
                .putBoolean(KEY_SIGNED_IN, true)
            WidgetTheme.normalizeMode(parsed.optString("colorMode", ""))?.let {
                editor.putString(KEY_COLOR_MODE, it)
            }
            editor.apply()
            updateAllWidgets(context)
        } catch (_: Exception) {
        }
    }

    fun clearTokenOnly(context: Context) {
        prefs(context).edit()
            .remove(KEY_TOKEN)
            .apply()
    }

    fun clearAll(context: Context) {
        prefs(context).edit()
            .remove(KEY_TOKEN)
            .remove(KEY_SUMMARY_JSON)
            .putBoolean(KEY_SIGNED_IN, false)
            .apply()
        updateAllWidgets(context)
    }

    fun getApiUrl(context: Context): String {
        val stored = prefs(context).getString(KEY_API_URL, "") ?: ""
        return if (stored.startsWith("https://")) stored else "${BuildConfig.SCHOOLY_APP_URL}/api/widget-summary"
    }

    fun getToken(context: Context): String =
        prefs(context).getString(KEY_TOKEN, "") ?: ""

    private fun parseDaysArray(arr: JSONArray?, fallback: List<Int>): List<Int> {
        val list = mutableListOf<Int>()
        if (arr != null) {
            for (i in 0 until arr.length()) {
                val d = arr.optInt(i, -1)
                if (d in 0..30 && !list.contains(d)) {
                    list.add(d)
                }
            }
        }
        return if (list.isNotEmpty()) list.sortedDescending() else fallback
    }

    fun loadSummary(context: Context): SchoolyWidgetSummary {
        val p = prefs(context)
        val storedColorMode = WidgetTheme.normalizeMode(p.getString(KEY_COLOR_MODE, null))
        val signedIn = p.getBoolean(KEY_SIGNED_IN, false)
        val rawJson = p.getString(KEY_SUMMARY_JSON, "") ?: ""
        if (!signedIn || rawJson.isBlank()) {
            return SchoolyWidgetSummary(isSignedIn = false, colorMode = storedColorMode)
        }

        return try {
            val root = JSONObject(rawJson)
            val resolvedColorMode = WidgetTheme.normalizeMode(root.optString("colorMode", "")) ?: storedColorMode

            val avgObj = root.optJSONObject("average")
            val average = if (avgObj != null) {
                val hasGrades = avgObj.optBoolean("hasGrades", false)
                val rawProgress = avgObj.optDouble("progressRatio", Double.NaN)
                val progress = if (rawProgress.isNaN()) {
                    if (hasGrades) 0.65f else 0f
                } else {
                    rawProgress.toFloat().coerceIn(0f, 1f)
                }
                AverageWidgetData(
                    hasGrades = hasGrades,
                    displayValue = avgObj.optString("displayValue", "–"),
                    unitLabel = avgObj.optString("unitLabel", "Pkt."),
                    secondaryLabel = avgObj.optString("secondaryLabel", "Schooly"),
                    halfYear = avgObj.optString("halfYear", ""),
                    activeSubjectsCount = avgObj.optInt("activeSubjectsCount", 0),
                    progressRatio = progress
                )
            } else {
                AverageWidgetData()
            }

            val examObj = root.optJSONObject("nextExam")
            val nextExam = if (examObj != null && !root.isNull("nextExam")) {
                ExamWidgetData(
                    id = examObj.optString("id", ""),
                    title = examObj.optString("title", "Klausur"),
                    type = examObj.optString("type", "Klausur"),
                    subjectName = examObj.optString("subjectName", ""),
                    subjectColor = examObj.optString("subjectColor", "#2D694C").ifBlank { "#2D694C" },
                    dateFormatted = examObj.optString("dateFormatted", ""),
                    daysUntil = examObj.optInt("daysUntil", 0),
                    countdownLabel = examObj.optString("countdownLabel", "")
                )
            } else {
                null
            }

            val tasksObj = root.optJSONObject("tasks")
            val taskItems = mutableListOf<TaskRowData>()
            if (tasksObj != null) {
                val arr = tasksObj.optJSONArray("items")
                if (arr != null) {
                    for (i in 0 until minOf(arr.length(), 8)) {
                        val item = arr.optJSONObject(i) ?: continue
                        taskItems.add(
                            TaskRowData(
                                id = item.optString("id", ""),
                                title = item.optString("title", "Aufgabe"),
                                type = item.optString("type", "Aufgabe"),
                                subjectName = item.optString("subjectName", ""),
                                subjectColor = item.optString("subjectColor", "#2D694C").ifBlank { "#2D694C" },
                                dueLabel = item.optString("dueLabel", ""),
                                dateFormatted = item.optString("dateFormatted", ""),
                                daysUntil = item.optInt("daysUntil", 0)
                            )
                        )
                    }
                }
            }
            val tasks = TasksWidgetData(
                openCount = tasksObj?.optInt("openCount", taskItems.size) ?: 0,
                items = taskItems
            )

            val pgObj = root.optJSONObject("pendingGrades")
            val pgItems = mutableListOf<PendingGradeRowData>()
            if (pgObj != null) {
                val arr = pgObj.optJSONArray("items")
                if (arr != null) {
                    for (i in 0 until minOf(arr.length(), 6)) {
                        val item = arr.optJSONObject(i) ?: continue
                        pgItems.add(
                            PendingGradeRowData(
                                key = item.optString("key", ""),
                                isFromPlanner = item.optBoolean("isFromPlanner", false),
                                taskId = item.optString("taskId", ""),
                                gradeId = item.optString("gradeId", ""),
                                subjectId = item.optString("subjectId", ""),
                                subjectName = item.optString("subjectName", ""),
                                subjectColor = item.optString("subjectColor", "#2D694C").ifBlank { "#2D694C" },
                                label = item.optString("label", "Offene Note"),
                                type = item.optString("type", "Klausur"),
                                date = item.optString("date", ""),
                                dateFormatted = item.optString("dateFormatted", "")
                            )
                        )
                    }
                }
            }
            val pendingGrades = PendingGradesWidgetData(
                openCount = pgObj?.optInt("openCount", pgItems.size) ?: 0,
                items = pgItems
            )

            val ttObj = root.optJSONObject("timetableToday")
            val lessons = mutableListOf<TimetableLessonData>()
            if (ttObj != null) {
                val arr = ttObj.optJSONArray("lessons")
                if (arr != null) {
                    for (i in 0 until minOf(arr.length(), 10)) {
                        val item = arr.optJSONObject(i) ?: continue
                        lessons.add(
                            TimetableLessonData(
                                id = item.optString("id", ""),
                                name = item.optString("name", "Fach"),
                                color = item.optString("color", "#2D694C").ifBlank { "#2D694C" },
                                isLK = item.optBoolean("isLK", false),
                                slot = item.optInt("slot", i + 1),
                                time = item.optString("time", "").trim(),
                                room = item.optString("room", "").trim(),
                                teacher = item.optString("teacher", "").trim()
                            )
                        )
                    }
                }
            }
            val timetableToday = if (ttObj != null) {
                TimetableTodayData(
                    weekdayKey = ttObj.optString("weekdayKey", ""),
                    weekdayLabel = ttObj.optString("weekdayLabel", "Heute").ifBlank { "Heute" },
                    weekdayShort = ttObj.optString("weekdayShort", "He").ifBlank { "He" },
                    activeWeek = ttObj.optString("activeWeek", "A").ifBlank { "A" },
                    abEnabled = ttObj.optBoolean("abEnabled", false),
                    lessons = lessons
                )
            } else {
                TimetableTodayData()
            }

            val remObj = root.optJSONObject("reminders")
            val reminders = if (remObj != null) {
                val fallbackDays = remObj.optInt("daysBefore", 1)
                val parsedList = parseDaysArray(remObj.optJSONArray("daysList"), listOf(fallbackDays))
                val rulesObj = remObj.optJSONObject("rules")
                val rulesMap = mutableMapOf<String, CategoryReminderRule>()

                val klausurRaw = rulesObj?.optJSONObject("Klausur")
                rulesMap["Klausur"] = CategoryReminderRule(
                    enabled = klausurRaw?.optBoolean("enabled", true) ?: true,
                    daysList = parseDaysArray(klausurRaw?.optJSONArray("daysList"), parsedList)
                )

                val testRaw = rulesObj?.optJSONObject("Test")
                rulesMap["Test"] = CategoryReminderRule(
                    enabled = testRaw?.optBoolean("enabled", true) ?: true,
                    daysList = parseDaysArray(testRaw?.optJSONArray("daysList"), parsedList)
                )

                val hwRaw = rulesObj?.optJSONObject("Hausaufgabe")
                rulesMap["Hausaufgabe"] = CategoryReminderRule(
                    enabled = hwRaw?.optBoolean("enabled", false) ?: false,
                    daysList = parseDaysArray(hwRaw?.optJSONArray("daysList"), listOf(1, 0))
                )

                ReminderSettingsData(
                    enabled = remObj.optBoolean("enabled", false),
                    daysBefore = fallbackDays,
                    daysList = parsedList,
                    time = remObj.optString("time", "18:00"),
                    rules = rulesMap
                )
            } else {
                ReminderSettingsData()
            }

            val apkObj = root.optJSONObject("apkUpdate")
            val apkUpdate = if (apkObj != null && !root.isNull("apkUpdate") && apkObj.optBoolean("active", false)) {
                val annId = apkObj.optString("announcementId", "").trim()
                val apkTitle = apkObj.optString("title", "").trim()
                val apkMsg = apkObj.optString("message", "").trim()
                if (annId.isNotEmpty() && apkTitle.isNotEmpty() && apkMsg.isNotEmpty()) {
                    ApkUpdateData(
                        active = true,
                        announcementId = annId,
                        title = apkTitle,
                        message = apkMsg,
                        versionLabel = apkObj.optString("versionLabel", "").trim(),
                        downloadUrl = apkObj.optString("downloadUrl", "").trim(),
                        targetAudience = apkObj.optString("targetAudience", "all").trim().ifBlank { "all" }
                    )
                } else {
                    null
                }
            } else {
                null
            }

            SchoolyWidgetSummary(
                isSignedIn = true,
                colorMode = resolvedColorMode,
                average = average,
                nextExam = nextExam,
                tasks = tasks,
                pendingGrades = pendingGrades,
                timetableToday = timetableToday,
                reminders = reminders,
                apkUpdate = apkUpdate,
                updatedHm = root.optString("updatedHm", "")
            )
        } catch (_: Exception) {
            SchoolyWidgetSummary(isSignedIn = signedIn, colorMode = storedColorMode)
        }
    }

    fun updateAllWidgets(context: Context) {
        val appContext = context.applicationContext
        val manager = AppWidgetManager.getInstance(appContext)

        val avgIds = manager.getAppWidgetIds(ComponentName(appContext, GradeAverageWidgetProvider::class.java))
        if (avgIds.isNotEmpty()) {
            GradeAverageWidgetProvider.updateWidgets(appContext, manager, avgIds)
        }

        val examIds = manager.getAppWidgetIds(ComponentName(appContext, ExamCountdownWidgetProvider::class.java))
        if (examIds.isNotEmpty()) {
            ExamCountdownWidgetProvider.updateWidgets(appContext, manager, examIds)
        }

        val taskIds = manager.getAppWidgetIds(ComponentName(appContext, TasksWidgetProvider::class.java))
        if (taskIds.isNotEmpty()) {
            TasksWidgetProvider.updateWidgets(appContext, manager, taskIds)
        }

        val timetableIds = manager.getAppWidgetIds(ComponentName(appContext, TodayTimetableWidgetProvider::class.java))
        if (timetableIds.isNotEmpty()) {
            TodayTimetableWidgetProvider.updateWidgets(appContext, manager, timetableIds)
        }

        val overviewIds = manager.getAppWidgetIds(ComponentName(appContext, DashboardOverviewWidgetProvider::class.java))
        if (overviewIds.isNotEmpty()) {
            DashboardOverviewWidgetProvider.updateWidgets(appContext, manager, overviewIds)
        }

        val pendingGradesIds = manager.getAppWidgetIds(ComponentName(appContext, PendingGradesWidgetProvider::class.java))
        if (pendingGradesIds.isNotEmpty()) {
            PendingGradesWidgetProvider.updateWidgets(appContext, manager, pendingGradesIds)
        }

        val quickActionsIds = manager.getAppWidgetIds(ComponentName(appContext, QuickActionsWidgetProvider::class.java))
        if (quickActionsIds.isNotEmpty()) {
            QuickActionsWidgetProvider.updateWidgets(appContext, manager, quickActionsIds)
        }
    }

    fun openTabPendingIntent(
        context: Context,
        tab: String,
        requestCode: Int,
        pendingGradeKey: String? = null
    ): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            putExtra(MainActivity.EXTRA_TARGET_TAB, tab)
            if (!pendingGradeKey.isNullOrBlank()) {
                putExtra(MainActivity.EXTRA_PENDING_GRADE_KEY, pendingGradeKey)
            }
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        return PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun refreshPendingIntent(context: Context, requestCode: Int): PendingIntent {
        val intent = Intent(context, WidgetRefreshReceiver::class.java).apply {
            action = WidgetRefreshReceiver.ACTION_REFRESH_WIDGETS
        }
        return PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
