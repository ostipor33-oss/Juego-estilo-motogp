using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using TallerAPista.Camara;
using TallerAPista.Kart;
using TallerAPista.Nucleo;

namespace TallerAPista.Herramientas
{
    /// <summary>
    /// Agrega el menú "Taller a Pista" arriba en el editor. Arma la escena de prueba
    /// (piso con grilla, conos, kart provisorio, cámara y HUD) con un clic.
    /// </summary>
    public static class ConstructorEscenaPrueba
    {
        const string Raiz = "Assets/_Project";
        const string RutaEscena = Raiz + "/Scenes/PruebaKart.unity";
        const string RutaConfig = Raiz + "/Settings/ConfigKart_Destartalado.asset";
        const string CarpetaMateriales = Raiz + "/Materials/Prototipo";
        const string CarpetaArte = Raiz + "/Art/Prototipo";

        [MenuItem("Taller a Pista/Crear escena de prueba del kart", priority = 1)]
        public static void CrearEscena()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
            if (File.Exists(RutaEscena) &&
                !EditorUtility.DisplayDialog("Taller a Pista",
                    "La escena PruebaKart ya existe. ¿Reemplazarla?\n(Tu ConfigKart y sus ajustes NO se tocan.)",
                    "Reemplazar", "Cancelar"))
                return;

            AsegurarCarpeta(Raiz + "/Scenes");
            AsegurarCarpeta(Raiz + "/Settings");
            AsegurarCarpeta(CarpetaMateriales);
            AsegurarCarpeta(CarpetaArte);

            var config = CargarOCrearConfig();
            var escena = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            CrearPiso();
            CrearConos();
            var kart = CrearKart(config);
            ConfigurarCamaraYLuz(kart.transform);

            var sistema = new GameObject("Sistema");
            sistema.AddComponent<ContadorFPS>();
            var hud = sistema.AddComponent<HudDepuracion>();
            hud.kart = kart.GetComponent<ControladorKart>();
            sistema.AddComponent<ControlesTactiles>();

            EditorSceneManager.SaveScene(escena, RutaEscena);
            AgregarAlBuild(RutaEscena);
            AssetDatabase.SaveAssets();
            Selection.activeGameObject = kart;
            Debug.Log("Taller a Pista: escena PruebaKart creada. Dale Play.");
        }

        [MenuItem("Taller a Pista/Seleccionar config del kart", priority = 2)]
        public static void SeleccionarConfig()
        {
            AsegurarCarpeta(Raiz + "/Settings");
            var config = CargarOCrearConfig();
            Selection.activeObject = config;
            EditorGUIUtility.PingObject(config);
        }

        // ───────────────────────── Escena ─────────────────────────

        static void CrearPiso()
        {
            var piso = GameObject.CreatePrimitive(PrimitiveType.Plane);
            piso.name = "Piso";
            piso.transform.localScale = new Vector3(30f, 1f, 30f); // 300 × 300 m
            piso.isStatic = true;

            var mat = ObtenerMaterial("Piso", Color.white, 0.25f);
            var grilla = CrearGrilla();
            if (grilla != null)
            {
                mat.mainTexture = grilla;
                mat.mainTextureScale = new Vector2(37.5f, 37.5f); // cuadros de 4 m
            }
            piso.GetComponent<MeshRenderer>().sharedMaterial = mat;
        }

        static void CrearConos()
        {
            var padre = new GameObject("Conos").transform;
            var mat = ObtenerMaterial("Cono", new Color(1f, 0.45f, 0.05f), 0.4f);

            // Slalom recto adelante del kart
            for (int i = 0; i < 10; i++) Cono(padre, mat, new Vector3(0f, 0f, 25f + i * 9f));

            // Círculo para probar agarre y derrape (radio 14 m)
            Vector3 centro = new Vector3(45f, 0f, 60f);
            for (int i = 0; i < 18; i++)
            {
                float a = i * 20f * Mathf.Deg2Rad;
                Cono(padre, mat, centro + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * 14f);
            }

            // Calle recta para probar frenadas
            for (int i = 0; i < 11; i++)
            {
                Cono(padre, mat, new Vector3(-44f, 0f, i * 20f));
                Cono(padre, mat, new Vector3(-36f, 0f, i * 20f));
            }
        }

