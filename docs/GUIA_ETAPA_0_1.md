# Guía — Etapa 0 (proyecto base) y Etapa 1 (probar el manejo)

Tiempo estimado: 30–45 min (la mayor parte es esperar instalaciones).

---

## Etapa 0 — Proyecto de Unity para PC

### 0.1 Instalar
1. **Unity Hub** (unity.com/download).
2. En Unity Hub → **Installs → Install Editor** → la versión **Unity 6 LTS** más nueva (6000.x).
   En los módulos tildá **Microsoft Visual Studio Community** (si no lo tenés). No hace falta Android.
3. **GitHub Desktop** (desktop.github.com), con tu cuenta.

### 0.2 Bajar el repo
GitHub Desktop → **File → Clone repository** → `Juego-estilo-motogp` → elegí una carpeta corta,
por ejemplo `C:\Juegos\`. Después cambiá a la rama `ccr-8292fc0d-grfnxw`
(arriba, en **Current branch**).

Adentro vas a ver la carpeta `TallerAPista\Assets\_Project\Scripts` con el código.
Todavía **no** es un proyecto de Unity completo: le faltan `Packages` y `ProjectSettings`.

### 0.3 Crear el proyecto (con un truco)
Unity Hub no deja crear un proyecto en una carpeta que ya existe, así que lo creamos
afuera y lo copiamos:

1. Unity Hub → **Projects → New project** → plantilla **Universal 3D** (dice *URP*).
2. Nombre: `TallerAPista`. Ubicación: **otra carpeta**, por ejemplo `C:\Temp\`. → **Create project**.
3. Cuando termine de abrir, **cerrá Unity**.
4. Copiá **todo** lo que hay en `C:\Temp\TallerAPista\` (las carpetas `Assets`, `Packages`,
   `ProjectSettings` y las demás) y pegalo en `C:\Juegos\Juego-estilo-motogp\TallerAPista\`.
   Si Windows pregunta por la carpeta `Assets`, decí que sí a **combinar**.
5. Unity Hub → **Projects → Add → Add project from disk** → elegí
   `C:\Juegos\Juego-estilo-motogp\TallerAPista`. Abrilo.
6. Ya podés borrar `C:\Temp\TallerAPista`.

### 0.4 Ajustes del proyecto (una sola vez)
En Unity, menú **Edit → Project Settings**:

| Dónde | Qué poner |
|---|---|
| **Player → Other Settings → Active Input Handling** | `Input System Package (New)` o `Both`. Si estaba en *Old*, cambialo: Unity se reinicia. |
| **Quality** | En la tabla de arriba, en la columna de Windows (ícono de PC), hacé clic en la flechita y elegí **PC** como nivel por defecto. Después hacé clic en la fila **PC** para que quede seleccionado. |
| **Editor → Asset Serialization → Mode** | `Force Text` (ya viene así; solo verificá). |

Opcional: borrá la carpeta `Assets/TutorialInfo` y el archivo `Assets/Readme` (son de la plantilla).

### 0.5 Primer commit del proyecto
En GitHub Desktop vas a ver muchos archivos nuevos (`Packages`, `ProjectSettings`, archivos `.meta`).
**Todos van.** La carpeta `Library` no aparece porque el `.gitignore` la excluye (está bien:
Unity la regenera sola).

Resumen: `Etapa 0: proyecto Unity 6 URP` → **Commit** → **Push origin**.

---

## Etapa 1 — Probar el manejo

### 1.1 Armar la escena
Arriba en Unity apareció el menú **Taller a Pista**. → **Crear escena de prueba del kart**.
Se crea `Assets/_Project/Scenes/PruebaKart.unity` con un piso de grilla, conos y un kart
provisorio hecho con cubos (el lindo viene en la Etapa 5). Dale **Play**.

> Si en la consola (abajo) hay errores rojos **antes** de darle Play, copiámelos tal cual.

### 1.2 Qué probar (5 minutos)
- **Recta y frenada**: la calle de conos de la izquierda. Acelerá a fondo y frená. ¿Frena
  derecho? ¿Se siente que el kart “se tira de trompa” (en el panel F1 suben las barras delanteras)?
- **Círculo de conos** (a la derecha, adelante): dale vueltas cada vez más rápido. Tiene que
  empezar a irse de trompa o de cola de forma **progresiva**, no de golpe.
- **Derrape**: entrando a una curva, mantené **Espacio** (o RB) y dosificá acelerador y volante.
  Tiene que poder sostenerse y corregirse, no hacer trompo solo.
- **Slalom** (conos de adelante): cambios de dirección rápidos.
- **Gamepad**: si tenés uno, repetí con gatillos y stick.
- **FPS**: el número de arriba a la derecha tiene que estar verde (58 o más).

### 1.3 Ajustar si no te gusta
Menú **Taller a Pista → Seleccionar config del kart**. En el Inspector aparecen todos los
números con explicación (pasá el mouse por encima). Se pueden cambiar **en Play** y
**quedan guardados** al salir.

Atajos de qué tocar:

| Sensación | Probá |
|---|---|
| Muy nervioso, gira de más | bajar `Angulo Direccion Rapido` o subir `Escala Inercia` |
| Resbala mucho | subir `Agarre` |
| Se va de cola muy fácil | subir `Agarre Relativo Trasero` |
| No dobla (se va de trompa) | bajar `Agarre Relativo Trasero` |
| El derrape es muy corto | bajar `Agarre Trasero Derrape` |
| Hace trompo en el derrape | subir `Asistencia Contravolanteo` |
| Lento | subir `Fuerza Motor` / `Velocidad Maxima` |

### 1.4 Contame
1. ¿Aparecieron errores? (copialos)
2. ¿Cuántos FPS te marca?
3. En una frase: ¿cómo se siente? (pesado / liviano, resbaloso / pegado, derrape fácil / difícil)
4. Si tocaste números, cuáles.

Y hacé commit: `Etapa 1: escena de prueba` → **Commit** → **Push origin**.
Con eso arrancamos la **Etapa 2: cámara y sensación de velocidad**.
