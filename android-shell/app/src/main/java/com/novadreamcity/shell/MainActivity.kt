package com.novadreamcity.shell

import android.annotation.SuppressLint
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.ComponentActivity
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var recovery: LinearLayout
    private lateinit var recoveryMessage: TextView
    private lateinit var connectivityManager: ConnectivityManager
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    private val localHost = "appassets.androidplatform.net"
    private val localGameUrl = "https://$localHost/assets/game/index.html"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.decorView.systemUiVisibility =
            (View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY)

        val root = FrameLayout(this)
        webView = WebView(this)
        recovery = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            visibility = View.GONE
            setPadding(32, 32, 32, 32)
        }
        recoveryMessage = TextView(this).apply { text = "بازی بارگذاری نشد." }
        val retry = Button(this).apply {
            text = "تلاش دوباره"
            setOnClickListener { recovery.visibility = View.GONE; webView.reload() }
        }
        recovery.addView(recoveryMessage)
        recovery.addView(retry)
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        root.addView(recovery, FrameLayout.LayoutParams(-1, -1))
        setContentView(root)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        ServiceWorkerController.getInstance().setServiceWorkerClient(object : ServiceWorkerClient() {
            override fun shouldInterceptRequest(request: WebResourceRequest) =
                assetLoader.shouldInterceptRequest(request.url)
        })
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
            blockNetworkLoads = true
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = false
        }
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            showRecovery("برای پل امن، Android System WebView جدیدتری لازم است.")
            return
        }
        WebViewCompat.addWebMessageListener(
            webView,
            "NovaAndroidBridge",
            setOf("https://$localHost")
        ) { _, message, sourceOrigin, isMainFrame, _ ->
            if (isMainFrame && sourceOrigin.host == localHost) {
                when (message.data) {
                    "ready" -> runOnUiThread { recovery.visibility = View.GONE }
                    "saved", "save-error" -> Unit
                }
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(message: android.webkit.ConsoleMessage): Boolean = true
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                assetLoader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.scheme == "https" && request.url.host == localHost) return false
                showRecovery("پیوند خارج از بازی مسدود شد.")
                return true
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) showRecovery("محتوای بازی بارگذاری نشد. دوباره تلاش کنید.")
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (isTrustedLocalUrl(url)) recovery.visibility = View.GONE
            }
        }

        connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        installBackHandler()
        watchNetwork()
        if (savedInstanceState == null) webView.loadUrl(localGameUrl) else webView.restoreState(savedInstanceState)
    }

    private fun isTrustedLocalUrl(url: String): Boolean =
        url.startsWith("https://$localHost/assets/")

    private fun showRecovery(message: String) {
        runOnUiThread {
            recoveryMessage.text = message
            recovery.visibility = View.VISIBLE
        }
    }

    private fun installBackHandler() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "window.NovaGame?.handleNativeBack?.() === true"
                ) { result ->
                    if (result != "true") {
                        if (webView.canGoBack()) webView.goBack() else finish()
                    }
                }
            }
        })
    }

    private fun watchNetwork() {
        val request = NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build()
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = notifyWebNetwork(
                connectivityManager.getNetworkCapabilities(network)
                    ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
            )
            override fun onLost(network: Network) = notifyWebNetwork(hasInternet())
        }
        networkCallback = callback
        connectivityManager.registerNetworkCallback(request, callback)
        notifyWebNetwork(hasInternet())
    }

    private fun hasInternet(): Boolean {
        val network = connectivityManager.activeNetwork ?: return false
        return connectivityManager.getNetworkCapabilities(network)
            ?.let { it.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                it.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) } == true
    }

    private fun notifyWebNetwork(online: Boolean) {
        runOnUiThread {
            if (::webView.isInitialized) {
                webView.evaluateJavascript("window.NovaGame?.onNativeNetworkChanged?.($online)", null)
            }
        }
    }

    override fun onPause() {
        webView.evaluateJavascript("window.NovaGame?.onNativePause?.()", null)
        webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        webView.evaluateJavascript("window.NovaGame?.onNativeResume?.()", null)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.evaluateJavascript("window.NovaGame?.onNativeSave?.()", null)
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onDestroy() {
        networkCallback?.let { connectivityManager.unregisterNetworkCallback(it) }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.removeWebMessageListener(webView, "NovaAndroidBridge")
        }
        webView.stopLoading()
        webView.destroy()
        super.onDestroy()
    }

}
