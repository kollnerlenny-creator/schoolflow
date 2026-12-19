package app.schooly.android

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.animation.AccelerateDecelerateInterpolator
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ServiceWorkerController
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.File

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private var pendingLaunchIntent: Intent? = null
    private var splashOverlay: NativeSplashOverlayView? = null
    private var splashShownAtMs: Long = 0L
    private var splashDismissed: Boolean = false
    private var webAppReady: Boolean = false
    private var lastAttemptedUrl: String = BuildConfig.SCHOOLY_APP_URL
    private var triedOfflineCacheFallback: Boolean = false
    private var cutoutTopCssPx: Int = 0
    private var cutoutLeftCssPx: Int = 0
    private var cutoutRightCssPx: Int = 0
    private var pendingFilePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingCameraOutputUri: Uri? = null
    private var pendingCameraPhotoFile: File? = null
    private val baseHost: String by lazy {
        Uri.parse(BuildConfig.SCHOOLY_APP_URL).host.orEmpty()
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = pendingFilePathCallback
        pendingFilePathCallback = null
        val cameraFile = pendingCameraPhotoFile
        val cameraUri = pendingCameraOutputUri
        pendingCameraPhotoFile = null
        pendingCameraOutputUri = null

        if (callback == null) return@registerForActivityResult

        try {
            if (result.resultCode == Activity.RESULT_OK) {
                val data = result.data
                val clip = data?.clipData
                if (clip != null && clip.itemCount > 0) {
                    val uris = ArrayList<Uri>(clip.itemCount)
                    for (i in 0 until clip.itemCount) {
                        clip.getItemAt(i)?.uri?.let { uris.add(it) }
                    }
                    if (uris.isNotEmpty()) {
                        callback.onReceiveValue(uris.toTypedArray())
                        return@registerForActivityResult
                    }
                }
                val parsed = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
                if (parsed != null && parsed.isNotEmpty()) {
                    callback.onReceiveValue(parsed)
                    return@registerForActivityResult
                }
                if (cameraUri != null && cameraFile != null && cameraFile.exists() && cameraFile.length() > 0L) {
                    callback.onReceiveValue(arrayOf(cameraUri))
                    return@registerForActivityResult
                }
            }
        } catch (_: Exception) {
        }
        callback.onReceiveValue(null)
    }

    private val requestNotificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val effectiveGranted = granted && NotificationHelper.hasPermission(this)
        if (effectiveGranted) {
            NotificationHelper.maybeTriggerApkUpdateNotification(
                applicationContext,
                WidgetDataStore.loadSummary(applicationContext)
            )
        }
        dispatchNativeNotificationPermissionResult(effectiveGranted)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            splashScreen.setOnExitAnimationListener { splashScreenView ->
                splashScreenView.remove()
            }
        }
        super.onCreate(savedInstanceState)

        configureFullscreenWindow()
        NotificationHelper.ensureChannel(this)

        val initialTheme = WidgetTheme.forMode(this)
        window.setBackgroundDrawable(ColorDrawable(initialTheme.appBgColor))
        rootContainer = FrameLayout(this).apply {
            setBackgroundColor(initialTheme.appBgColor)
            clipToPadding = true
        }
        val splash = NativeSplashOverlayView(this, initialTheme)
        splashOverlay = splash
        rootContainer.addView(
            splash,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(rootContainer)
        applyFullscreenBars(initialTheme.isLightAppearance)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
            val cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val density = resources.displayMetrics.density.coerceAtLeast(1f)
            val topPx = if (cutout.top > 0) kotlin.math.ceil((cutout.top / density).toDouble()).toInt() else 0
            val leftPx = if (cutout.left > 0) kotlin.math.ceil((cutout.left / density).toDouble()).toInt() else 0
            val rightPx = if (cutout.right > 0) kotlin.math.ceil((cutout.right / density).toDouble()).toInt() else 0
            if (topPx != cutoutTopCssPx || leftPx != cutoutLeftCssPx || rightPx != cutoutRightCssPx) {
                cutoutTopCssPx = topPx
                cutoutLeftCssPx = leftPx
                cutoutRightCssPx = rightPx
                pushSafeInsetsToWebView()
            }
            val bottomPad = if (ime.bottom > 0) ime.bottom else 0
            v.setPadding(0, 0, 0, bottomPad)
            insets
        }
        ViewCompat.requestApplyInsets(rootContainer)

        pendingLaunchIntent = intent
        rootContainer.post {
            if (!isFinishing && !isDestroyed) {
                initializeWebViewAndStartSplash(initialTheme, pendingLaunchIntent)
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (!::webView.isInitialized) {
                    finish()
                    return
                }
                webView.evaluateJavascript(
                    "(function(){ try { return window.__schoolyHandleNativeBack ? String(window.__schoolyHandleNativeBack()) : 'no_bridge'; } catch(e) { return 'no_bridge'; } })()"
                ) { rawResult ->
                    val result = rawResult?.trim('"')
                    when (result) {
                        "handled" -> Unit
                        "exit" -> finish()
                        else -> {
                            if (webView.canGoBack()) {
                                webView.goBack()
                            } else {
                                finish()
                            }
                        }
                    }
                }
            }
        })
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun initializeWebViewAndStartSplash(initialTheme: WidgetTheme, launchIntent: Intent?) {
        if (::webView.isInitialized) return
        webView = WebView(this).apply {
            setBackgroundColor(initialTheme.appBgColor)
            overScrollMode = View.OVER_SCROLL_NEVER
            isHapticFeedbackEnabled = true
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
        }
        rootContainer.addView(
            webView,
            0,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            setSupportMultipleWindows(false)
        }
        syncWebViewCacheMode()

        webView.addJavascriptInterface(SchoolyWidgetBridge(), "SchoolyAndroidWidget")
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                if (filePathCallback == null) return false
                pendingFilePathCallback?.onReceiveValue(null)
                pendingFilePathCallback = filePathCallback
                pendingCameraPhotoFile = null
                pendingCameraOutputUri = null

                val rawAcceptTypes = fileChooserParams?.acceptTypes
                    ?.map { it.trim().lowercase() }
                    ?.filter { it.isNotEmpty() }
                    .orEmpty()
                val wantsPdf = rawAcceptTypes.any { it.contains("pdf") }
                val wantsImage = rawAcceptTypes.any { it.startsWith("image/") } || fileChooserParams?.isCaptureEnabled == true

                val captureIntent = if (wantsImage && !wantsPdf) createCameraCaptureIntent() else null

                val contentIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = when {
                        wantsPdf && !wantsImage -> "application/pdf"
                        wantsImage && !wantsPdf -> "image/*"
                        else -> "*/*"
                    }
                    if (wantsPdf && wantsImage) {
                        putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/pdf", "image/*"))
                    }
                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                }

                val launchIntent = when {
                    fileChooserParams?.isCaptureEnabled == true && captureIntent != null -> captureIntent
                    captureIntent != null -> Intent.createChooser(contentIntent, "Arbeitsblatt aufnehmen oder wählen").apply {
                        putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(captureIntent))
                    }
                    else -> Intent.createChooser(contentIntent, "Datei auswählen")
                }

                return try {
                    fileChooserLauncher.launch(launchIntent)
                    true
                } catch (_: Exception) {
                    pendingFilePathCallback?.onReceiveValue(null)
                    pendingFilePathCallback = null
                    pendingCameraPhotoFile = null
                    pendingCameraOutputUri = null
                    false
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url ?: return false
                val scheme = url.scheme?.lowercase().orEmpty()
                if (scheme != "http" && scheme != "https") {
                    openExternal(url)
                    return true
                }
                val host = url.host?.lowercase().orEmpty()
                val allowed = host == baseHost.lowercase() ||
                    host.endsWith(".firebaseapp.com") ||
                    host == "accounts.google.com" ||
                    host == "apis.google.com"
                if (!allowed) {
                    openExternal(url)
                    return true
                }
                return false
            }

            override fun onPageCommitVisible(view: WebView?, url: String?) {
                super.onPageCommitVisible(view, url)
                if (url != null && url.startsWith("http", ignoreCase = true) && !url.startsWith("data:", ignoreCase = true)) {
                    view?.postDelayed({
                        if (!splashDismissed && !webAppReady) {
                            webAppReady = true
                            scheduleSplashDismissIfReady()
                        }
                    }, 120L)
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pushSafeInsetsToWebView()
                if (splashDismissed && view != null) {
                    view.evaluateJavascript(
                        "try{window.__nativeSplashDismissed=true;document.documentElement.classList.remove('native-splash-active');if(window.__onNativeSplashDismissStart)window.__onNativeSplashDismissStart();}catch(_){}",
                        null
                    )
                }
                if (url != null && url.startsWith("http", ignoreCase = true) && !url.startsWith("data:", ignoreCase = true)) {
                    triedOfflineCacheFallback = false
                    view?.postDelayed({
                        if (!splashDismissed && !webAppReady) {
                            webAppReady = true
                            scheduleSplashDismissIfReady()
                        }
                    }, 100L)
                } else {
                    webAppReady = true
                    scheduleSplashDismissIfReady()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    if (!triedOfflineCacheFallback) {
                        triedOfflineCacheFallback = true
                        val fallbackUrl = request.url?.toString() ?: lastAttemptedUrl
                        view?.post {
                            syncWebViewCacheMode(forceOfflineCache = true)
                            view.loadUrl(fallbackUrl)
                        }
                        return
                    }
                    showOfflineFallback(view)
                }
            }
        }

        loadTargetUrl(launchIntent)
        splashShownAtMs = SystemClock.elapsedRealtime()
        splashOverlay?.startAnimation()
        rootContainer.postDelayed({
            if (!splashDismissed) {
                webAppReady = true
                scheduleSplashDismissIfReady()
            }
        }, MAX_SPLASH_HOLD_MS)
        webView.postDelayed({
            WidgetSyncWorker.schedulePeriodic(applicationContext)
        }, 2500L)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus && ::webView.isInitialized) {
            val theme = WidgetTheme.forMode(this)
            applyFullscreenBars(theme.isLightAppearance)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        pendingLaunchIntent = intent
        if (::webView.isInitialized) {
            loadTargetUrl(intent)
        }
    }

    override fun onResume() {
        super.onResume()
        CookieManager.getInstance().flush()
        if (::webView.isInitialized) {
            syncWebViewCacheMode()
            val theme = WidgetTheme.forMode(this)
            applyFullscreenBars(theme.isLightAppearance)
            webView.postDelayed({
                WidgetSyncWorker.triggerImmediate(this)
            }, 1500L)
        } else {
            WidgetSyncWorker.triggerImmediate(this)
        }
    }

    override fun onDestroy() {
        pendingFilePathCallback?.onReceiveValue(null)
        pendingFilePathCallback = null
        super.onDestroy()
    }

    private fun createCameraCaptureIntent(): Intent? {
        return try {
            val captureDir = File(cacheDir, "camera_captures").apply { mkdirs() }
            val photoFile = File(captureDir, "scan_${System.currentTimeMillis()}.jpg")
            val photoUri = FileProvider.getUriForFile(this, "$packageName.fileprovider", photoFile)
            pendingCameraPhotoFile = photoFile
            pendingCameraOutputUri = photoUri
            Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        } catch (_: Exception) {
            pendingCameraPhotoFile = null
            pendingCameraOutputUri = null
            null
        }
    }

    private fun saveAndShareExportedFile(fileName: String, mimeType: String, bytes: ByteArray): Boolean {
        val safeName = fileName.replace(Regex("[\\\\/:*?\"<>|]+"), "_").trim().ifEmpty { "Schooly-Blatt.pdf" }
        val cleanMime = mimeType.ifBlank { "application/pdf" }

        // 1. Auf Android 10+ direkt in Downloads/Schooly ablegen (ohne Speicherberechtigung)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, cleanMime)
                    put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Schooly")
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                if (uri != null) {
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    contentResolver.update(uri, values, null, null)
                }
            } catch (_: Exception) {
            }
        }

        // 2. Zusätzlich Share-/Öffnen-Sheet über FileProvider starten
        return try {
            val exportDir = File(cacheDir, "exports").apply { mkdirs() }
            val outFile = File(exportDir, safeName)
            outFile.writeBytes(bytes)
            val fileUri = FileProvider.getUriForFile(this, "$packageName.fileprovider", outFile)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = cleanMime
                putExtra(Intent.EXTRA_STREAM, fileUri)
                putExtra(Intent.EXTRA_SUBJECT, safeName)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            runOnUiThread {
                try {
                    startActivity(Intent.createChooser(shareIntent, "$safeName teilen oder speichern"))
                } catch (_: Exception) {
                }
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun isDeviceOnline(): Boolean {
        val cm = getSystemService(ConnectivityManager::class.java) ?: return true
        val activeNetwork = cm.activeNetwork ?: return false
        val capabilities = cm.getNetworkCapabilities(activeNetwork) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun syncWebViewCacheMode(forceOfflineCache: Boolean = false) {
        val targetCacheMode = if (forceOfflineCache || !isDeviceOnline()) {
            WebSettings.LOAD_CACHE_ELSE_NETWORK
        } else {
            WebSettings.LOAD_DEFAULT
        }
        if (::webView.isInitialized) {
            webView.settings.cacheMode = targetCacheMode
        }
        try {
            ServiceWorkerController.getInstance().serviceWorkerWebSettings.apply {
                allowContentAccess = true
                allowFileAccess = false
                cacheMode = targetCacheMode
            }
        } catch (_: Exception) {
        }
    }

    private fun configureFullscreenWindow() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isNavigationBarContrastEnforced = false
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
    }

    private fun applyFullscreenBars(isLightAppearance: Boolean) {
        val anchorView: View = if (::rootContainer.isInitialized) rootContainer else window.decorView
        val controller = WindowCompat.getInsetsController(window, anchorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.isAppearanceLightStatusBars = isLightAppearance
        controller.isAppearanceLightNavigationBars = isLightAppearance
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    private fun pushSafeInsetsToWebView() {
        if (!::webView.isInitialized) return
        val js = "try{var r=document.documentElement.style;r.setProperty('--schooly-safe-top','${cutoutTopCssPx}px');r.setProperty('--schooly-safe-left','${cutoutLeftCssPx}px');r.setProperty('--schooly-safe-right','${cutoutRightCssPx}px');}catch(_){}"
        webView.post {
            if (::webView.isInitialized) {
                webView.evaluateJavascript(js, null)
            }
        }
    }

    private fun applyAppThemeUi(mode: String?) {
        val theme = WidgetTheme.forMode(this, mode)
        window.setBackgroundDrawable(ColorDrawable(theme.appBgColor))
        if (::rootContainer.isInitialized) {
            rootContainer.setBackgroundColor(theme.appBgColor)
        }
        if (::webView.isInitialized) {
            webView.setBackgroundColor(theme.appBgColor)
        }
        applyFullscreenBars(theme.isLightAppearance)
    }

    private fun scheduleSplashDismissIfReady() {
        if (splashDismissed || !webAppReady) return
        val overlay = splashOverlay ?: run {
            splashDismissed = true
            return
        }
        val elapsed = SystemClock.elapsedRealtime() - splashShownAtMs
        val remaining = (MIN_SPLASH_DURATION_MS - elapsed).coerceAtLeast(0L)
        overlay.postDelayed({
            dismissSplashOverlay()
        }, remaining)
    }

    private fun dismissSplashOverlay() {
        if (splashDismissed) return
        splashDismissed = true
        val overlay = splashOverlay ?: return
        val revealJs = "try{window.__nativeSplashDismissed=true;if(window.__onNativeSplashDismissStart){window.__onNativeSplashDismissStart();}else{document.documentElement.classList.remove('native-splash-active');}}catch(_){}"
        overlay.post {
            if (::webView.isInitialized && !isFinishing && !isDestroyed) {
                webView.evaluateJavascript(revealJs, null)
            }
        }
        overlay.animate()
            .alpha(0f)
            .scaleX(1.035f)
            .scaleY(1.035f)
            .setDuration(240L)
            .setInterpolator(AccelerateDecelerateInterpolator())
            .withEndAction {
                if (::webView.isInitialized && !isFinishing && !isDestroyed) {
                    webView.evaluateJavascript(revealJs, null)
                }
                overlay.stopAnimation()
                (overlay.parent as? ViewGroup)?.removeView(overlay)
                if (splashOverlay === overlay) {
                    splashOverlay = null
                }
            }
            .start()
    }

    private fun dispatchNativeNotificationPermissionResult(granted: Boolean) {
        runOnUiThread {
            if (::webView.isInitialized) {
                webView.evaluateJavascript(
                    "window.__onNativeNotificationPermissionResult && window.__onNativeNotificationPermissionResult(${if (granted) "true" else "false"});",
                    null
                )
            }
        }
    }

    private fun loadTargetUrl(intent: Intent?) {
        val tab = intent?.getStringExtra(EXTRA_TARGET_TAB)?.trim().orEmpty()
        val gradeKey = intent?.getStringExtra(EXTRA_PENDING_GRADE_KEY)?.trim().orEmpty()
        val url = if (tab.isNotEmpty() && tab.matches(Regex("^[a-z-]+$"))) {
            if (gradeKey.isNotEmpty() && gradeKey.matches(Regex("^[A-Za-z0-9._:-]{1,120}$"))) {
                "${BuildConfig.SCHOOLY_APP_URL}/?tab=$tab&gradeKey=${Uri.encode(gradeKey)}"
            } else {
                "${BuildConfig.SCHOOLY_APP_URL}/?tab=$tab"
            }
        } else {
            BuildConfig.SCHOOLY_APP_URL
        }
        lastAttemptedUrl = url
        triedOfflineCacheFallback = false
        syncWebViewCacheMode()
        webView.loadUrl(url)
    }

    private fun showOfflineFallback(view: WebView?) {
        val targetView = view ?: return
        val theme = WidgetTheme.forMode(this)
        val isDark = !theme.isLightAppearance
        val bgHex = if (isDark) "#111412" else "#F2ECE1"
        val cardHex = if (isDark) "#1B211E" else "#FFFDF9"
        val borderHex = if (isDark) "#2F3A34" else "#DDD4C3"
        val textHex = if (isDark) "#F5F0E6" else "#26231E"
        val mutedHex = if (isDark) "#ABA396" else "#5B554B"

        val html = """
            <!DOCTYPE html>
            <html lang="de">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <style>
                body {
                  margin: 0;
                  min-height: 100vh;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  background: $bgHex;
                  color: $textHex;
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                  padding: 24px;
                  box-sizing: border-box;
                }
                .card {
                  max-width: 360px;
                  width: 100%;
                  background: $cardHex;
                  border: 1px solid $borderHex;
                  border-radius: 26px;
                  padding: 28px 24px;
                  text-align: center;
                  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
                }
                h1 { margin: 0 0 8px; font-size: 20px; font-weight: 800; }
                p { margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: $mutedHex; }
                button {
                  width: 100%;
                  border: 0;
                  border-radius: 999px;
                  background: #2d694c;
                  color: #ffffff;
                  font-size: 15px;
                  font-weight: 700;
                  padding: 14px 20px;
                }
              </style>
            </head>
            <body>
              <div class="card">
                <h1>Keine Verbindung zu Schooly</h1>
                <p>Bitte prüfe deine Internetverbindung und versuche es direkt noch einmal.</p>
                <button onclick="window.SchoolyAndroidWidget && window.SchoolyAndroidWidget.retryConnection()">Erneut laden</button>
              </div>
            </body>
            </html>
        """.trimIndent()
        targetView.loadDataWithBaseURL(BuildConfig.SCHOOLY_APP_URL, html, "text/html", "UTF-8", null)
    }

    private fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
        }
    }

    inner class SchoolyWidgetBridge {
        @JavascriptInterface
        fun isNativeAndroid(): Boolean = true

        @JavascriptInterface
        fun isNativeSplashPending(): Boolean = !splashDismissed

        @JavascriptInterface
        fun onWebAppReady() {
            runOnUiThread {
                webAppReady = true
                scheduleSplashDismissIfReady()
            }
        }

        @JavascriptInterface
        fun getSafeTopInsetPx(): Int = cutoutTopCssPx

        @JavascriptInterface
        fun getAppVersionCode(): Int = BuildConfig.VERSION_CODE

        @JavascriptInterface
        fun getAppVersionName(): String = BuildConfig.VERSION_NAME

        @JavascriptInterface
        fun triggerHaptic(kind: String?) {
            runOnUiThread {
                if (!::webView.isInitialized) return@runOnUiThread
                val feedbackConstant = when (kind?.lowercase()) {
                    "confirm" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        HapticFeedbackConstants.CONFIRM
                    } else {
                        HapticFeedbackConstants.KEYBOARD_TAP
                    }
                    "long_press" -> HapticFeedbackConstants.LONG_PRESS
                    else -> HapticFeedbackConstants.CLOCK_TICK
                }
                webView.performHapticFeedback(feedbackConstant)
            }
        }

        @JavascriptInterface
        fun retryConnection() {
            runOnUiThread {
                triedOfflineCacheFallback = false
                syncWebViewCacheMode()
                webView.loadUrl(lastAttemptedUrl)
            }
        }

        @JavascriptInterface
        fun setAppColorMode(mode: String) {
            WidgetDataStore.saveColorMode(applicationContext, mode, refreshWidgets = true)
            runOnUiThread {
                applyAppThemeUi(mode)
            }
        }

        @JavascriptInterface
        fun setWidgetColorMode(mode: String) {
            WidgetDataStore.saveColorMode(applicationContext, mode, refreshWidgets = true)
        }

        @JavascriptInterface
        fun getWidgetColorMode(): String =
            WidgetDataStore.getColorMode(applicationContext) ?: ""

        @JavascriptInterface
        fun hasNativeNotifications(): Boolean = true

        @JavascriptInterface
        fun areNativeNotificationsEnabled(): Boolean =
            NotificationHelper.hasPermission(applicationContext)

        @JavascriptInterface
        fun requestNativeNotificationPermission() {
            runOnUiThread {
                if (NotificationHelper.hasPermission(this@MainActivity)) {
                    dispatchNativeNotificationPermissionResult(true)
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    dispatchNativeNotificationPermissionResult(false)
                }
            }
        }

        @JavascriptInterface
        fun requestNotificationPermissionIfFirstTime(): Boolean {
            if (NotificationHelper.hasPermission(applicationContext)) return true
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return false
            if (NotificationHelper.wasPermissionAutoPrompted(applicationContext)) return false
            NotificationHelper.markPermissionAutoPrompted(applicationContext)
            runOnUiThread {
                try {
                    requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } catch (_: Exception) {
                }
            }
            return true
        }

        @JavascriptInterface
        fun showNativeNotification(title: String, body: String, tab: String): Boolean {
            return NotificationHelper.showNotification(
                applicationContext,
                title,
                body,
                tab.ifBlank { "planner" }
            )
        }

        @JavascriptInterface
        fun showApkUpdateNotification(
            announcementId: String,
            title: String,
            body: String,
            versionLabel: String
        ): Boolean {
            return NotificationHelper.showApkUpdateNotification(
                applicationContext,
                announcementId,
                title,
                body,
                versionLabel
            )
        }

        @JavascriptInterface
        fun markApkAnnouncementNotified(announcementId: String) {
            NotificationHelper.markApkAnnouncementNotified(applicationContext, announcementId)
        }

        @JavascriptInterface
        fun scheduleNativeTestNotification(title: String, body: String, delayMs: Long): Boolean {
            return NotificationHelper.scheduleTestNotification(
                applicationContext,
                title,
                body,
                delayMs.coerceAtLeast(0L)
            )
        }

        @JavascriptInterface
        fun syncWidgetData(payloadJson: String) {
            WidgetDataStore.saveFullBridgePayload(applicationContext, payloadJson)
            NotificationHelper.maybeTriggerApkUpdateNotification(
                applicationContext,
                WidgetDataStore.loadSummary(applicationContext)
            )
            WidgetSyncWorker.schedulePeriodic(applicationContext)
        }

        @JavascriptInterface
        fun updateSummary(summaryJson: String) {
            WidgetDataStore.saveSummaryOnly(applicationContext, summaryJson)
            NotificationHelper.maybeTriggerApkUpdateNotification(
                applicationContext,
                WidgetDataStore.loadSummary(applicationContext)
            )
        }

        @JavascriptInterface
        fun requestImmediateWidgetSync() {
            WidgetSyncWorker.triggerImmediate(applicationContext)
        }

        @JavascriptInterface
        fun clearWidgetData() {
            WidgetDataStore.clearAll(applicationContext)
        }

        @JavascriptInterface
        fun exportBase64File(fileName: String, mimeType: String, base64Data: String): Boolean {
            return try {
                val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                if (bytes.isEmpty()) false
                else saveAndShareExportedFile(fileName, mimeType, bytes)
            } catch (_: Exception) {
                false
            }
        }
    }

    companion object {
        const val EXTRA_TARGET_TAB = "schooly_target_tab"
        const val EXTRA_PENDING_GRADE_KEY = "schooly_pending_grade_key"
        private const val MIN_SPLASH_DURATION_MS = 1750L
        private const val MAX_SPLASH_HOLD_MS = 2000L
    }
}
