using UnityEngine;
using UnityEngine.InputSystem;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Panel de datos para ajustar el manejo (arriba a la izquierda). F1 lo oculta/muestra.
    /// Las 4 barras son la carga de cada rueda: así se VE la transferencia de carga.
    /// Una barra roja significa que esa goma está deslizando.
    /// </summary>
    public class HudDepuracion : MonoBehaviour
    {
        public ControladorKart kart;
        public bool mostrar = true;

        GUIStyle estilo, estiloGrande;

        void Update()
        {
            var teclado = Keyboard.current;
            if (teclado != null && teclado.f1Key.wasPressedThisFrame) mostrar = !mostrar;
        }

        void OnGUI()
        {
            if (!mostrar || kart == null || kart.config == null || kart.Ruedas == null) return;

            float u = Mathf.Max(10f, Screen.height * 0.025f);
            if (estilo == null)
            {
                estilo = new GUIStyle(GUI.skin.label);
                estilo.normal.textColor = Color.white;
                estiloGrande = new GUIStyle(GUI.skin.label) { fontStyle = FontStyle.Bold };
                estiloGrande.normal.textColor = Color.white;
            }
            estilo.fontSize = Mathf.RoundToInt(u);
            estiloGrande.fontSize = Mathf.RoundToInt(u * 2f);

            float x = Screen.safeArea.x + 10f, y = 8f;
            Caja(new Rect(x - 6f, y - 4f, u * 15f, u * 17f), new Color(0f, 0f, 0f, 0.45f));

            GUI.Label(new Rect(x, y, u * 14f, u * 2.4f), $"{kart.VelocidadKmh:0} km/h", estiloGrande);
            y += u * 2.4f;

            var e = kart.Entrada;
            Barra(new Rect(x, y, u * 6f, u * 0.7f), e.Acelerador, Color.green);
            Barra(new Rect(x + u * 7f, y, u * 6f, u * 0.7f), e.Freno, Color.red);
            y += u * 1.1f;

            string estado = kart.Derrapando ? "DERRAPANDO" : (kart.FactorDerrape > 0.01f ? "derrape pedido" : "");
            GUI.Label(new Rect(x, y, u * 14f, u * 1.4f), $"Ángulo derrape: {kart.AnguloDerrape:0}°  {estado}", estilo);
            y += u * 1.4f;
            GUI.Label(new Rect(x, y, u * 14f, u * 1.4f), $"Volante: {kart.AnguloDireccion:0}°   Ruedas en piso: {kart.RuedasEnSuelo}", estilo);
            y += u * 1.8f;

            // Carga por rueda (vista desde arriba: adelante arriba).
            float cargaEstatica = kart.config.masa * Physics.gravity.magnitude * 0.25f;
            float altoMax = u * 3.2f;
            foreach (var r in kart.Ruedas)
            {
                int col = r.Izquierda ? 0 : 1;
                int fila = r.delantera ? 0 : 1;
                float bx = x + col * u * 7f;
                float by = y + fila * (altoMax + u * 1.6f);
                float frac = Mathf.Clamp01(r.Carga / (cargaEstatica * 2.5f));

                Caja(new Rect(bx, by, u * 1.2f, altoMax), new Color(1f, 1f, 1f, 0.15f));
                Color c = !r.EnSuelo ? Color.gray : (r.Deslizando ? Color.red : new Color(0.3f, 0.8f, 1f));
                Caja(new Rect(bx, by + altoMax * (1f - frac), u * 1.2f, altoMax * frac), c);
                // Línea de carga en reposo
                float yEst = by + altoMax * (1f - 1f / 2.5f);
                Caja(new Rect(bx - 2f, yEst, u * 1.2f + 4f, 2f), Color.white);

                string nombre = (r.delantera ? "D" : "T") + (r.Izquierda ? "I" : "D");
                GUI.Label(new Rect(bx + u * 1.5f, by, u * 5.5f, altoMax), $"{nombre}\n{r.Carga:0} N\n{r.AnguloDeslizamiento:0}°", estilo);
            }
        }

        static void Caja(Rect r, Color c)
        {
            Color previo = GUI.color;
            GUI.color = c;
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = previo;
        }

        static void Barra(Rect r, float valor, Color c)
        {
            Caja(r, new Color(1f, 1f, 1f, 0.15f));
            Caja(new Rect(r.x, r.y, r.width * Mathf.Clamp01(valor), r.height), c);
        }
    }
}
