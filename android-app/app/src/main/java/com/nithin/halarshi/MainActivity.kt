package com.nithin.halarshi

import android.annotation.SuppressLint
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.io.InputStream

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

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
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
            }
            addJavascriptInterface(AndroidShare(), "AndroidShare")
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClientCompat() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    val path = request.url.path ?: return null
                    if (path.startsWith("/assets/www/") &&
                        (path.endsWith(".mp4") || path.endsWith(".mp3"))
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
                        startActivity(Intent(Intent.ACTION_VIEW, request.url))
                        return true
                    }
                    return false
                }
            }
        }

        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    private fun serveRangeAsset(
        assetPath: String,
        request: WebResourceRequest
    ): WebResourceResponse? {
        return try {
            val mime = if (assetPath.endsWith(".mp4")) "video/mp4" else "audio/mpeg"
            val afd = assets.openFd(assetPath)
            val total = afd.declaredLength
            val rangeHeader = request.requestHeaders["Range"] ?: request.requestHeaders["range"]

            if (rangeHeader == null || !rangeHeader.startsWith("bytes=")) {
                val headers = mapOf(
                    "Accept-Ranges" to "bytes",
                    "Content-Length" to total.toString()
                )
                return WebResourceResponse(mime, null, 200, "OK", headers, afd.createInputStream())
            }

            val parts = rangeHeader.removePrefix("bytes=").split("-")
            val start = if (parts[0].isNotEmpty()) parts[0].toLong() else (total - parts[1].toLong()).coerceAtLeast(0)
            val end = if (parts.size > 1 && parts[1].isNotEmpty()) parts[1].toLong().coerceAtMost(total - 1) else total - 1
            val length = (end - start) + 1

            val stream = afd.createInputStream()
            var remaining = start
            while (remaining > 0) {
                val skipped = stream.skip(remaining)
                if (skipped <= 0) {
                    if (stream.read() == -1) break
                    remaining--
                } else {
                    remaining -= skipped
                }
            }

            val headers = mapOf(
                "Accept-Ranges" to "bytes",
                "Content-Range" to "bytes $start-$end/$total",
                "Content-Length" to length.toString()
            )
            WebResourceResponse(mime, null, 206, "Partial Content", headers, BoundedStream(stream, length))
        } catch (_: Exception) {
            null
        }
    }

    private class BoundedStream(private val wrapped: InputStream, private var left: Long) : InputStream() {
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
