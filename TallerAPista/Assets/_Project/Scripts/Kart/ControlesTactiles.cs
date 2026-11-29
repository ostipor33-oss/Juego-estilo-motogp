using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.EnhancedTouch;
using ETouch = UnityEngine.InputSystem.EnhancedTouch.Touch;
using FaseToque = UnityEngine.InputSystem.TouchPhase;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Botones táctiles PROVISORIOS para probar en el celular (después se rehacen con UI linda).
    /// Izquierda: doblar (izq/der). Derecha: acelerar, frenar, derrape.
    /// Arriba: activar/desactivar manejo por inclinación y reiniciar.
    /// </summary>
    public class ControlesTactiles : MonoBehaviour
    {
        public static ControlesTactiles Instancia { get; private set; }

        [Tooltip("Muestra los botones en el editor y los simula con el mouse (para probar la disposición).")]
        public bool simularEnEditor = false;
        [Tooltip("Doblar inclinando el celular en vez de con botones.")]
        public bool usarInclinacion = false;
        public float sensibilidadInclinacion = 2.5f;
        [Tooltip("Activalo si al inclinar el celular dobla para el lado contrario.")]
        public bool invertirInclinacion = false;
        [Range(0.1f, 1f)] public float opacidad = 0.35f;

        public bool Activo { get; private set; }
        public float Direccion { get; private set; }
        public float Acelerador { get; private set; }
        public float Freno { get; private set; }
        public bool Derrape { get; private set; }

        bool reinicioPendiente;
        bool pIzq, pDer, pAcel, pFreno, pDerrape, pReinicio;
        Rect rIzq, rDer, rAcel, rFreno, rDerrape, rInclinacion, rReinicio;
        GUIStyle estilo;

        void OnEnable()
        {
            Instancia = this;
            EnhancedTouchSupport.Enable();
#if UNITY_EDITOR
            if (simularEnEditor) TouchSimulation.Enable();
#endif
        }

        void OnDisable()
        {
            if (Instancia == this) Instancia = null;
#if UNITY_EDITOR
            if (simularEnEditor) TouchSimulation.Disable();
#endif
            EnhancedTouchSupport.Disable();
        }

        void Update()
        {
            Activo = Application.isMobilePlatform || (Application.isEditor && simularEnEditor);
            if (!Activo)
            {
                Direccion = Acelerador = Freno = 0f;
                Derrape = false;
                return;
            }

            CalcularZonas();
            pIzq = pDer = pAcel = pFreno = pDerrape = pReinicio = false;

            foreach (var toque in ETouch.activeTouches)
            {
                Vector2 p = toque.screenPosition;
                p.y = Screen.height - p.y; // la pantalla cuenta desde abajo, el GUI desde arriba
                bool empezo = toque.phase == FaseToque.Began;

                if (rAcel.Contains(p)) pAcel = true;
                if (rFreno.Contains(p)) pFreno = true;
                if (rDerrape.Contains(p)) pDerrape = true;
                if (!usarInclinacion)
                {
                    if (rIzq.Contains(p)) pIzq = true;
                    if (rDer.Contains(p)) pDer = true;
                }
                if (rReinicio.Contains(p))
                {
                    pReinicio = true;
                    if (empezo) reinicioPendiente = true;
                }
                if (empezo && rInclinacion.Contains(p)) usarInclinacion = !usarInclinacion;
            }

            Acelerador = pAcel ? 1f : 0f;
            Freno = pFreno ? 1f : 0f;
            Derrape = pDerrape;

            var acelerometro = Accelerometer.current;
            if (usarInclinacion && acelerometro != null)
            {
                if (!acelerometro.enabled) InputSystem.EnableDevice(acelerometro);
                float x = acelerometro.acceleration.ReadValue().x;
                if (invertirInclinacion) x = -x;
                Direccion = Mathf.Abs(x) < 0.04f ? 0f : Mathf.Clamp(x * sensibilidadInclinacion, -1f, 1f);
            }
            else
            {
                Direccion = (pDer ? 1f : 0f) - (pIzq ? 1f : 0f);
            }
        }

        public bool ConsumirReinicio()
        {
            bool r = reinicioPendiente;
            reinicioPendiente = false;
            return r;
        }

        void CalcularZonas()
        {
            // Zona segura: evita la cámara frontal y bordes redondeados.
            Rect s = Screen.safeArea;
            float x0 = s.x;
            float y0 = Screen.height - (s.y + s.height);
            float w = s.width, h = s.height;
            Rect Z(float x, float y, float ancho, float alto) => new Rect(x0 + x * w, y0 + y * h, ancho * w, alto * h);

            rIzq = Z(0.02f, 0.58f, 0.13f, 0.38f);
            rDer = Z(0.17f, 0.58f, 0.13f, 0.38f);
            rAcel = Z(0.85f, 0.50f, 0.13f, 0.46f);
            rFreno = Z(0.70f, 0.68f, 0.13f, 0.28f);
            rDerrape = Z(0.70f, 0.40f, 0.13f, 0.24f);
            rInclinacion = Z(0.38f, 0.02f, 0.22f, 0.09f);
            rReinicio = Z(0.62f, 0.02f, 0.13f, 0.09f);
        }

        void OnGUI()
        {
            if (!Activo) return;
            if (estilo == null)
            {
                estilo = new GUIStyle(GUI.skin.label)
                {
                    alignment = TextAnchor.MiddleCenter,
                    fontStyle = FontStyle.Bold,
                    wordWrap = true
                };
                estilo.normal.textColor = Color.white;
            }
            estilo.fontSize = Mathf.Max(12, Mathf.RoundToInt(Screen.height * 0.035f));

            if (!usarInclinacion)
            {
                Boton(rIzq, "<", pIzq, new Color(1f, 1f, 1f));
                Boton(rDer, ">", pDer, new Color(1f, 1f, 1f));
            }
            Boton(rAcel, "ACELERAR", pAcel, new Color(0.2f, 0.9f, 0.3f));
            Boton(rFreno, "FRENO", pFreno, new Color(0.95f, 0.25f, 0.2f));
            Boton(rDerrape, "DERRAPE", pDerrape, new Color(1f, 0.75f, 0.1f));
            Boton(rInclinacion, usarInclinacion ? "Inclinación: SÍ" : "Inclinación: NO", false, new Color(0.3f, 0.6f, 1f));
            Boton(rReinicio, "Reiniciar", pReinicio, new Color(0.6f, 0.6f, 0.6f));
        }

        void Boton(Rect r, string texto, bool presionado, Color color)
        {
            Color previo = GUI.color;
            GUI.color = new Color(color.r, color.g, color.b, presionado ? Mathf.Min(1f, opacidad + 0.35f) : opacidad);
            GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = previo;
            GUI.Label(r, texto, estilo);
        }
    }
}
