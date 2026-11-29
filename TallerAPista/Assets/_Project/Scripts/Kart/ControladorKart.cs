using UnityEngine;

namespace TallerAPista.Kart
{
    /// <summary>
    /// Física del kart. Cada rueda es un rayo hacia abajo con resorte y amortiguador.
    /// La carga de cada resorte define cuánto agarre tiene esa goma, así que la
    /// transferencia de carga (frenar, acelerar, doblar) sale sola de la física.
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    [RequireComponent(typeof(EntradaKart))]
    public class ControladorKart : MonoBehaviour
    {
        public ConfigKart config;
        [Tooltip("Capas que cuentan como piso para las ruedas.")]
        public LayerMask capasPiso = ~0;

        public Rigidbody Cuerpo { get; private set; }
        public RuedaKart[] Ruedas { get; private set; }
        public EntradaKart Entrada { get; private set; }

        /// <summary>Velocidad hacia adelante en m/s (negativa = marcha atrás).</summary>
        public float VelocidadAvance { get; private set; }
        public float VelocidadKmh => Mathf.Abs(VelocidadAvance) * 3.6f;
        /// <summary>Ángulo entre hacia dónde apunta el kart y hacia dónde va (grados).</summary>
        public float AnguloDerrape { get; private set; }
        public bool Derrapando { get; private set; }
        public float FactorDerrape { get; private set; }
        public float DireccionActual { get; private set; }
        public float AnguloDireccion { get; private set; }
        public int RuedasEnSuelo { get; private set; }

        readonly RaycastHit[] impactos = new RaycastHit[8];
        RuedaKart delIzq, delDer, trasIzq, trasDer;
        float tiempoVolcado;

        void Awake()
        {
            Cuerpo = GetComponent<Rigidbody>();
            Entrada = GetComponent<EntradaKart>();
            Ruedas = GetComponentsInChildren<RuedaKart>();

            foreach (var r in Ruedas)
            {
                if (r.delantera) { if (r.Izquierda) delIzq = r; else delDer = r; }
                else { if (r.Izquierda) trasIzq = r; else trasDer = r; }
            }

            if (config == null)
            {
                Debug.LogError("ControladorKart: falta asignar un ConfigKart en el Inspector.", this);
                enabled = false;
                return;
            }
            if (Ruedas.Length == 0)
            {
                Debug.LogError("ControladorKart: no encontré ruedas (componentes RuedaKart en los hijos).", this);
                enabled = false;
                return;
            }

            Cuerpo.interpolation = RigidbodyInterpolation.Interpolate;
            Cuerpo.collisionDetectionMode = CollisionDetectionMode.Continuous;
            Cuerpo.linearDamping = 0f;
            Cuerpo.angularDamping = 0.1f;
            AplicarMasa();
        }

        /// <summary>Aplica masa, centro de masa e inercia del ConfigKart (llamar si cambian).</summary>
        public void AplicarMasa()
        {
            Cuerpo.mass = config.masa;
            Cuerpo.ResetCenterOfMass();
            Cuerpo.ResetInertiaTensor();
            Cuerpo.centerOfMass = config.centroDeMasa;
            Cuerpo.inertiaTensor = Cuerpo.inertiaTensor * config.escalaInercia;
        }

        void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;
            Vector3 arriba = transform.up;
            Vector3 vel = Cuerpo.linearVelocity;
            Vector3 velLocal = transform.InverseTransformDirection(vel);
            float rapidez = vel.magnitude;
            VelocidadAvance = velLocal.z;

            // ── Volante (suavizado: el teclado es todo o nada) ──
            float objetivo = Entrada.Direccion;
            bool volviendo = Mathf.Abs(objetivo) < Mathf.Abs(DireccionActual) ||
                             (objetivo * DireccionActual < 0f);
            float tasa = volviendo ? config.rapidezRetornoVolante : config.rapidezVolante;
            DireccionActual = Mathf.MoveTowards(DireccionActual, objetivo, tasa * dt);

            float t = Mathf.Clamp01(rapidez / Mathf.Max(1f, config.velocidadDireccionReducida));
            float anguloMax = Mathf.Lerp(config.anguloDireccionLento, config.anguloDireccionRapido, t);
            float angulo = DireccionActual * anguloMax;

