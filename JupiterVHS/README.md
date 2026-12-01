# Las Llaves de Júpiter

Shooter 3D en primera persona con look de VHS y cámara corporal (bodycam).
Es un solo archivo: abrí `index.html` en Chrome, Edge o Firefox (necesita internet para cargar Three.js y la fuente).

## Historia
1. **Cinemática:** la nave de carga *Calisto-9* va a Europa con 5 tripulantes. Suena una alarma, algo cambia el rumbo y la nave cae en Júpiter.
2. **Juego:** despertás en la bodega con la cámara del pecho. Las llaves negras entran por las grietas del casco.
   - **Principal:** prendé los 3 generadores (A, B y C) y encendé los motores desde el puente.
   - **Secundaria (opcional):** salí por la esclusa del este y arreglá la antena. Afuera tenés oxígeno limitado.
3. **Final:** la nave sale de Júpiter. El final cambia según si arreglaste la antena.

## Controles
| Acción | PC | Celular |
|---|---|---|
| Moverse | WASD | joystick izquierdo |
| Mirar | mouse (o flechas) | arrastrar en la mitad derecha |
| Disparar | clic | FUEGO |
| Recargar | R | R |
| Usar (mantener) | E | USAR |
| Correr | Shift | CORRER |
| Linterna | F | — |
| Plano de la nave | Tab o M | MAPA |
| Pausa | P (o Esc) | — |
| Saltar cinemática | Enter, Espacio o Esc | SALTAR |

## Cambiar a los tripulantes
Al principio del `<script>` está la lista `TRIPULACION`. Ahí cambiás cada `nombre` y `color`.
En `foto` va una imagen incrustada (`data:image/...`) que se pega en el visor del casco. Las URLs externas pueden no cargar por seguridad del navegador.
`JUGADOR` dice quién lleva la cámara (0 = el primero de la lista).
