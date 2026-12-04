package app.schooly.android

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Data
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import java.time.LocalDate
import java.time.LocalTime
import java.util.concurrent.TimeUnit

object NotificationHelper {
    const val CHANNEL_ID = "schooly_reminders"
    const val UPDATES_CHANNEL_ID = "schooly_updates"
    private const val PREFS_NAME = "schooly_notification_prefs"
    private const val KEY_SENT_REMINDERS = "sent_reminder_keys"
    private const val KEY_SENT_APK_IDS = "sent_apk_announcement_ids_json"
    private const val KEY_ASKED_NOTIF_PERM = "asked_post_notifications_once"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (nm.getNotificationChannel(CHANNEL_ID) == null) {
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Klausur- & Aufgaben-Erinnerungen",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Erinnerungen für anstehende Klausuren, Tests und Aufgaben"
                    enableVibration(true)
                    lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
                }
                nm.createNotificationChannel(ch)
            }
            if (nm.getNotificationChannel(UPDATES_CHANNEL_ID) == null) {
                val updatesCh = NotificationChannel(
                    UPDATES_CHANNEL_ID,
                    "App-Updates & Hinweise",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "Hinweise zu neuen Schooly-Android-Updates und wichtigen Mitteilungen"
                    enableVibration(true)
                    lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
                }
                nm.createNotificationChannel(updatesCh)
            }
        }
    }

    fun hasPermission(context: Context): Boolean {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) {
            return false
        }
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun wasPermissionAutoPrompted(context: Context): Boolean {
        return context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_ASKED_NOTIF_PERM, false)
    }

    fun markPermissionAutoPrompted(context: Context) {
        context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_ASKED_NOTIF_PERM, true)
            .apply()
    }

    fun showNotification(
        context: Context,
        title: String,
        body: String,
        targetTab: String = "planner",
        notifId: Int = (System.currentTimeMillis() % Int.MAX_VALUE).toInt(),
        channelId: String = CHANNEL_ID
    ): Boolean {
        if (!hasPermission(context)) return false
        ensureChannel(context)

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            putExtra(MainActivity.EXTRA_TARGET_TAB, targetTab)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            context,
            notifId and 0x7FFF,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_schooly_notif)
            .setColor(Color.parseColor("#2D694C"))
            .setContentTitle(title.ifBlank { "Schooly" })
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()

        return try {
            NotificationManagerCompat.from(context).notify(notifId, notification)
            true
        } catch (_: SecurityException) {
            false
        }
    }

    fun scheduleTestNotification(
        context: Context,
        title: String,
        body: String,
        delayMs: Long
    ): Boolean {
        if (!hasPermission(context)) return false
        ensureChannel(context)

        if (delayMs <= 250L) {
            return showNotification(context, title, body, "planner", 4040)
        }

        val input = Data.Builder()
            .putString(TestNotificationWorker.KEY_TITLE, title)
            .putString(TestNotificationWorker.KEY_BODY, body)
            .putString(TestNotificationWorker.KEY_TAB, "planner")
            .build()

        val req = OneTimeWorkRequestBuilder<TestNotificationWorker>()
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .setInputData(input)
            .build()

        WorkManager.getInstance(context.applicationContext).enqueue(req)
        return true
    }

    private fun normalizeTaskCategory(rawType: String): String? {
        return when (rawType.trim().lowercase()) {
            "klausur", "klausuren" -> "Klausur"
            "test", "tests" -> "Test"
            "hausaufgabe", "hausaufgaben", "hausaufg." -> "Hausaufgabe"
            else -> null
        }
    }

    fun maybeTriggerDueReminders(context: Context, summary: SchoolyWidgetSummary) {
        if (!summary.isSignedIn || !summary.reminders.enabled) return
        if (!hasPermission(context)) return

        val parts = summary.reminders.time.split(":")
        val rh = parts.getOrNull(0)?.toIntOrNull() ?: 18
        val rm = parts.getOrNull(1)?.toIntOrNull() ?: 0
        val nowTime = LocalTime.now()
        val reminderMoment = LocalTime.of(rh.coerceIn(0, 23), rm.coerceIn(0, 59))
        if (nowTime.isBefore(reminderMoment)) return

        val todayStr = LocalDate.now().toString()
        val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val sentSet = (prefs.getStringSet(KEY_SENT_REMINDERS, emptySet()) ?: emptySet())
            .filter { it.endsWith("_$todayStr") }
            .toMutableSet()

        var changed = false
        val candidates = mutableListOf<TaskRowData>()

        summary.nextExam?.let { exam ->
            candidates.add(
                TaskRowData(
                    id = exam.id,
                    title = exam.title,
                    type = exam.type,
                    subjectName = exam.subjectName,
                    subjectColor = exam.subjectColor,
                    dueLabel = exam.countdownLabel,
                    dateFormatted = exam.dateFormatted,
                    daysUntil = exam.daysUntil
                )
            )
        }
        for (row in summary.tasks.items) {
            if (candidates.none {
                    (it.id.isNotBlank() && it.id == row.id) ||
                    (it.title == row.title && it.daysUntil == row.daysUntil && it.type == row.type)
                }
            ) {
                candidates.add(row)
            }
        }

        for (task in candidates) {
            val category = normalizeTaskCategory(task.type) ?: continue
            val rule = summary.reminders.ruleFor(category)
            if (!rule.enabled) continue
            if (task.daysUntil < 0 || task.daysUntil !in rule.daysList) continue

            val dedupeKey = "${category}_${task.id.ifBlank { task.title }}_$todayStr"
            if (sentSet.contains(dedupeKey)) continue

            val dayLabel = when {
                task.daysUntil <= 0 -> "heute fällig"
                task.daysUntil == 1 -> "morgen fällig"
                task.daysUntil == 7 -> "in 1 Woche"
                else -> "in ${task.daysUntil} Tagen"
            }
            val subjPrefix = if (task.subjectName.isNotBlank()) "$category: ${task.subjectName}" else category
            val body = "${task.title} — $dayLabel"
            val notifId = ("rem_" + dedupeKey).hashCode()
            if (showNotification(context, subjPrefix, body, "planner", notifId)) {
                sentSet.add(dedupeKey)
                changed = true
            }
        }

        if (changed) {
            prefs.edit().putStringSet(KEY_SENT_REMINDERS, sentSet).apply()
        }
    }

    private fun readSentApkIds(context: Context): MutableList<String> {
        val raw = context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_SENT_APK_IDS, "[]") ?: "[]"
        val out = mutableListOf<String>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val id = arr.optString(i, "").trim()
                if (id.isNotEmpty() && !out.contains(id)) out.add(id)
            }
        } catch (_: Exception) {
        }
        return out
    }

    @Synchronized
    fun isApkAnnouncementNotified(context: Context, announcementId: String): Boolean {
        val cleanId = announcementId.trim()
        if (cleanId.isEmpty()) return false
        return readSentApkIds(context).contains(cleanId)
    }

    @Synchronized
    fun markApkAnnouncementNotified(context: Context, announcementId: String) {
        val cleanId = announcementId.trim()
        if (cleanId.isEmpty()) return
        val ids = readSentApkIds(context)
        ids.removeAll { it == cleanId }
        ids.add(cleanId)
        val trimmed = if (ids.size > 40) ids.takeLast(40) else ids
        val arr = JSONArray()
        for (id in trimmed) arr.put(id)
        context.applicationContext
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SENT_APK_IDS, arr.toString())
            .apply()
    }

    @Synchronized
    fun showApkUpdateNotification(
        context: Context,
        announcementId: String,
        title: String,
        body: String,
        versionLabel: String = ""
    ): Boolean {
        val cleanId = announcementId.trim()
        val cleanTitle = title.trim()
        val cleanBody = body.trim()
        val cleanVer = versionLabel.trim()
        if (cleanId.isEmpty() || cleanTitle.isEmpty() || cleanBody.isEmpty()) return false
        if (isApkAnnouncementNotified(context, cleanId)) return false
        if (!hasPermission(context)) return false

        val displayTitle = if (cleanVer.isNotEmpty() && !cleanTitle.contains(cleanVer, ignoreCase = true)) {
            "$cleanTitle ($cleanVer)"
        } else {
            cleanTitle
        }
        val notifId = ("apk_" + cleanId).hashCode()
        val shown = showNotification(context, displayTitle, cleanBody, "home", notifId, UPDATES_CHANNEL_ID)
        if (shown) {
            markApkAnnouncementNotified(context, cleanId)
        }
        return shown
    }

    fun maybeTriggerApkUpdateNotification(context: Context, summary: SchoolyWidgetSummary): Boolean {
        if (!summary.isSignedIn) return false
        val apk = summary.apkUpdate ?: return false
        if (!apk.active) return false
        return showApkUpdateNotification(
            context,
            apk.announcementId,
            apk.title,
            apk.message,
            apk.versionLabel
        )
    }
}

class TestNotificationWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : Worker(appContext, workerParams) {

    override fun doWork(): Result {
        val title = inputData.getString(KEY_TITLE) ?: "Schooly Test-Push"
        val body = inputData.getString(KEY_BODY) ?: "Benachrichtigungen auf diesem Gerät funktionieren!"
        val tab = inputData.getString(KEY_TAB) ?: "planner"
        NotificationHelper.showNotification(applicationContext, title, body, tab, 4041)
        return Result.success()
    }

    companion object {
        const val KEY_TITLE = "notif_title"
        const val KEY_BODY = "notif_body"
        const val KEY_TAB = "notif_tab"
    }
}
