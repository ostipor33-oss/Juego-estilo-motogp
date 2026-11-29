# Plan por etapas — Taller a Pista v1

**Alcance v1:** 1 kart, 1 pista, contrarreloj, taller con 3 mejoras (motor, gomas, frenos) + reparación, guardado.
**Plataforma:** PC Windows, teclado y gamepad. Equipo de referencia: RTX 4060 Ti, Ryzen 7 5700G, 16 GB.
**Motor:** Unity 6 (LTS) + URP, C#.
**Después de v1:** mejora de chasis (4.ª mejora), más pistas, rivales.

## Regla de oro
Cada mejora se tiene que **sentir** (cambia números del manejo) y **ver** (cambia piezas del kart).
Ejemplo: gomas viejas = resbalan y se ven gastadas y opacas; gomas nuevas = agarran y brillan.

## Dirección visual
Semirrealista estilizado: formas un poco exageradas, colores vivos y saturados, materiales PBR
limpios (pocos detalles de mugre salvo en el kart destartalado), luz de tarde cálida con cielo
HDRI, posprocesado moderado. Referencia de “sensación”: maqueta muy bien iluminada, no foto.

## Presupuesto de rendimiento (PC, 60 FPS = 16,6 ms por cuadro)
Objetivo: **60 FPS estables a 1440p** en la RTX 4060 Ti (a 1080p tiene que sobrar margen).

| Recurso | Objetivo |
|---|---|
| Tiempo de GPU | ≤ 11 ms (deja margen para picos) |
| Tiempo de CPU (física + scripts + render) | ≤ 8 ms |
| Ruta de render | Forward+ (URP) |
| Iluminación | 1 luz direccional en tiempo real + GI horneada (Adaptive Probe Volumes) + reflection probes |
| Sombras | suaves, 4 cascadas, ~150 m, mapa 4096 |
| Posprocesado | tonemapping ACES, ajuste de color, bloom moderado, viñeta leve, SSAO, motion blur muy leve solo a alta velocidad. Profundidad de campo solo en el taller |
| Antialiasing | MSAA 4x (bordes nítidos en el kart) |
| Batches / SetPass | SRP Batcher activo; < 1500 batches |
| Triángulos en pantalla | < 3 M |
| Texturas | máx. 2048 (4096 solo si hace falta en el kart) |
| Partículas | Particle System (humo, chispas, polvo), con límite de cantidad |

## Etapas
| # | Etapa | Estado |
|---|---|---|
| 0 | Proyecto base: Unity 6 + URP para PC, Git funcionando | **ahora** (lo hacés vos, ver [GUIA_ETAPA_0_1.md](GUIA_ETAPA_0_1.md)) |
| 1 | Física del kart (ruedas por raycast, agarre, transferencia de carga, derrape) + teclado y gamepad + contador de FPS | código listo, **a probar** |
| 2 | Cámara y sensación de velocidad (FOV, sacudida, inclinación, mirada al derrape) | — |
| 3 | Pista y contrarreloj (trazado, checkpoints, cronómetro, mejor vuelta, HUD) | — |
| 4 | Pasada visual (HDRI, luz, PBR, posproceso, humo, chispas, marcas de goma) | — |
| 5 | Kart modular final + estado “destartalado ↔ impecable” | — |
| 6 | Taller y economía (plata, desgaste, reparación, 3 mejoras visibles y sentidas) | — |
| 7 | Guardado (JSON en la carpeta del usuario) | — |
| 8 | Audio, menús, optimización final y build de Windows | — |

Una etapa no empieza hasta que la anterior está probada en tu PC.

## Controles
| Acción | Teclado | Gamepad (Xbox / PlayStation) |
|---|---|---|
| Acelerar | W / ↑ | RT / R2 (o A / Cruz) |
| Frenar / marcha atrás | S / ↓ | LT / L2 (o X / Cuadrado) |
| Doblar | A D / ← → | stick izquierdo |
| Derrape | Espacio | RB / R1 (o B / Círculo) |
| Reiniciar kart | R | Y / Triángulo o Select |
| Mostrar/ocultar datos | F1 | — |
