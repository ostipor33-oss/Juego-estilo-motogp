---
name: polyhaven
description: Busca y descarga assets CC0 de Poly Haven (HDRIs, texturas PBR y modelos 3D) para el proyecto Unity TallerAPista (los anota en ASSETS.md) o para artefactos de Claude / páginas three.js (formatos que el visor de artefactos acepta). Usala cuando el usuario pida un cielo/HDRI, una textura (asfalto, pasto, tierra, cordón, concreto…) o un modelo 3D, para Unity o para un artefacto/juego web, o diga "polyhaven" / "poly haven".
---

# Poly Haven → TallerAPista y artefactos de Claude

Dos destinos:
- **Unity** (por defecto): baja al proyecto y anota en `ASSETS.md`. Ver "Pasos" y "Unity" abajo.
- **Artefactos de Claude** (juegos o escenas 3D web con three.js): `bajar <id> --web <carpeta>`.
  Ver la sección "Artefactos de Claude".

Poly Haven (https://polyhaven.com) es una fuente aprobada en `ASSETS.md`: todo es **CC0**.
La API pública (`https://api.polyhaven.com`) no necesita clave.

Todo se hace con el script `scripts/polyhaven.py` (Python 3, solo librería estándar;
Pillow es opcional: genera el mapa Metallic/Smoothness de Unity y convierte HDRIs a JPG en modo web). Correlo desde la raíz del repo:

```bash
S=.claude/skills/polyhaven/scripts/polyhaven.py
python3 $S categorias textures                     # categorías y cantidad
python3 $S buscar textures --categoria road         # por categoría
python3 $S buscar hdris --texto "sunny clear"       # por texto (nombre, tags, categorías)
python3 $S info asphalt_02                          # detalles y autores
python3 $S bajar asphalt_02 --res 1k --uso "Pista: superficie"
```

## Pasos

1. **Buscar**: usá `buscar` y mostrale al usuario 3–5 candidatos con su página
   `https://polyhaven.com/a/<id>` para que mire la vista previa. No bajes nada sin que elija.
2. **Bajar**: `bajar <id>`. Resolución por defecto **1k** (el juego apunta también a celular).
   Subí a 2k solo si el usuario lo pide o es algo que se ve muy de cerca. Evitá 4k/8k: pesan mucho en git.
3. El script deja todo en `TallerAPista/Assets/_Project/Art/{HDRIs|Textures|Models}/<id>/`
   y **agrega la fila en `ASSETS.md`** (regla del proyecto). Pasá `--uso` con dónde se va a usar;
   si no se sabe, queda "(pendiente)" y hay que completarlo después.
4. Explicá los pasos en el editor de Unity (abajo), de a uno, y que lo pruebe antes de seguir.

## Qué baja y cómo se usa en Unity (URP)

**Textura** (`_diff`, `_nor_gl`, `_rough`, `_ao`, `_disp`, a veces `_metal`, y `_metsmooth` generado):
- Crear Material → shader *Universal Render Pipeline/Lit*.
- *Base Map* ← `_diff`.
- *Normal Map* ← `_nor_gl` (en el import, *Texture Type* = **Normal map**). Unity usa la convención
  OpenGL, por eso se baja `nor_gl` y no `nor_dx`.
- *Metallic Map* ← `_metsmooth` (RGB = metal, alfa = suavidad = 1 − rugosidad), *Source* = Metallic Alpha.
  En el import de esa textura destildar **sRGB**. Lo mismo para `_rough`, `_ao`, `_disp`.
- *Occlusion* ← `_ao`. `_disp` normalmente no hace falta en URP (es para teselado/parallax).
- Para que la textura se repita en la pista: *Tiling* del material (p. ej. 10, 10).

**HDRI** (`.hdr`):
- En el import: *Texture Shape* = **Cube**.
- Crear Material → shader *Skybox/Cubemap*, asignar el HDRI.
- *Window → Rendering → Lighting → Environment → Skybox Material* ← ese material.

**Modelo** (`.fbx` + carpeta `textures/`):
- Arrastrar el FBX a la escena. Si el material sale rosa/gris, en el import →
  *Materials → Extract Materials* y asignar las texturas de `textures/` como arriba.

## Artefactos de Claude (three.js)

Un artefacto **no puede cargar nada de polyhaven.com** (el visor bloquea imágenes y fetch de otros
sitios), así que los assets se publican como archivos del propio artefacto y se cargan por ruta relativa.
Además el servidor de artefactos solo sirve ciertos tipos (no `.hdr`, `.gltf`, `.bin`, `.glb`, `.exr`).
El modo `--web` ya convierte todo a tipos que se sirven:

| Tipo | Qué queda en `<carpeta>/<tipo>/<id>/` |
|---|---|
| Textura | `_diff` (color), `_nor_gl` (normal), `_arm` (R = AO, G = rugosidad, B = metal), todo JPG |
| Modelo | `<id>_<res>.gltf.json` (glTF con la geometría incrustada) + `textures/*.jpg` |
| HDRI | `<id>_<res>.jpg` equirectangular (convertido del HDR con tone mapping; necesita Pillow) |

y suma cada asset a `<carpeta>/creditos.json` (nombre, autores, link, CC0).

Pasos:
1. Trabajá en una carpeta propia del artefacto (p. ej. en el scratchpad), con su `index.html`.
2. `python3 .claude/skills/polyhaven/scripts/polyhaven.py bajar <id> --web <carpeta>` por cada asset
   (1k por defecto; el total de una publicación tiene que quedar por debajo de 64 MB).
3. Partí de **`plantilla-artefacto.html`** (al lado de este archivo): escena three.js 0.170 con cielo,
   piso con textura PBR, un modelo glTF, OrbitControls y créditos. Cambiá las rutas por las de tus assets.
4. Publicá con `publish_files`: `index.html`, `creditos.json` y **cada** archivo bajado, con su ruta
   relativa como `as` (p. ej. `models/wooden_crate_01/textures/wooden_crate_01_arm_1k.jpg`).

Detalles que la plantilla ya resuelve (no los saques):
- **El visor bloquea `fetch()` de URLs `data:`**, y GLTFLoader pide así la geometría incrustada. Por eso
  la plantilla usa un `LoadingManager` con `setURLModifier` que pasa cada `data:` a una URL `blob:`
  (esas sí se permiten). Sin eso el modelo no carga en el artefacto aunque funcione en un navegador común.
- Texturas de color (`_diff`, cielo) con `colorSpace = SRGBColorSpace`; `_nor_gl` y `_arm` sin tocar.
- `aoMap`, `roughnessMap` y `metalnessMap` apuntan las tres al mismo `_arm`.
- El cielo JPG tiene menos rango que el HDR: la plantilla sube `scene.environmentIntensity` y agrega
  una luz direccional para el sol.
- Para repetir una textura en un piso grande: `wrapS/wrapT = RepeatWrapping` y `repeat.set(n, n)`.

Para sumar objetos a un juego que ya existe (como "Trinchera"):
- Fijate qué versión de three.js usa. Hasta r128 (`three.min.js` + `GLTFLoader.js` sin módulos) el
  `FileLoader` decodifica las URLs `data:` él mismo, así que el `.gltf.json` carga directo con
  `new THREE.GLTFLoader().load(...)`; el truco de `blob:` hace falta en versiones nuevas.
- En objetos chicos, achicá las texturas a 512 px con Pillow (mismo nombre de archivo): baja de ~23 MB a ~6 MB
  para seis objetos, importante en tablet y celular.
- Medí el tamaño real con `Box3().setFromObject` al cargar y ubicá el modelo por su base (o por una punta,
  para apoyarlo inclinado). Algunos modelos de Poly Haven son más grandes de lo que parecen
  (la `old_military_crate` mide 1,8 × 1,06 m): revisá que no tapen pasillos.
- Cargalos aparte, sin frenar el inicio, y dejá el objeto simple que reemplazan hasta que lleguen.

Estos assets son para el artefacto, no para el proyecto Unity: no van a `ASSETS.md` ni se commitean
(salvo que el usuario lo pida).

## Cuidado

- No commitear 4k/8k ni EXR sin preguntar: inflan el repo (no hay Git LFS configurado).
- No tocar assets ya bajados salvo con `--forzar`.
- Si la API falla, decir el error tal cual; no inventar ids: siempre sacarlos de `buscar`.
