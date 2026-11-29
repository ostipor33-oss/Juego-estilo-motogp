using UnityEngine;

namespace TallerAPista.Nucleo
{
    /// <summary>
    /// Muestra FPS, milisegundos por cuadro y el peor cuadro del último medio segundo
    /// (arriba a la derecha). Verde = 58+ FPS, amarillo = 45+, rojo = menos.
    /// </summary>
    public class ContadorFPS : MonoBehaviour
    {
        public bool mostrar = true;

        float acumulado;
        int cuadros;
        float peorCuadro;
        float fps, ms, peorMs;
        GUIStyle estilo;

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            acumulado += dt;
            cuadros++;
            if (dt > peorCuadro) peorCuadro = dt;

            if (acumulado >= 0.5f)
            {
                fps = cuadros / acumulado;
                ms = acumulado * 1000f / cuadros;
                peorMs = peorCuadro * 1000f;
                acumulado = 0f;
                cuadros = 0;
                peorCuadro = 0f;
            }
        }

        void OnGUI()
        {
            if (!mostrar) return;
            if (estilo == null)
            {
                estilo = new GUIStyle(GUI.skin.label) { alignment = TextAnchor.UpperRight, fontStyle = FontStyle.Bold };
            }
            estilo.fontSize = Mathf.Max(14, Mathf.RoundToInt(Screen.height * 0.03f));
            estilo.normal.textColor = fps >= 58f ? Color.green : (fps >= 45f ? Color.yellow : Color.red);

            float ancho = Screen.width * 0.4f;
            var r = new Rect(Screen.width - ancho - 10f, 6f, ancho, estilo.fontSize * 1.6f);
            GUI.Label(r, $"{fps:0} FPS  {ms:0.0} ms  (peor {peorMs:0.0})", estilo);
        }
    }
}