        static void Cono(Transform padre, Material mat, Vector3 pos)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = "Cono";
            go.transform.SetParent(padre, false);
            go.transform.localScale = new Vector3(0.3f, 0.25f, 0.3f);
            go.transform.position = pos + Vector3.up * 0.25f;
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            var rb = go.AddComponent<Rigidbody>();
            rb.mass = 1.5f;
        }

        static GameObject CrearKart(ConfigKart config)
        {
            var kart = new GameObject("Kart");
            kart.transform.position = new Vector3(0f, 0.25f, 0f);

            var rb = kart.AddComponent<Rigidbody>();
            rb.mass = config.masa;
            rb.interpolation = RigidbodyInterpolation.Interpolate;

            // Caja de choque del chasis (queda 6 cm sobre el piso; las ruedas son rayos).
            var col = kart.AddComponent<BoxCollider>();
            col.center = new Vector3(0f, 0.19f, 0f);
            col.size = new Vector3(1.25f, 0.26f, 1.75f);

            var ctrl = kart.AddComponent<ControladorKart>(); // agrega EntradaKart solo
            ctrl.config = config;

            var mCuerpo = ObtenerMaterial("KartCarroceria", new Color(1f, 0.35f, 0.1f), 0.6f);
            var mChasis = ObtenerMaterial("KartChasis", new Color(0.25f, 0.26f, 0.28f), 0.55f, 0.85f);
            var mAsiento = ObtenerMaterial("KartAsiento", new Color(0.06f, 0.06f, 0.07f), 0.3f);
            var mMotor = ObtenerMaterial("KartMotor", new Color(0.7f, 0.72f, 0.75f), 0.7f, 1f);
            var mGoma = ObtenerMaterial("Goma", new Color(0.05f, 0.05f, 0.055f), 0.15f);
            var mLlanta = ObtenerMaterial("Llanta", new Color(0.85f, 0.85f, 0.88f), 0.75f, 1f);
            var mPiloto = ObtenerMaterial("Piloto", new Color(0.1f, 0.3f, 0.9f), 0.35f);
            var mCasco = ObtenerMaterial("Casco", new Color(0.95f, 0.95f, 0.9f), 0.85f);

            var c = new GameObject("Carroceria").transform;
            c.SetParent(kart.transform, false);
            Pieza(PrimitiveType.Cube, "Chasis", c, new Vector3(0f, 0.07f, 0f), new Vector3(0.95f, 0.04f, 1.6f), mChasis);
            Pieza(PrimitiveType.Cube, "PontonIzq", c, new Vector3(-0.52f, 0.14f, 0f), new Vector3(0.18f, 0.12f, 0.7f), mCuerpo);
            Pieza(PrimitiveType.Cube, "PontonDer", c, new Vector3(0.52f, 0.14f, 0f), new Vector3(0.18f, 0.12f, 0.7f), mCuerpo);
            Pieza(PrimitiveType.Cube, "Trompa", c, new Vector3(0f, 0.13f, 0.85f), new Vector3(0.9f, 0.14f, 0.3f), mCuerpo);
            Pieza(PrimitiveType.Cube, "ParagolpesTrasero", c, new Vector3(0f, 0.15f, -0.9f), new Vector3(1.1f, 0.08f, 0.12f), mChasis);
            Pieza(PrimitiveType.Cube, "Asiento", c, new Vector3(0f, 0.25f, -0.25f), new Vector3(0.42f, 0.35f, 0.4f), mAsiento);
            Pieza(PrimitiveType.Cube, "Motor", c, new Vector3(0.38f, 0.24f, -0.45f), new Vector3(0.25f, 0.25f, 0.3f), mMotor);
            var volante = Pieza(PrimitiveType.Cylinder, "Volante", c, new Vector3(0f, 0.46f, 0.22f), new Vector3(0.28f, 0.015f, 0.28f), mAsiento);
            volante.localRotation = Quaternion.Euler(-65f, 0f, 0f);
            Pieza(PrimitiveType.Capsule, "Piloto", c, new Vector3(0f, 0.58f, -0.25f), new Vector3(0.4f, 0.32f, 0.3f), mPiloto);
            Pieza(PrimitiveType.Sphere, "Casco", c, new Vector3(0f, 0.93f, -0.2f), new Vector3(0.27f, 0.27f, 0.29f), mCasco);

            // Ruedas: el objeto "Rueda_XX" es el punto de anclaje de la suspensión.
            CrearRueda(kart.transform, "Rueda_DI", new Vector3(-0.55f, 0.17f, 0.55f), true, 0.13f, 0.14f, config, mGoma, mLlanta);
            CrearRueda(kart.transform, "Rueda_DD", new Vector3(0.55f, 0.17f, 0.55f), true, 0.13f, 0.14f, config, mGoma, mLlanta);
            CrearRueda(kart.transform, "Rueda_TI", new Vector3(-0.6f, 0.17f, -0.5f), false, 0.14f, 0.2f, config, mGoma, mLlanta);
            CrearRueda(kart.transform, "Rueda_TD", new Vector3(0.6f, 0.17f, -0.5f), false, 0.14f, 0.2f, config, mGoma, mLlanta);

            return kart;
        }

        static void CrearRueda(Transform kart, string nombre, Vector3 pos, bool delantera, float radio, float ancho,
            ConfigKart config, Material goma, Material llanta)
        {
            var anclaje = new GameObject(nombre).transform;
            anclaje.SetParent(kart, false);
            anclaje.localPosition = pos;

            var rueda = anclaje.gameObject.AddComponent<RuedaKart>();
            rueda.delantera = delantera;
            rueda.radio = radio;

            var visual = new GameObject("Visual").transform;
            visual.SetParent(anclaje, false);
            visual.localPosition = new Vector3(0f, -config.recorrido, 0f);
            rueda.visual = visual;

            float lado = pos.x < 0f ? -1f : 1f;
            var g = Pieza(PrimitiveType.Cylinder, "Goma", visual, Vector3.zero,
                new Vector3(radio * 2f, ancho * 0.5f, radio * 2f), goma);
            g.localRotation = Quaternion.Euler(0f, 0f, 90f);
            var l = Pieza(PrimitiveType.Cylinder, "Llanta", visual, new Vector3(lado * 0.01f, 0f, 0f),
                new Vector3(radio * 1.3f, ancho * 0.5f + 0.004f, radio * 1.3f), llanta);
            l.localRotation = Quaternion.Euler(0f, 0f, 90f);
            // Barra oscura sobre la llanta para ver que la rueda gira.
            Pieza(PrimitiveType.Cube, "Rayo", visual, new Vector3(lado * 0.012f, 0f, 0f),
                new Vector3(ancho + 0.03f, 0.025f, radio * 1.25f), goma);
        }

        static void ConfigurarCamaraYLuz(Transform kart)
        {
            var cam = Object.FindAnyObjectByType<Camera>();
            if (cam != null)
            {
                cam.transform.position = kart.position + new Vector3(0f, 1.3f, -3.4f);
                cam.farClipPlane = 600f;
                var seguimiento = cam.gameObject.AddComponent<CamaraSeguimiento>();
                seguimiento.objetivo = kart;
            }

            var luz = Object.FindAnyObjectByType<Light>();
            if (luz != null)
            {
                luz.transform.rotation = Quaternion.Euler(45f, -35f, 0f);
                luz.shadows = LightShadows.Soft;
            }
        }

        // ───────────────────────── Utilidades ─────────────────────────

        static Transform Pieza(PrimitiveType tipo, string nombre, Transform padre, Vector3 pos, Vector3 escala, Material mat)
        {
            var go = GameObject.CreatePrimitive(tipo);
            go.name = nombre;
            Object.DestroyImmediate(go.GetComponent<Collider>()); // solo visual
            go.transform.SetParent(padre, false);
            go.transform.localPosition = pos;
            go.transform.localScale = escala;
            go.GetComponent<MeshRenderer>().sharedMaterial = mat;
            return go.transform;
        }

        static ConfigKart CargarOCrearConfig()
        {
            var c = AssetDatabase.LoadAssetAtPath<ConfigKart>(RutaConfig);
            if (c != null) return c;
            c = ScriptableObject.CreateInstance<ConfigKart>();
            AssetDatabase.CreateAsset(c, RutaConfig);
            return c;
        }

        static Material ObtenerMaterial(string nombre, Color color, float suavidad, float metalico = 0f)
        {
            string ruta = $"{CarpetaMateriales}/{nombre}.mat";
            var m = AssetDatabase.LoadAssetAtPath<Material>(ruta);
            if (m == null)
            {
                var shader = Shader.Find("Universal Render Pipeline/Lit");
                if (shader == null)
                {
                    Debug.LogWarning("No encontré el shader 'Universal Render Pipeline/Lit'. ¿El proyecto se creó con la plantilla Universal 3D?");
                    shader = Shader.Find("Standard");
                }
                m = new Material(shader);
                AssetDatabase.CreateAsset(m, ruta);
            }
            m.color = color;
            if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", suavidad);
            if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", suavidad);
            if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metalico);
            m.enableInstancing = true;
            EditorUtility.SetDirty(m);
            return m;
        }

        static Texture2D CrearGrilla()
        {
            string ruta = CarpetaArte + "/Grilla.png";
            var existente = AssetDatabase.LoadAssetAtPath<Texture2D>(ruta);
            if (existente != null) return existente;

            const int n = 256, celda = 128, linea = 3;
            var tex = new Texture2D(n, n, TextureFormat.RGB24, false);
            var claro = new Color(0.42f, 0.43f, 0.45f);
            var oscuro = new Color(0.36f, 0.37f, 0.39f);
            var colorLinea = new Color(0.8f, 0.8f, 0.8f);
            for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                bool esLinea = (x % celda) < linea || (y % celda) < linea;
                bool par = ((x / celda) + (y / celda)) % 2 == 0;
                tex.SetPixel(x, y, esLinea ? colorLinea : (par ? claro : oscuro));
            }
            tex.Apply();
            File.WriteAllBytes(ruta, tex.EncodeToPNG());
            Object.DestroyImmediate(tex);

            AssetDatabase.ImportAsset(ruta);
            var importador = AssetImporter.GetAtPath(ruta) as TextureImporter;
            if (importador != null)
            {
                importador.wrapMode = TextureWrapMode.Repeat;
                importador.mipmapEnabled = true;
                importador.filterMode = FilterMode.Trilinear;
                importador.anisoLevel = 4;
                importador.SaveAndReimport();
            }
            return AssetDatabase.LoadAssetAtPath<Texture2D>(ruta);
        }

        static void AsegurarCarpeta(string ruta)
        {
            if (AssetDatabase.IsValidFolder(ruta)) return;
            string padre = Path.GetDirectoryName(ruta).Replace('\\', '/');
            AsegurarCarpeta(padre);
            AssetDatabase.CreateFolder(padre, Path.GetFileName(ruta));
        }

        static void AgregarAlBuild(string ruta)
        {
            var escenas = EditorBuildSettings.scenes.Where(s => s.path != ruta).ToList();
            escenas.Insert(0, new EditorBuildSettingsScene(ruta, true));
            EditorBuildSettings.scenes = escenas.ToArray();
        }
    }
}
