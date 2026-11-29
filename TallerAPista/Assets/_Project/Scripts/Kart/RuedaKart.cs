using UnityEngine;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Va en cada uno de los 4 puntos de anclaje de la suspensión (hijos del kart).
    /// Guarda los datos de la rueda y su estado en cada momento (carga, deslizamiento…),
    /// que después usan el HUD, el humo, las marcas de goma y el sonido.
    /// </summary>
    public class RuedaKart : MonoBehaviour
    {
        [Tooltip("¿Es una rueda delantera (dobla)? Las traseras son las que empujan.")]
        public bool delantera;
        [Tooltip("Radio de la rueda en metros.")]
        public float radio = 0.13f;
        [Tooltip("Objeto con la malla de la rueda. Se mueve con la suspensión, dobla y gira.")]
        public Transform visual;

        public bool Izquierda => transform.localPosition.x < 0f;

        // Estado (lo calcula ControladorKart en cada paso de física)
        public bool EnSuelo { get; internal set; }
        /// <summary>Carga vertical sobre la goma, en Newtons.</summary>
        public float Carga { get; internal set; }
        /// <summary>Cuánto está comprimida la suspensión (m).</summary>
        public float Compresion { get; internal set; }
        /// <summary>Ángulo de deslizamiento lateral de la goma (grados, con signo).</summary>
        public float AnguloDeslizamiento { get; internal set; }
        public bool Deslizando { get; internal set; }
        public bool Bloqueada { get; internal set; }
        public float VelocidadLongitudinal { get; internal set; }
        public Vector3 PuntoContacto { get; internal set; }
        public Vector3 NormalContacto { get; internal set; }

        internal float compresionAnterior;
        internal float giro;
    }
}