            // ── Ángulo de derrape y contravolanteo asistido ──
            AnguloDerrape = (rapidez > 1f && velLocal.z > 0.5f)
                ? Mathf.Atan2(velLocal.x, velLocal.z) * Mathf.Rad2Deg
                : 0f;
            const float zonaMuertaAsistencia = 6f;
            float excesoAsist = Mathf.Abs(AnguloDerrape) - zonaMuertaAsistencia;
            if (excesoAsist > 0f)
                angulo += Mathf.Sign(AnguloDerrape) * excesoAsist * config.asistenciaContravolanteo;
            angulo = Mathf.Clamp(angulo, -config.anguloDireccionLento, config.anguloDireccionLento);
            AnguloDireccion = angulo;

            // ── Botón de derrape: baja el agarre trasero ──
            bool pideDerrape = Entrada.Derrape && rapidez > 4f;
            float tasaDerrape = pideDerrape ? 8f : 1f / Mathf.Max(0.05f, config.tiempoRecuperarAgarre);
            FactorDerrape = Mathf.MoveTowards(FactorDerrape, pideDerrape ? 1f : 0f, tasaDerrape * dt);

            // ── Suspensión ──
            foreach (var r in Ruedas) Suspension(r, arriba, dt);
            BarraAntivuelco(delIzq, delDer, arriba);
            BarraAntivuelco(trasIzq, trasDer, arriba);

            float cargaTotal = 0f;
            int enSuelo = 0, traserasEnSuelo = 0;
            foreach (var r in Ruedas)
            {
                if (!r.EnSuelo) continue;
                cargaTotal += r.Carga;
                enSuelo++;
                if (!r.delantera) traserasEnSuelo++;
            }
            RuedasEnSuelo = enSuelo;

            // ── Motor y freno ──
            float acel = Entrada.Acelerador;
            float freno = Entrada.Freno;
            float traccion;
            float pedidoFreno = 0f;
            if (VelocidadAvance < 0.5f && freno > 0.1f && acel < 0.1f)
            {
                // Casi parado y apretando freno: marcha atrás.
                float r = Mathf.Clamp01(1f + VelocidadAvance / Mathf.Max(0.1f, config.velocidadMaximaReversa));
                traccion = -freno * config.fuerzaReversa * r;
            }
            else
            {
                float n = Mathf.Clamp01(VelocidadAvance / Mathf.Max(1f, config.velocidadMaxima));
                traccion = acel * config.fuerzaMotor * config.curvaMotor.Evaluate(n);
                pedidoFreno = freno * config.fuerzaFreno;
            }

            // ── Gomas ──
            foreach (var r in Ruedas)
            {
                if (!r.EnSuelo) continue;
                float traccionRueda = (!r.delantera && traserasEnSuelo > 0) ? traccion / traserasEnSuelo : 0f;
                float reparto = r.delantera ? config.repartoFrenoDelantero : 1f - config.repartoFrenoDelantero;
                float frenoRueda = pedidoFreno * reparto * 0.5f;
                FuerzasGoma(r, angulo, traccionRueda, frenoRueda, cargaTotal, dt);
            }

            // ── Aire ──
            Cuerpo.AddForce(-vel * rapidez * config.arrastre);

            // ── Ayuda anti-trompo ──
            if (enSuelo >= 2 && rapidez > 4f)
            {
                float exceso = Mathf.Abs(AnguloDerrape) - config.anguloDerrapeMaximo;
                if (exceso > 0f)
                {
                    Cuerpo.AddTorque(arriba * (Mathf.Sign(AnguloDerrape) * exceso * Mathf.Deg2Rad * config.correccionDerrape * 10f),
                        ForceMode.Acceleration);
                }
            }

            bool traseraDesliza = (trasIzq != null && trasIzq.Deslizando) || (trasDer != null && trasDer.Deslizando);
            Derrapando = rapidez > 5f && traseraDesliza && Mathf.Abs(AnguloDerrape) > 8f;

            // ── Volcado y reinicio ──
            if (Vector3.Dot(arriba, Vector3.up) < 0.2f) tiempoVolcado += dt;
            else tiempoVolcado = 0f;
            if (tiempoVolcado > 2f || Entrada.ConsumirReinicio()) Reiniciar();
        }

