package com.nithin.halarshi

import android.annotation.SuppressLint
import android.content.Intent
import android.content.res.AssetFileDescriptor
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.io.ByteArrayInputStream
import java.io.InputStream

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var fullscreenContainer: FrameLayout
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    inner class AndroidShare {
        @JavascriptInterface
        fun shareApp() {
            val apkUrl =
                "https://github.com/nithina200520-maker/HNB_spec/releases/latest/download/Halarshi.apk"
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, "Halarshi — A Little Surprise App")
                putExtra(
                    Intent.EXTRA_TEXT,
                    "Download & install the Halarshi Android app:\n$apkUrl"
                )
            }
            runOnUiThread {
                startActivity(Intent.createChooser(intent, "Share Halarshi App"))
            }
        }

        @JavascriptInterface
        fun getVersionCode(): Int {
            return try {
                val info = packageManager.getPackageInfo(packageName, 0)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    info.longVersionCode.toInt()
                } else {
                    @Suppress("DEPRECATION")
                    info.versionCode
                }
            } catch (_: Exception) {
                4
            }
        }

        @JavascriptInterface
        fun getVersionName(): String {
            return try {
                packageManager.getPackageInfo(packageName, 0).versionName ?: "1.3"
            } catch (_: Exception) {
                "1.3"
            }
        }

        @JavascriptInterface
        fun openUpdateUrl(url: String) {
            val target = url.ifBlank {
                "https://github.com/nithina200520-maker/HNB_spec/releases/latest/download/Halarshi.apk"
            }
            runOnUiThread {
                runCatching {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(target)))
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        fullscreenContainer = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            visibility = View.GONE
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0a0520"))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                useWideViewPort = true
                loadWithOverviewMode = true
                textZoom = 100
                mediaPlaybackRequiresUserGesture = false
            }
            addJavascriptInterface(AndroidShare(), "AndroidShare")
            webChromeClient = object : WebChromeClient() {
                override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                    if (view == null) return
                    if (customView != null) {
                        callback?.onCustomViewHidden()
                        return
                    }
                    customView = view
                    customViewCallback = callback
                    fullscreenContainer.removeAllViews()
                    fullscreenContainer.addView(
                        view,
                        FrameLayout.LayoutParams(
                            FrameLayout.LayoutParams.MATCH_PARENT,
                            FrameLayout.LayoutParams.MATCH_PARENT
                        )
                    )
                    fullscreenContainer.visibility = View.VISIBLE
                    webView.visibility = View.GONE
                }

                override fun onHideCustomView() = hideCustomView()
            }
            webViewClient = object : WebViewClientCompat() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    val path = request.url.path ?: return null
                    if (path.startsWith("/assets/www/") &&
                        (path.endsWith(".mp4", ignoreCase = true) ||
                            path.endsWith(".mp3", ignoreCase = true))
                    ) {
                        return serveRangeAsset(path.removePrefix("/assets/"), request)
                    }
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    if (request.url.host != "appassets.androidplatform.net") {
                        runCatching {
                            startActivity(Intent(Intent.ACTION_VIEW, request.url))
                        }
                        return true
                    }
                    return false
                }
            }
        }

        val container = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#0a0520"))
            addView(
                webView,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            )
            addView(
                fullscreenContainer,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            )
        }

        ViewCompat.setOnApplyWindowInsetsListener(container) { view, windowInsets ->
            val bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            view.updatePadding(
                left = bars.left,
                top = bars.top,
                right = bars.right,
                bottom = maxOf(bars.bottom, ime.bottom)
            )
            windowInsets
        }

        setContentView(container)
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    hideCustomView()
                    return
                }
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    private fun hideCustomView() {
        val activeView = customView ?: return
        fullscreenContainer.removeView(activeView)
        fullscreenContainer.visibility = View.GONE
        webView.visibility = View.VISIBLE
        customView = null
        customViewCallback?.onCustomViewHidden()
        customViewCallback = null
    }

    private fun rangeNotSatisfiable(mime: String, total: Long): WebResourceResponse {
        val headers = mapOf(
            "Accept-Ranges" to "bytes",
            "Content-Range" to "bytes */$total",
            "Content-Length" to "0",
            "Cache-Control" to "no-store"
        )
        return WebResourceResponse(
            mime,
            null,
            416,
            "Range Not Satisfiable",
            headers,
            ByteArrayInputStream(ByteArray(0))
        )
    }

    private fun skipFully(stream: InputStream, bytesToSkip: Long) {
        var remaining = bytesToSkip
        val scratch = ByteArray(16 * 1024)
        while (remaining > 0) {
            val skipped = stream.skip(remaining)
            if (skipped > 0) {
                remaining -= skipped
            } else {
                val read = stream.read(scratch, 0, minOf(scratch.size.toLong(), remaining).toInt())
                if (read == -1) break
                remaining -= read.toLong()
            }
        }
    }

    private fun serveRangeAsset(
        assetPath: String,
        request: WebResourceRequest
    ): WebResourceResponse? {
        var afd: AssetFileDescriptor? = null
        return try {
            val mime = if (assetPath.endsWith(".mp4", ignoreCase = true)) "video/mp4" else "audio/mpeg"
            afd = assets.openFd(assetPath)
            val total = afd.declaredLength
            if (total <= 0L) {
                afd.close()
                return null
            }

            val rangeHeader = request.requestHeaders.entries
                .firstOrNull { it.key.equals("range", ignoreCase = true) }
                ?.value
            if (rangeHeader == null || !rangeHeader.startsWith("bytes=")) {
                val stream = afd.createInputStream()
                val headers = mapOf(
                    "Accept-Ranges" to "bytes",
                    "Content-Length" to total.toString(),
                    "Cache-Control" to "no-store"
                )
                return WebResourceResponse(mime, null, 200, "OK", headers, BoundedStream(stream, total))
            }

            val spec = rangeHeader.removePrefix("bytes=").substringBefore(",").trim()
            val dashIdx = spec.indexOf('-')
            if (dashIdx < 0) {
                afd.close()
                return rangeNotSatisfiable(mime, total)
            }

            val startPart = spec.substring(0, dashIdx).trim()
            val endPart = spec.substring(dashIdx + 1).trim()

            val start: Long
            val end: Long
            if (startPart.isEmpty()) {
                val suffix = endPart.toLongOrNull() ?: run {
                    afd.close()
                    return rangeNotSatisfiable(mime, total)
                }
                if (suffix <= 0L) {
                    afd.close()
                    return rangeNotSatisfiable(mime, total)
                }
                start = (total - suffix).coerceAtLeast(0L)
                end = total - 1L
            } else {
                start = startPart.toLongOrNull() ?: run {
                    afd.close()
                    return rangeNotSatisfiable(mime, total)
                }
                end = if (endPart.isEmpty()) {
                    total - 1L
                } else {
                    (endPart.toLongOrNull() ?: run {
                        afd.close()
                        return rangeNotSatisfiable(mime, total)
                    }).coerceAtMost(total - 1L)
                }
            }

            if (start < 0L || start >= total || end < start) {
                afd.close()
                return rangeNotSatisfiable(mime, total)
            }

            val length = (end - start) + 1L
            val stream = afd.createInputStream()
            try {
                skipFully(stream, start)
            } catch (e: Exception) {
                runCatching { stream.close() }
                throw e
            }

            val headers = mapOf(
                "Accept-Ranges" to "bytes",
                "Content-Range" to "bytes $start-$end/$total",
                "Content-Length" to length.toString(),
                "Cache-Control" to "no-store"
            )
            WebResourceResponse(mime, null, 206, "Partial Content", headers, BoundedStream(stream, length))
        } catch (_: Exception) {
            runCatching { afd?.close() }
            null
        }
    }

    private class BoundedStream(private val wrapped: InputStream, private var left: Long) : InputStream() {
        override fun available(): Int = minOf(wrapped.available().toLong(), left).toInt().coerceAtLeast(0)

        override fun read(): Int {
            if (left <= 0) return -1
            val b = wrapped.read()
            if (b != -1) left--
            return b
        }

        override fun read(b: ByteArray, off: Int, len: Int): Int {
            if (left <= 0) return -1
            val r = wrapped.read(b, off, minOf(len.toLong(), left).toInt())
            if (r > 0) left -= r.toLong()
            return r
        }

        override fun skip(n: Long): Long {
            if (n <= 0 || left <= 0) return 0
            val s = wrapped.skip(minOf(n, left))
            if (s > 0) left -= s
            return s
        }

        override fun close() = wrapped.close()
    }

    override fun onPause() {
        super.onPause()
        webView.evaluateJavascript(
            "document.getElementById('bgm')?.pause();document.getElementById('film')?.pause();document.getElementById('film2')?.pause();",
            null
        )
        webView.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }
}
