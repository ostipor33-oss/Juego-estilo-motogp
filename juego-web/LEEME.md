# Taller a Pista — versión jugable (web)

`taller-a-pista.html` es el juego completo de la v1. Se abre con doble clic y funciona sin
internet (three.js r128, licencia MIT, va incluido adentro).

- **Loop:** taller → contrarreloj de 3 vueltas → plata → reparar y mejorar → guardado automático.
- **Mejoras (4 niveles):** motor, gomas y frenos. Cada una cambia el manejo y se ve en el kart.
- **Desgaste:** cada carrera gasta las piezas; si no las reparás, el kart rinde menos.
- **Cámaras:** persecución o primera persona (tecla C, Select del gamepad o botón Cámara).
- **Controles:** teclado, gamepad y controles táctiles en celular.
- **Guardado:** en el navegador (localStorage) de cada dispositivo.

La física es la misma de `ControladorKart.cs` (Etapa 1 de Unity).
