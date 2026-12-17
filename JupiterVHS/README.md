# Las Llaves de Júpiter

Shooter y supervivencia en 3D, en primera persona, con look de VHS y cámara corporal (bodycam).
Es un solo archivo: abrí `index.html` en Chrome, Edge o Firefox (necesita internet para cargar Three.js y la fuente).

## Historia
1. **Cinemática:** la nave *Calisto-9* va a Europa con 5 tripulantes. Joe, con el cerebro lavado, cambia el rumbo a Júpiter, bloquea los controles y la nave cae.
2. **Juego:** los cinco sobreviven al choque y siguen juntos. Al rato entran las llaves doradas por las grietas del casco.
3. **Pelea final:** al prender la baliza viene una nave de rescate, pero hay que aguantar 1:30 contra una horda. Ahí sí se puede morir: si agarran a alguien y nadie lo levanta en 15 segundos, muere de verdad.

## Los 7 finales
Dependen de quién sobrevive la pelea final. Mientras más del grupo tenga armas, más chances de que vuelvan todos.
| Final | Cómo se llega |
|---|---|
| Volvieron todos (feliz) | Sobreviven los cinco. |
| Joe volvió a ser Joe (feliz) | Las llaves controlaron a Joe, lo bajaron sin matarlo y sobrevivieron los cinco. |
| Volvieron X de 5 (agridulce) | Sobreviven algunos. |
| Joe se sacrificó (agridulce) | Solo quedan Case Oh y Joe: Joe vuelve en sí, se queda con las llaves y Case escapa a la órbita. |
| Se llevaron a Joe (malo) | Joe sigue controlado cuando llega el rescate. |
| Volviste solo (malo) | Sos el único que sobrevive. |
| Nadie volvió (malo) | Te matan en la pelea final. |

**Joe controlado:** si Joe tiene un arma en la pelea final, hay chances de que las llaves lo controlen y empiece a dispararle al grupo. Bajalo sin matarlo y después levantalo.
**Minigun:** si jugás con Case Oh y matás 10 llaves antes de la pelea final, la arrancás con una minigun.
Al terminar podés reintentar solo la pelea final. El juego recuerda cuántos finales descubriste.

## Personajes y roles (elegís con quién jugar)
| Personaje | Rol | Qué hace |
|---|---|---|
| Darren Watkins Jr. | Mecánico | Arregla un 50% más rápido. |
| Case Oh | Tirador | Empieza con el fusil de asalto. Si no lo manejás vos, dispara solo y acompaña al grupo. |
| Forrest Waldron | Técnico | En el reactor y la baliza, la zona verde es más ancha. |
| Joseph J. Bartolozzi | Navegante | Le lavaron el cerebro (sin querer): cada reparación tiene **15% de chances** de que la desarregle. |
| Mateo O. Algo | Médico | Cura al grupo de a poco y levanta rápido a los que agarran. |

El grupo tiene una misión entre todos y va solo a la tarea que toca; no te sigue todo el tiempo. Si te quedás muy atrás, frenan y te esperan (antes si tenés arma, porque cuentan con vos para cubrirlos).
Sin arma, el clic es un **empujón** que aleja y frena a las llaves. Si agarran a alguien, mantené E al lado para levantarlo.

## Tipos de llave
Cuanto más rápida, menos vida. Cada una tiene su color de contorno y una barra de vida cuando la lastimás.
Son llaves doradas como las del meme del 2011 Jupiter incident: cabeza redonda con un agujerito arriba y la cara en el medio. Cuando falla la imagen VHS, la cara se pierde un instante.
| Llave | Vida | Velocidad | Notas |
|---|---|---|---|
| Normal | 4 | media | blanca |
| Rápida | 2 | muy rápida | roja, chica |
| Grande | 12 | lenta | violeta, pega fuerte |
| Gigante | 30 | muy lenta | dorada, solo afuera |
| Mini | 1 | rápida | verde, las fabrica la llave madre |
| **Llave madre** | 220 | no se mueve | roja enorme: fabrica mini llaves cuando hay alguien cerca. Barra de vida arriba de la pantalla. Hay una en la superficie y al romperla tira botiquines y balas. |

