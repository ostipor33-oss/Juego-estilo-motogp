using UnityEngine;
using UnityEngine.InputSystem;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Lee teclado, gamepad y controles táctiles y los junta en valores simples.
    ///
    /// Teclado:  W/S o flechas = acelerar/frenar · A/D o flechas = doblar · Espacio = derrape · R = reiniciar
    /// Gamepad:  RT/R2 = acelerar · LT/L2 = frenar · stick izquierdo = doblar
    ///           RB/R1 o B/Círculo = derrape · Y/Triángulo o Select = reiniciar
    /// </summary>
    public class EntradaKart : MonoBehaviour
    {
        /// <summary>-1 = izquierda, 1 = derecha.</summary>
        public float Direccion { get; private set; }
        public float Acelerador { get; private set; }
        public float Freno { get; private set; }
        public bool Derrape { get; private set; }

        InputAction accionDireccion, accionAcelerar, accionFrenar, accionDerrape, accionReiniciar;
        bool reinicioPendiente;

        void Awake()
        {
            accionDireccion = new InputAction("Direccion", InputActionType.Value, expectedControlType: "Axis");
            accionDireccion.AddCompositeBinding("1DAxis")
                .With("Negative", "<Keyboard>/a")
                .With("Positive", "<Keyboard>/d");
            accionDireccion.AddCompositeBinding("1DAxis")
                .With("Negative", "<Keyboard>/leftArrow")
                .With("Positive", "<Keyboard>/rightArrow");
            accionDireccion.AddBinding("<Gamepad>/leftStick/x", processors: "axisDeadzone(min=0.12,max=0.95)");

            accionAcelerar = new InputAction("Acelerar", InputActionType.Value, expectedControlType: "Axis");
            accionAcelerar.AddBinding("<Keyboard>/w");
            accionAcelerar.AddBinding("<Keyboard>/upArrow");
            accionAcelerar.AddBinding("<Gamepad>/rightTrigger");
            accionAcelerar.AddBinding("<Gamepad>/buttonSouth");

            accionFrenar = new InputAction("Frenar", InputActionType.Value, expectedControlType: "Axis");
            accionFrenar.AddBinding("<Keyboard>/s");
            accionFrenar.AddBinding("<Keyboard>/downArrow");
            accionFrenar.AddBinding("<Gamepad>/leftTrigger");
            accionFrenar.AddBinding("<Gamepad>/buttonWest");

            accionDerrape = new InputAction("Derrape", InputActionType.Button);
            accionDerrape.AddBinding("<Keyboard>/space");
            accionDerrape.AddBinding("<Gamepad>/rightShoulder");
            accionDerrape.AddBinding("<Gamepad>/buttonEast");

            accionReiniciar = new InputAction("Reiniciar", InputActionType.Button);
            accionReiniciar.AddBinding("<Keyboard>/r");
            accionReiniciar.AddBinding("<Gamepad>/buttonNorth");
            accionReiniciar.AddBinding("<Gamepad>/select");
        }

        void OnEnable()
        {
            accionDireccion.Enable();
            accionAcelerar.Enable();
            accionFrenar.Enable();
            accionDerrape.Enable();
            accionReiniciar.Enable();
        }

        void OnDisable()
        {
            accionDireccion.Disable();
            accionAcelerar.Disable();
            accionFrenar.Disable();
            accionDerrape.Disable();
            accionReiniciar.Disable();
        }

        void OnDestroy()
        {
            accionDireccion.Dispose();
            accionAcelerar.Dispose();
            accionFrenar.Dispose();
            accionDerrape.Dispose();
            accionReiniciar.Dispose();
        }

        void Update()
        {
            float dir = Mathf.Clamp(accionDireccion.ReadValue<float>(), -1f, 1f);
            float acel = Mathf.Clamp01(accionAcelerar.ReadValue<float>());
            float freno = Mathf.Clamp01(accionFrenar.ReadValue<float>());
            bool derrape = accionDerrape.IsPressed();
            if (accionReiniciar.WasPressedThisFrame()) reinicioPendiente = true;

            var tactil = ControlesTactiles.Instancia;
            if (tactil != null && tactil.Activo)
            {
                if (Mathf.Abs(tactil.Direccion) > Mathf.Abs(dir)) dir = tactil.Direccion;
                acel = Mathf.Max(acel, tactil.Acelerador);
                freno = Mathf.Max(freno, tactil.Freno);
                derrape |= tactil.Derrape;
                if (tactil.ConsumirReinicio()) reinicioPendiente = true;
            }

            Direccion = dir;
            Acelerador = acel;
            Freno = freno;
            Derrape = derrape;
        }

        /// <summary>Devuelve true una sola vez por cada pedido de reinicio.</summary>
        public bool ConsumirReinicio()
        {
            bool r = reinicioPendiente;
            reinicioPendiente = false;
            return r;
        }
    }
}
