package com.sunforge.bastion;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.content.res.AssetManager;
import android.graphics.Rect;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.RoundedCorner;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Full-screen, fully offline shell around the game in assets/www. */
public class MainActivity extends Activity {
    private static final String APP_HOST = "game.sunforgebastion.local";
    private static final int GAME_COLOR = 0xFF101824;
    private static final int MAX_PAGE_RESTARTS = 3;

    private static int pageRestarts = 0;
    private WebView webView;
    private volatile String insetsCsv = "0,0,0,0,0";
    private volatile float refreshLimit = 120f;

    /** Called by the game on a WebView thread; anything that touches views hops to the UI thread. */
    public class AndroidBridge {
        @JavascriptInterface
        public boolean isAndroidApp() { return true; }

        /** Punch-hole insets top, right, bottom, left and the largest screen corner radius, in CSS pixels. */
        @JavascriptInterface
        public String insets() { return insetsCsv; }

        @JavascriptInterface
        public void vibrate(int ms) {
            vibratePattern("0," + Math.max(8, Math.min(120, ms)), "");
        }

        /** timings alternate wait and buzz in ms; strengths hold 0-255 for each entry. */
        @JavascriptInterface
        public void vibratePattern(String timingsCsv, String strengthsCsv) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                String[] parts = timingsCsv.split(",");
                long[] timings = new long[parts.length];
                for (int i = 0; i < parts.length; i++) timings[i] = Math.max(0, Math.min(600, Long.parseLong(parts[i].trim())));
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) { v.vibrate(timings, -1); return; }