**Cosas que tiran:** las llaves normales, grandes y gigantes a veces tiran dientes desde lejos (antes titilan para avisar). La llave madre lanza llaves bomba en arco: un círculo rojo en el piso marca dónde van a caer, explotan y a veces largan una mini llave.
En la pelea final y en el modo infinito las llaves pegan más fuerte, Mateo cura y levanta más lento, y si una llave está encima de alguien caído lo remata más rápido.

## Modo infinito
En el menú, **∞ MODO INFINITO**: elegís personaje y arrancás en la superficie con el grupo (si no sos Case Oh, con una pistola).
Las llaves vienen por rondas y cada ronda trae más y más difíciles (rápidas desde la ronda 2, grandes desde la 3, gigantes desde la 5, y una llave madre cada 5 rondas).
- **+100 puntos** por cada ronda superada y **+5 puntos** por cada llave.
- Entre rondas se levantan los compañeros caídos y vuelven balas y algunas armas.
- Si agarran a un compañero y nadie lo levanta en 15 segundos, muere. Si te matan a vos, se termina.
- El récord queda guardado en el navegador.

## Armas
Hay armas tiradas por la nave y la superficie (en el plano aparecen como triángulos amarillos):
- **Pistola** (12 balas): en el puente y en ingeniería.
- **Escopeta** (6 cartuchos, mata de cerca): en la sala este y en la superficie.
- **Fusil de asalto** (30 balas, ráfaga): en la superficie.
- Hay más pistolas, escopetas y fusiles repartidos por la superficie.

Si agarrás un arma mejor que la tuya, la vieja se la das al compañero desarmado más cercano. Si ya tenés una mejor, el arma nueva va para ese compañero, que empieza a disparar solo.

## Objetivos
1. Arreglar los generadores A y B (mantener E con el grupo).
2. Arreglar el reactor: minijuego de habilidad, apretá E cuando la aguja pasa por lo verde.
3. Bajar por la rampa de carga a la **superficie de Júpiter** (es enorme y está llena de llaves), cruzarla y prender la baliza (otro minijuego).
4. Aguantar la pelea final hasta que llegue el rescate.
5. Opcional: arreglar la antena de afuera (oxígeno limitado). Cuando abrís la esclusa, el grupo entero va con vos a hacerla y después vuelven a la misión principal.

## Astronautas
Los cinco usan el modelo de astronauta `spaceman` (achicado de 40.000 a 9.000 triángulos para que ande en el celu) con la textura pasada a traje blanco estilo NASA, con piezas grises. Cada uno lleva su cara en el visor y un brazalete de su color en los dos brazos. Los brazos y piernas se mueven con el esqueleto del modelo: caminan, reparan, apuntan, se sientan en el puente y caen al piso.

## Sonido
Cuando una llave se te acerca suena su voz: se oye desde unos 90 m, bajito y apagado de lejos y fuerte y claro de cerca, del lado donde viene. Cada vez dice algo distinto: a veces solo «keys», «keys keys», «o algo», y a veces la frase entera, con el tono un poco cambiado, para que no se repita siempre igual. Las grandes y gigantes suenan más graves, y las rápidas y mini, más agudas. Con auriculares se nota de qué lado vienen.

## Modo celular
Se activa solo al tocar la pantalla:
- Menos cosas tapando la vista: arriba solo el objetivo en una línea, la tripulación y el minimapa chiquitos; abajo, en una línea, la vida y las balas. Menos ojo de pez y menos oscuro en los bordes, y el arma un poco más abajo.
- Botones transparentes y el joystick aparece donde apoyás el dedo en la mitad izquierda.
- Botón ❚❚ de pausa con: sensibilidad de la cámara (− / +), pantalla completa (intenta poner el celu acostado) y ayuda para apuntar (los tiros se corren un poco hacia la llave más cercana a la mira). Se guarda para la próxima vez.

## Pantalla
- **Minimapa** arriba a la derecha: gira con vos (adelante es arriba). Verde: la nave; marrón: afuera; puntos rojos: llaves; círculos rojos: dónde caen las bombas; amarillo: armas y la antena; blanco: botiquines; los compañeros con su color. Tocándolo (o con Tab) se abre el plano grande.
- **Botiquines:** hay pocos, pero te curan al 100%.

## Controles
| Acción | PC | Celular |
|---|---|---|
| Moverse | WASD | joystick (tocá en la mitad izquierda) |
| Mirar | mouse (o flechas) | arrastrar en la mitad derecha, o deslizar el dedo mientras apretás FUEGO |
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
