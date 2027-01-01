# Vuelta al Mundo

Simulador 3D de parque de diversiones para el navegador: armás el parque y después te subís a los juegos en primera persona.
Es independiente del proyecto de Unity (`TallerAPista/`). Abrí `index.html`; no necesita compilación (hace falta internet para bajar Three.js y las fuentes).

| Archivo | Qué tiene |
|---|---|
| `js/motor.js` | Geometría combinada por lotes, luces, gente instanciada y sonido |
| `js/juegos.js` | Modelos y movimiento de juegos, puestos y adornos, con precios y emoción (`DEFS`) |
| `js/montania.js` | Rieles libres y loops a medida, física del tren y unión con la estación |
| `js/mundo.js` | Cielo, terreno, entrada, día y noche, calidad adaptable |
| `js/parque.js` | Construcción, visitantes, plata, objetivos, cámaras, interfaz y guardado |

**Controles de PC:** arrastrar mueve, clic derecho gira la cámara, rueda acerca. `R` gira lo que vas a poner, `Esc` cancela, `WASD` camina o maneja, `F` sube al juego cercano, `C` cambia la cámara arriba del juego.
**Táctil:** un dedo mueve, dos dedos acercan y giran.

El parque se guarda solo en ese navegador. Para llevarlo a otro equipo: Menú, Copiar código del parque.
