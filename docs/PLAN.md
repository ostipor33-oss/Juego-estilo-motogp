# Plan por etapas — Taller a Pista v1

Alcance v1: 1 kart, 1 pista, contrarreloj, taller con 3 mejoras (motor, gomas, frenos), guardado.
Plataforma principal: **Android (Galaxy A35 5G)**. Secundaria: **PC (RTX 4060 Ti)**.

## Presupuesto de rendimiento (celular, 60 FPS = 16,6 ms por cuadro)
| Recurso | Objetivo en el A35 |
|---|---|
| Resolución interna | ~70–80 % de la pantalla (render scale) |
| Draw calls (batches) | < 150 |
| Triángulos en pantalla | < 250 k |
| Iluminación | horneada (lightmaps + light probes) + 1 luz direccional |
| Sombras en tiempo real | 1 cascada, distancia corta (~40 m), solo el kart |
| Posprocesado | tonemapping, ajuste de color, bloom liviano, viñeta. Sin SSAO, sin motion blur, sin profundidad de campo |
| Antialiasing | MSAA 2x |
| Texturas | ASTC, máx. 1024 px (2048 solo en el kart) |
| Partículas | pocas, sin transparencias apiladas grandes |

En PC se usa otro perfil de calidad: render scale 100 %, sombras más largas, SSAO, más partículas.

## Etapas
| # | Etapa | Estado |
|---|---|---|
| 0 | Proyecto base: Unity 6 + URP, Android, Git, build de prueba al celular | en curso (lo hace el usuario) |
| 1 | Física del kart (ruedas por raycast, agarre, transferencia de carga, derrape) + controles táctiles, teclado y gamepad + contador de FPS | código listo, a probar |
| 2 | Cámara y sensación de velocidad | — |
| 3 | Pista y contrarreloj (checkpoints, cronómetro, HUD) | — |
| 4 | Pasada visual (iluminación horneada, PBR, posproceso, humo, chispas, marcas de goma) | — |
| 5 | Kart modular final + estado "destartalado ↔ impecable" | — |
| 6 | Taller y economía (plata, desgaste, reparación, 3 mejoras visibles y sentidas) | — |
| 7 | Guardado (JSON) | — |
| 8 | Audio, menús, optimización final y builds Android + PC | — |

## Controles (Etapa 1, provisorios)
| Acción | Teclado | Gamepad (Xbox / PlayStation) | Celular |
|---|---|---|---|
| Acelerar | W / ↑ | RT / R2 (o A / Cruz) | botón ACELERAR |
| Frenar / marcha atrás | S / ↓ | LT / L2 (o X / Cuadrado) | botón FRENO |
| Doblar | A D / ← → | stick izquierdo | botones < > o inclinación |
| Derrape | Espacio | RB / R1 (o B / Círculo) | botón DERRAPE |
| Reiniciar kart | R | Y / Triángulo o Select | botón Reiniciar |
| Mostrar/ocultar datos | F1 | — | — |