                String[] levels = strengthsCsv == null ? new String[0] : strengthsCsv.split(",");
                VibrationEffect effect;
                if (v.hasAmplitudeControl() && levels.length == timings.length) {
                    int[] strengths = new int[levels.length];
                    for (int i = 0; i < levels.length; i++) strengths[i] = Math.max(0, Math.min(255, Integer.parseInt(levels[i].trim())));
                    effect = VibrationEffect.createWaveform(timings, strengths, -1);
                } else {
                    effect = VibrationEffect.createWaveform(timings, -1);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
                } else {
                    v.vibrate(effect, new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                }
            } catch (Throwable ignored) {}
        }

        /**
         * "left,top,right,bottom;..." in CSS pixels: areas where a swipe from the screen edge belongs to the game
         * (dragging a tower out of the shop). All other edges keep the system's Back gesture.
         */
        @JavascriptInterface
        public void guardEdges(String rects) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return;
            final float k = getResources().getDisplayMetrics().density;
            final List<Rect> list = new ArrayList<>();
            try {
                for (String one : (rects == null ? "" : rects).split(";")) {
                    if (one.trim().isEmpty()) continue;
                    String[] p = one.split(",");
                    list.add(new Rect(Math.round(Float.parseFloat(p[0]) * k), Math.round(Float.parseFloat(p[1]) * k),
                        Math.round(Float.parseFloat(p[2]) * k), Math.round(Float.parseFloat(p[3]) * k)));
                }
            } catch (Throwable ignored) { return; }
            runOnUiThread(() -> { if (webView != null) webView.setSystemGestureExclusionRects(list); });
        }

        /** Highest screen refresh rate the game may ask for: 60 saves battery, 120 is smoothest. */
        @JavascriptInterface
        public void setRefreshLimit(int hz) {
            refreshLimit = Math.max(60, Math.min(120, hz));
            runOnUiThread(MainActivity.this::applyRefreshRate);
        }

        /** auto follows the phone's rotation lock; landscape and portrait hold that side, either way up. */
        @JavascriptInterface
        public void setOrientation(String mode) {
            final int want = "landscape".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : "portrait".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
            runOnUiThread(() -> { if (getRequestedOrientation() != want) setRequestedOrientation(want); });
        }
    }

    private static String guessMime(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    private void run(String js) {
        if (webView != null) webView.evaluateJavascript(js, null);
    }

    private void enableImmersive() {
        try {
            View decor = getWindow().getDecorView();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController c = decor.getWindowInsetsController();
                if (c != null) {
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    c.hide(WindowInsets.Type.systemBars());
                }
            } else {
                decor.setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                );
            }
        } catch (Throwable ignored) {}
    }

    /** Draws right up to the punch-hole; the game keeps its own controls clear of it. */
    private void useWholeScreen() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return;
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(lp);
    }

    private void readInsets(WindowInsets in) {
        float t = 0, r = 0, b = 0, l = 0, corner = 0;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                DisplayCutout cut = in.getDisplayCutout();
                if (cut != null) {
                    t = cut.getSafeInsetTop(); r = cut.getSafeInsetRight();
                    b = cut.getSafeInsetBottom(); l = cut.getSafeInsetLeft();
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                for (int p = RoundedCorner.POSITION_TOP_LEFT; p <= RoundedCorner.POSITION_BOTTOM_LEFT; p++) {
                    RoundedCorner rc = in.getRoundedCorner(p);
                    if (rc != null) corner = Math.max(corner, rc.getRadius());
                }
            }
        } catch (Throwable ignored) {}
        float d = getResources().getDisplayMetrics().density;
        String next = String.format(Locale.US, "%.1f,%.1f,%.1f,%.1f,%.1f", t / d, r / d, b / d, l / d, corner / d);
        if (next.equals(insetsCsv)) return;
        insetsCsv = next;
        run("window.__onAndroidInsets&&window.__onAndroidInsets()");
    }

    /** Apps get 60 Hz unless they ask: picks the smoothest mode at the current resolution within the limit. */
    private void applyRefreshRate() {
        try {
            Display display = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
            if (display == null) return;
            Display.Mode now = display.getMode(), best = null;
            for (Display.Mode m : display.getSupportedModes()) {
                if (m.getPhysicalWidth() != now.getPhysicalWidth() || m.getPhysicalHeight() != now.getPhysicalHeight()) continue;
                if (m.getRefreshRate() > refreshLimit + 1f) continue;
                if (best == null || m.getRefreshRate() > best.getRefreshRate()) best = m;
            }
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            int want = best == null ? 0 : best.getModeId();
            if (lp.preferredDisplayModeId != want) {
                lp.preferredDisplayModeId = want;
                getWindow().setAttributes(lp);
            }
            if (Build.VERSION.SDK_INT >= 35 && webView != null) webView.setRequestedFrameRate(refreshLimit);
        } catch (Throwable ignored) {}
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createGameView() {
        WebView view = new WebView(this);
        view.setBackgroundColor(GAME_COLOR);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        view.setVerticalScrollBarEnabled(false);
        view.setHorizontalScrollBarEnabled(false);
        // Holding a finger down is a drag here, never text selection
        view.setLongClickable(false);
        view.setOnLongClickListener(v -> true);
        view.setHapticFeedbackEnabled(false);

        WebSettings s = view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100); // a large system font would push buttons out of a full-screen game layout
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        view.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        final AssetManager assets = getAssets();
        view.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && APP_HOST.equalsIgnoreCase(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                    String assetPath = "www" + path;
                    try {
                        InputStream is = assets.open(assetPath);
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Cache-Control", "no-cache");
                        return new WebResourceResponse(guessMime(assetPath), "utf-8", 200, "OK", headers, is);
                    } catch (IOException e) {
                        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
                    }
                }
                return super.shouldInterceptRequest(v, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return uri == null || !APP_HOST.equalsIgnoreCase(uri.getHost());
            }

            /** The system may reclaim the page's process: load the game again instead of closing the app. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                if (v == webView) webView = null;
                if (v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v);
                v.destroy();
                if (++pageRestarts > MAX_PAGE_RESTARTS) finish(); else recreate();
                return true;
            }
        });
        return view;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        useWholeScreen();

        webView = createGameView();
        setContentView(webView);
        getWindow().getDecorView().setOnApplyWindowInsetsListener((v, insets) -> {
            readInsets(insets);
            return v.onApplyWindowInsets(insets);
        });
        enableImmersive();
        applyRefreshRate();
        webView.loadUrl("https://" + APP_HOST + "/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enableImmersive();
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript("(function(){try{return window.__onAndroidBack ? !!window.__onAndroidBack() : false;}catch(e){return false;}})();", value -> {
                if (!"true".equals(value)) {
                    runOnUiThread(super::onBackPressed);
                }
            });
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        // The game saves the match, pauses and goes silent before the page is put to sleep
        run("window.__onAndroidPause&&window.__onAndroidPause()");
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        run("window.__onAndroidResume&&window.__onAndroidResume()");
        enableImmersive();
        applyRefreshRate();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            if (webView.getParent() instanceof ViewGroup) ((ViewGroup) webView.getParent()).removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
