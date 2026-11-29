using UnityEngine;

namespace TallerAPista.Camara
{
    /// <summary>
    /// Cámara de persecución simple para probar el manejo (en la Etapa 2 la reemplazamos
    /// por una con Cinemachine y más sensación de velocidad). Va en la Main Camera.
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public class CamaraSeguimiento : MonoBehaviour
    {
        public Transform objetivo;
        public float distancia = 3.4f;
        public float altura = 1.25f;
        public float alturaMirada = 0.45f;
        [Tooltip("Cuánto tarda la posición en alcanzar al kart (s). Más = se estira más con la velocidad.")]
        public float suavizadoPosicion = 0.06f;
        [Tooltip("Qué tan rápido la cámara se acomoda detrás del kart.")]
        public float suavizadoGiro = 5f;
        [Tooltip("Cuánto mira hacia donde va el kart en lugar de hacia donde apunta (se nota en los derrapes).")]
        [Range(0f, 1f)] public float seguirVelocidad = 0.35f;
        public float fovBase = 62f;
        public float fovMaximo = 74f;
        [Tooltip("Velocidad (m/s) a la que se llega al FOV máximo.")]
        public float velocidadFovMaximo = 28f;

        Camera cam;
        Rigidbody cuerpo;
        Vector3 direccionSuave = Vector3.forward;
        Vector3 velocidadRef;

        void Start()
        {
            cam = GetComponent<Camera>();
            if (objetivo == null) return;
            cuerpo = objetivo.GetComponentInParent<Rigidbody>();
            direccionSuave = Plano(objetivo.forward);
            transform.position = PosicionDeseada();
            Mirar();
        }

        void LateUpdate()
        {
            if (objetivo == null) return;

            Vector3 adelante = Plano(objetivo.forward);
            float rapidez = 0f;
            if (cuerpo != null)
            {
                Vector3 v = cuerpo.linearVelocity;
                rapidez = v.magnitude;
                Vector3 vPlano = Vector3.ProjectOnPlane(v, Vector3.up);
                if (rapidez > 3f && Vector3.Dot(vPlano, adelante) > 0f)
                    adelante = Vector3.Slerp(adelante, vPlano.normalized, seguirVelocidad);
            }

            direccionSuave = Vector3.Slerp(direccionSuave, adelante, 1f - Mathf.Exp(-suavizadoGiro * Time.deltaTime));
            transform.position = Vector3.SmoothDamp(transform.position, PosicionDeseada(), ref velocidadRef, suavizadoPosicion);
            Mirar();

            float t = Mathf.Clamp01(rapidez / Mathf.Max(1f, velocidadFovMaximo));
            cam.fieldOfView = Mathf.Lerp(fovBase, fovMaximo, t * t);
        }

        Vector3 PosicionDeseada() =>
            objetivo.position - direccionSuave * distancia + Vector3.up * altura;

        void Mirar() =>
            transform.LookAt(objetivo.position + Vector3.up * alturaMirada + direccionSuave * 2f);

        static Vector3 Plano(Vector3 v)
        {
            v = Vector3.ProjectOnPlane(v, Vector3.up);
            return v.sqrMagnitude > 0.0001f ? v.normalized : Vector3.forward;
        }
    }
}
