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

            if (Application.isMobilePlatform)
            {
                // Android arranca en 30 FPS si no se le pide otra cosa.
                QualitySettings.vSyncCount = 0;
                Application.targetFrameRate = 60;
                Screen.sleepTimeout = SleepTimeout.NeverSleep;
            }
            else
            {
                QualitySettings.vSyncCount = 1;
                Application.targetFrameRate = -1;
            }
        }
    }
}
