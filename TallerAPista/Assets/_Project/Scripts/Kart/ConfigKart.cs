using UnityEngine;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Todos los números que definen cómo maneja un kart. Es un archivo (asset) aparte para
    /// poder ajustarlo desde el Inspector, incluso con el juego en Play.
    /// Ojo: los cambios hechos en Play SE GUARDAN (no se pierden al salir de Play).
    /// </summary>
    [CreateAssetMenu(fileName = "ConfigKart", menuName = "Taller a Pista/Config Kart")]
    public class ConfigKart : ScriptableObject
    {
        [Header("Masa")]
        [Tooltip("Masa total de kart + piloto, en kg.")]
        public float masa = 165f;
        [Tooltip("Centro de masa respecto del origen del kart (m). Y más bajo = más estable. Z negativo = más peso atrás.")]
        public Vector3 centroDeMasa = new Vector3(0f, 0.2f, -0.06f);
        [Tooltip("Multiplica la inercia. Menos = gira más nervioso, más = más perezoso.")]
        [Range(0.3f, 3f)] public float escalaInercia = 1f;

        [Header("Suspensión (un kart real casi no tiene: es dura y corta)")]
        [Tooltip("Recorrido de la suspensión, en metros.")]
        public float recorrido = 0.05f;
        [Tooltip("Rigidez del resorte de cada rueda (N/m).")]
        public float rigidez = 26000f;
        [Tooltip("Amortiguación de cada rueda (N·s/m). Poca = rebota, mucha = seca.")]
        public float amortiguacion = 1400f;
        [Tooltip("Barra antivuelco (N/m). Más = se inclina menos en curva y pasa menos carga de lado.")]
        public float barraAntivuelco = 9000f;

        [Header("Motor")]
        [Tooltip("Fuerza máxima de empuje del motor (N).")]
        public float fuerzaMotor = 950f;
        [Tooltip("Velocidad máxima (m/s). 20 m/s = 72 km/h.")]
        public float velocidadMaxima = 20f;
        [Tooltip("Cuánta fuerza entrega según la velocidad (0 = parado, 1 = velocidad máxima).")]
        public AnimationCurve curvaMotor = new AnimationCurve(
            new Keyframe(0f, 0.85f), new Keyframe(0.35f, 1f), new Keyframe(0.8f, 0.8f), new Keyframe(1f, 0f));
        public float fuerzaReversa = 400f;
        [Tooltip("m/s")]
        public float velocidadMaximaReversa = 4f;

        [Header("Frenos")]
        [Tooltip("Fuerza total de frenado (N).")]
        public float fuerzaFreno = 2200f;
        [Tooltip("Qué parte del frenado va a las ruedas delanteras.")]
        [Range(0f, 1f)] public float repartoFrenoDelantero = 0.4f;
        [Tooltip("Ayuda: evita que las ruedas se bloqueen al frenar a fondo.")]
        public bool antibloqueo = true;

        [Header("Gomas")]
        [Tooltip("Coeficiente de agarre máximo. 1 = 1 g de aceleración lateral aprox.")]
        public float agarre = 1.15f;
        [Tooltip("Ángulo de deslizamiento (grados) donde la goma da su máximo agarre.")]
        public float anguloDeslizPico = 7f;
        [Tooltip("Ángulo a partir del cual la goma ya está deslizando del todo.")]
        public float anguloDeslizTotal = 25f;
        [Tooltip("Qué fracción del agarre queda cuando la goma desliza. Más bajo = derrapes más largos.")]
        [Range(0.3f, 1f)] public float agarreDeslizando = 0.75f;
        [Tooltip("Agarre de las traseras respecto de las delanteras. <1 = sobrevira, >1 = subvira.")]
        [Range(0.5f, 1.5f)] public float agarreRelativoTrasero = 1.05f;
        [Tooltip("Resistencia a la rodadura (fracción de la carga).")]
        public float resistenciaRodadura = 0.015f;

        [Header("Dirección")]
        [Tooltip("Ángulo máximo de las ruedas a baja velocidad (grados).")]
        public float anguloDireccionLento = 28f;
        [Tooltip("Ángulo máximo de las ruedas a alta velocidad (grados).")]
        public float anguloDireccionRapido = 10f;
        [Tooltip("Velocidad (m/s) a la que ya se usa el ángulo rápido.")]
        public float velocidadDireccionReducida = 22f;
        [Tooltip("Qué tan rápido gira el volante (1 = de centro a tope en 1 s).")]
        public float rapidezVolante = 5f;
        [Tooltip("Qué tan rápido vuelve el volante al centro.")]
        public float rapidezRetornoVolante = 8f;

        [Header("Derrape")]
        [Tooltip("Agarre trasero mientras mantenés el botón de derrape (fracción).")]
        [Range(0.2f, 1f)] public float agarreTraseroDerrape = 0.55f;
        [Tooltip("Segundos que tarda en volver el agarre trasero al soltar el botón.")]
        public float tiempoRecuperarAgarre = 0.35f;
        [Tooltip("Ayuda de contravolanteo automático (0 = nada, 1 = mucha).")]
        [Range(0f, 1f)] public float asistenciaContravolanteo = 0.4f;
        [Tooltip("Ángulo de derrape máximo antes de que una ayuda frene el trompo (grados).")]
        public float anguloDerrapeMaximo = 40f;
        [Tooltip("Fuerza de esa ayuda anti-trompo.")]
        public float correccionDerrape = 1.5f;

        [Header("Varios")]
        [Tooltip("Arrastre del aire: F = arrastre × velocidad².")]
        public float arrastre = 0.9f;
        [Tooltip("Aplica las fuerzas de las gomas más arriba para que el kart se incline menos (0 = físico, 1 = nada de inclinación).")]
        [Range(0f, 1f)] public float reduccionBalanceo = 0.3f;
    }
}
