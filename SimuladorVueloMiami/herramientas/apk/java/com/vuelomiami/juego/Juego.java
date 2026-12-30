package com.vuelomiami.juego;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Muestra el juego, que viaja completo dentro del APK (assets/juego). */
public class Juego extends Activity {
  // dominio reservado por Android para contenido propio: nunca sale a internet
  private static final String HOST = "appassets.androidplatform.net";
  private WebView web;
  private long ultimoAtras;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    crear();
  }

  private void crear() {
    web = new WebView(this);
    web.setBackgroundColor(0xFF0B1B2B);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebViewClient(new Cliente());
    setContentView(web);
    pantallaCompleta();
    web.loadUrl("https://" + HOST + "/index.html");
  }

  /** Entrega los archivos del juego desde el APK. */
  private class Cliente extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String ruta = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
      try {
        return new WebResourceResponse(tipo(ruta), ruta.endsWith(".png") || ruta.endsWith(".jpg") ? null : "utf-8", getAssets().open("juego" + ruta));
      } catch (IOException e) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", null, new ByteArrayInputStream(new byte[0]));
      }
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      if (HOST.equals(r.getUrl().getHost())) return false;
      try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* sin navegador */ }
      return true;
    }
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // falta de memoria: arrancar de nuevo en vez de cerrarse
      Toast.makeText(Juego.this, "Se reinició el juego. Probá con Gráficos: Bajos", Toast.LENGTH_LONG).show();
      v.destroy();
      crear();
      return true;
    }
  }

  private static String tipo(String r) {
    if (r.endsWith(".html")) return "text/html";
    if (r.endsWith(".js")) return "text/javascript";
    if (r.endsWith(".json")) return "application/json";
    if (r.endsWith(".png")) return "image/png";
    if (r.endsWith(".jpg")) return "image/jpeg";
    return "application/octet-stream";
  }

  @SuppressWarnings("deprecation")
  private void pantallaCompleta() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) pantallaCompleta(); }
  @Override protected void onPause() { web.onPause(); web.pauseTimers(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  // Atrás abre el menú del juego; dos veces seguidas, sale
  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    long t = SystemClock.elapsedRealtime();
    if (t - ultimoAtras < 2000) { finish(); return; }
    ultimoAtras = t;
    web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))", null);
    Toast.makeText(this, "Tocá Atrás otra vez para salir", Toast.LENGTH_SHORT).show();
  }
}
