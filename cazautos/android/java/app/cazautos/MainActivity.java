package app.cazautos;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.IOException;

/** Muestra el juego (assets) y conecta los botones de cámara y galería. */
public class MainActivity extends Activity {
    private static final String HOST = "cazautos.local";
    private static final int CAMARA = 1, GALERIA = 2;
    private WebView web;
    private ValueCallback<Uri[]> respuesta;
    private Uri fotoNueva;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        if (estado != null) fotoNueva = estado.getParcelable("foto");
        web = new WebView(this);
        setContentView(web);
        web.setBackgroundColor(0xFF15181D);
        WebSettings ajustes = web.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient() {
            // Los archivos se sirven como https://cazautos.local/ para que la página tenga un origen normal.
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
                Uri uri = pedido.getUrl();
                if (!HOST.equals(uri.getHost())) return null;
                String nombre = "/ia.js".equals(uri.getPath()) ? "ia.js" : "index.html";
                try {
                    return new WebResourceResponse(nombre.endsWith(".js") ? "text/javascript" : "text/html", "utf-8", getAssets().open(nombre));
                } catch (IOException e) {
                    return null;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
                return !HOST.equals(pedido.getUrl().getHost());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retorno, FileChooserParams params) {
                responder(null);
                respuesta = retorno;
                try {
                    if (params.isCaptureEnabled()) abrirCamara();
                    else abrirGaleria();
                } catch (ActivityNotFoundException | SecurityException | IllegalStateException e) {
                    Toast.makeText(MainActivity.this, "No pude abrir la cámara o la galería", Toast.LENGTH_LONG).show();
                    responder(null);
                }
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/");
    }

    private void abrirCamara() {
        ContentValues datos = new ContentValues();
        datos.put(MediaStore.Images.Media.DISPLAY_NAME, "cazautos_" + System.currentTimeMillis() + ".jpg");
        datos.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        datos.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Cazautos");
        fotoNueva = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, datos);
        if (fotoNueva == null) throw new IllegalStateException("sin almacenamiento");
        Intent camara = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        camara.putExtra(MediaStore.EXTRA_OUTPUT, fotoNueva);
        camara.setClipData(ClipData.newRawUri("foto", fotoNueva));
        camara.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivityForResult(camara, CAMARA);
    }

    private void abrirGaleria() {
        Intent galeria = new Intent(Intent.ACTION_GET_CONTENT);
        galeria.setType("image/*");
        galeria.addCategory(Intent.CATEGORY_OPENABLE);
        galeria.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(galeria, GALERIA);
    }

    private void responder(Uri[] fotos) {
        if (respuesta != null) respuesta.onReceiveValue(fotos);
        respuesta = null;
    }

    @Override
    protected void onActivityResult(int codigo, int resultado, Intent datos) {
        Uri[] fotos = null;
        if (codigo == CAMARA && fotoNueva != null) {
            if (resultado == RESULT_OK) fotos = new Uri[] {fotoNueva};
            else getContentResolver().delete(fotoNueva, null, null);
            fotoNueva = null;
        } else if (codigo == GALERIA && resultado == RESULT_OK && datos != null) {
            ClipData varias = datos.getClipData();
            if (varias != null) {
                fotos = new Uri[varias.getItemCount()];
                for (int i = 0; i < fotos.length; i++) fotos[i] = varias.getItemAt(i).getUri();
            } else if (datos.getData() != null) {
                fotos = new Uri[] {datos.getData()};
            }
        }
        responder(fotos);
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        estado.putParcelable("foto", fotoNueva);
    }
}