        void Suspension(RuedaKart r, Vector3 arriba, float dt)
        {
            float largo = config.recorrido + r.radio;
            Vector3 origen = r.transform.position;

            if (RaycastPiso(origen, -arriba, largo, out RaycastHit hit))
            {
                float comp = largo - hit.distance;
                float velComp = (comp - r.compresionAnterior) / dt;
                float fuerza = config.rigidez * comp + config.amortiguacion * velComp;

                // Tope de suspensión: se endurece mucho al final del recorrido.
                float umbralTope = config.recorrido * 0.85f;
                if (comp > umbralTope) fuerza += (comp - umbralTope) * config.rigidez * 8f;

                fuerza = Mathf.Max(0f, fuerza);
                Cuerpo.AddForceAtPosition(arriba * fuerza, origen);

                r.EnSuelo = true;
                r.Carga = fuerza;
                r.Compresion = Mathf.Min(comp, config.recorrido);
                r.PuntoContacto = hit.point;
                r.NormalContacto = hit.normal;
                r.compresionAnterior = comp;
            }
            else
            {
                r.EnSuelo = false;
                r.Carga = 0f;
                r.Compresion = 0f;
                r.compresionAnterior = 0f;
                r.Deslizando = false;
                r.Bloqueada = false;
            }
        }

        void BarraAntivuelco(RuedaKart izq, RuedaKart der, Vector3 arriba)
        {
            if (izq == null || der == null) return;
            // El lado más comprimido recibe más fuerza hacia arriba y el otro hacia abajo.
            float f = (izq.Compresion - der.Compresion) * config.barraAntivuelco;
            if (izq.EnSuelo)
            {
                Cuerpo.AddForceAtPosition(arriba * f, izq.transform.position);
                izq.Carga = Mathf.Max(0f, izq.Carga + f);
            }
            if (der.EnSuelo)
            {
                Cuerpo.AddForceAtPosition(-arriba * f, der.transform.position);
                der.Carga = Mathf.Max(0f, der.Carga - f);
            }
        }

        void FuerzasGoma(RuedaKart r, float anguloDir, float traccion, float pedidoFreno, float cargaTotal, float dt)
        {
            Vector3 normal = r.NormalContacto;
            Vector3 adelanteRueda = r.delantera
                ? Quaternion.AngleAxis(anguloDir, transform.up) * transform.forward
                : transform.forward;
            Vector3 adelante = Vector3.ProjectOnPlane(adelanteRueda, normal).normalized;
            Vector3 lado = Vector3.Cross(normal, adelante);

            Vector3 vPunto = Cuerpo.GetPointVelocity(r.PuntoContacto);
            float vLong = Vector3.Dot(vPunto, adelante);
            float vLat = Vector3.Dot(vPunto, lado);
            r.VelocidadLongitudinal = vLong;

            // Parte de la masa que "le toca" a esta rueda (para no pasarse de fuerza a baja velocidad).
            float masaParte = Cuerpo.mass * (r.Carga / Mathf.Max(cargaTotal, 1f));
            const float factorCancelar = 0.8f;

            float multAgarre = r.delantera
                ? 1f
                : config.agarreRelativoTrasero * Mathf.Lerp(1f, config.agarreTraseroDerrape, FactorDerrape);
            float fMax = config.agarre * multAgarre * r.Carga;

            // ── Lateral: curva de agarre según el ángulo de deslizamiento ──
            float alfa = Mathf.Atan2(vLat, Mathf.Max(Mathf.Abs(vLong), 1f)) * Mathf.Rad2Deg;
            r.AnguloDeslizamiento = alfa;
            float fyCurva = CurvaLateral(Mathf.Abs(alfa)) * fMax;
            float fyCancelar = Mathf.Abs(vLat) * masaParte / dt * factorCancelar;
            float fy = -Mathf.Sign(vLat) * Mathf.Min(fyCurva, fyCancelar);

            // ── Longitudinal: motor, freno y rodadura ──
            float fx = traccion;
            float fxCancelar = Mathf.Abs(vLong) * masaParte / dt * factorCancelar;
            r.Bloqueada = false;
            if (pedidoFreno > 0f && Mathf.Abs(vLong) > 0.05f)
            {
                float frenoAplicado = config.antibloqueo ? Mathf.Min(pedidoFreno, fMax * 0.95f) : pedidoFreno;
                r.Bloqueada = frenoAplicado > fMax;
                fx -= Mathf.Sign(vLong) * Mathf.Min(frenoAplicado, fxCancelar);
            }
            float rodadura = config.resistenciaRodadura * r.Carga;
            if (traccion == 0f && pedidoFreno == 0f && Mathf.Abs(vLong) < 0.3f)
                rodadura = Mathf.Max(rodadura, fMax * 0.3f); // que no se vaya solo en una pendiente
            fx -= Mathf.Sign(vLong) * Mathf.Min(rodadura, fxCancelar);

            // ── Círculo de fricción: frenar o acelerar resta agarre lateral ──
            Vector2 f = new Vector2(fx, fy);
            float mag = f.magnitude;
            if (mag > fMax && mag > 0f)
            {
                float escala = r.Bloqueada ? config.agarreDeslizando : 1f;
                f *= fMax * escala / mag;
            }
            r.Deslizando = Mathf.Abs(alfa) > config.anguloDeslizPico || r.Bloqueada;

            // Aplicar un poco más arriba del piso reduce el balanceo (ver ConfigKart).
            float alturaCM = Vector3.Dot(Cuerpo.worldCenterOfMass - r.PuntoContacto, transform.up);
            Vector3 punto = r.PuntoContacto + transform.up * (alturaCM * config.reduccionBalanceo);
            Cuerpo.AddForceAtPosition(adelante * f.x + lado * f.y, punto);
        }

