using UnityEngine;

namespace TallerAPista.Nucleo
{
    /// <summary>
    /// Se ejecuta solo, antes de cargar la primera escena. No hay que ponerlo en ningún objeto.
    /// </summary>
    public static class Arranque
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        static void Inicializar()
        {
            // Física a 100 Hz: el kart se siente más preciso que con los 50 Hz por defecto.
            Time.fixedDeltaTime = 1f / 100f;

            // PC: sincronía vertical (sin tearing). Con un monitor de 60 Hz queda clavado en 60 FPS;
            // con uno de 144 Hz va a 144 si la placa da. Si hay caídas, el contador de FPS lo muestra.
            QualitySettings.vSyncCount = 1;
            Application.targetFrameRate = -1;
        }
    }
}
