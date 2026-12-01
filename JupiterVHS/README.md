# Las Llaves de Júpiter

Shooter y supervivencia en 3D, en primera persona, con look de VHS y cámara corporal (bodycam).
Es un solo archivo: abrí `index.html` en Chrome, Edge o Firefox (necesita internet para cargar Three.js y la fuente).

## Historia
1. **Cinemática:** la nave *Calisto-9* va a Europa con 5 tripulantes. Joe, con el cerebro lavado, cambia el rumbo a Júpiter, bloquea los controles y la nave cae.
2. **Juego:** los cinco sobreviven al choque y siguen juntos. Al rato entran las llaves negras por las grietas del casco.
3. **Final:** no hay salida. Prenden la baliza en la superficie, Joe se escapa solo en la cápsula de escape a la órbita y las llaves rodean al grupo.

## Personajes y roles (elegís con quién jugar)
| Personaje | Rol | Qué hace |
|---|---|---|
| Darren Watkins Jr. | Mecánico | Arregla un 50% más rápido. |
| Case Oh | Tirador | El **único con arma**: fusil de asalto de 30 balas. Si no lo manejás vos, dispara solo. |
| Forrest Waldron | Técnico | En el reactor y la baliza, la zona verde es más ancha. |
| Joseph J. Bartolozzi | Navegante | Le lavaron el cerebro: cada reparación tiene **15% de chances** de que la desarregle. |
| Mateo O. Algo | Médico | Cura al grupo de a poco y levanta rápido a los que agarran. |

Los demás te siguen y arreglan con vos. Si sos Case Oh, ellos van solos a la tarea que sigue y vos los cuidás.
Sin arma, el clic es un **empujón** que aleja y frena a las llaves. Si agarran a alguien, mantené E al lado para levantarlo.

## Objetivos
1. Arreglar los generadores A y B (mantener E con el grupo).
2. Arreglar el reactor: minijuego de habilidad, apretá E cuando la aguja pasa por lo verde.
3. Bajar por la rampa de carga a la **superficie de Júpiter** y prender la baliza (otro minijuego, con oleada de llaves).
4. Opcional: salir por la esclusa a la pasarela y arreglar la antena (oxígeno limitado).

## Controles
| Acción | PC | Celular |
|---|---|---|
| Moverse | WASD | joystick (tocá en la mitad izquierda) |
| Mirar | mouse (o flechas) | arrastrar en la mitad derecha |
| Disparar / empujar | clic (mantener para ráfaga) | FUEGO / EMPUJAR |
| Recargar | R | R |
| Arreglar / usar | E (o Espacio) | USAR |
| Correr | Shift | CORRER |
| Linterna | F | — |
| Plano de la nave | Tab o M | MAPA |
| Pausa | P (o Esc) | — |
| Saltar cinemática | Enter, Espacio o Esc | SALTAR |

## Cambiar cosas
Al principio del `<script>` está la lista `TRIPULACION` (nombre, rol, color, foto, quién está armado y quién es el traidor)
y `SABOTAJE` (la chance de que Joe desarregle, 0.15 = 15%).