        float CurvaLateral(float alfaAbs)
        {
            float pico = Mathf.Max(0.5f, config.anguloDeslizPico);
            float total = Mathf.Max(pico + 1f, config.anguloDeslizTotal);
            if (alfaAbs <= pico) return alfaAbs / pico;
            if (alfaAbs >= total) return config.agarreDeslizando;
            float k = (alfaAbs - pico) / (total - pico);
            return Mathf.Lerp(1f, config.agarreDeslizando, k * k * (3f - 2f * k));
        }

        bool RaycastPiso(Vector3 origen, Vector3 dir, float largo, out RaycastHit mejor)
        {
            int n = Physics.RaycastNonAlloc(origen, dir, impactos, largo, capasPiso, QueryTriggerInteraction.Ignore);
            mejor = default;
            float min = float.MaxValue;
            bool encontrado = false;
            for (int i = 0; i < n; i++)
            {
                // Ignora el propio kart y objetos sueltos (conos, etc.).
                if (impactos[i].rigidbody != null) continue;
                if (impactos[i].distance < min)
                {
                    min = impactos[i].distance;
                    mejor = impactos[i];
                    encontrado = true;
                }
            }
            return encontrado;
        }

        void LateUpdate()
        {
            if (config == null) return;
            foreach (var r in Ruedas)
            {
                if (r.visual == null) continue;
                r.visual.localPosition = new Vector3(0f, -(config.recorrido - r.Compresion), 0f);
                if (!r.Bloqueada)
                    r.giro = Mathf.Repeat(r.giro + r.VelocidadLongitudinal / r.radio * Mathf.Rad2Deg * Time.deltaTime, 360f);
                float dir = r.delantera ? AnguloDireccion : 0f;
                r.visual.localRotation = Quaternion.Euler(0f, dir, 0f) * Quaternion.Euler(r.giro, 0f, 0f);
            }
        }

        /// <summary>Pone el kart derecho donde está, quieto.</summary>
        public void Reiniciar()
        {
            Vector3 frente = Vector3.ProjectOnPlane(transform.forward, Vector3.up);
            if (frente.sqrMagnitude < 0.01f) frente = Vector3.forward;
            Quaternion rot = Quaternion.LookRotation(frente.normalized, Vector3.up);
            Vector3 pos = transform.position + Vector3.up * 0.5f;

            Cuerpo.linearVelocity = Vector3.zero;
            Cuerpo.angularVelocity = Vector3.zero;
            Cuerpo.position = pos;
            Cuerpo.rotation = rot;
            transform.SetPositionAndRotation(pos, rot);

            FactorDerrape = 0f;
            DireccionActual = 0f;
            tiempoVolcado = 0f;
            foreach (var r in Ruedas) r.compresionAnterior = 0f;
        }

        void OnDrawGizmosSelected()
        {
            if (config == null) return;
            foreach (var r in GetComponentsInChildren<RuedaKart>())
            {
                Vector3 o = r.transform.position;
                Vector3 abajo = -transform.up * (config.recorrido + r.radio);
                Gizmos.color = Application.isPlaying && r.EnSuelo ? (r.Deslizando ? Color.red : Color.green) : Color.yellow;
                Gizmos.DrawLine(o, o + abajo);
                Gizmos.DrawWireSphere(o - transform.up * config.recorrido, r.radio);
            }
            Gizmos.color = Color.magenta;
            Gizmos.DrawSphere(transform.TransformPoint(config.centroDeMasa), 0.04f);
        }
    }
}
