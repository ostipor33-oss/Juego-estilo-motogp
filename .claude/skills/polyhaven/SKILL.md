---
name: polyhaven
description: Busca y descarga assets CC0 de Poly Haven (HDRIs, texturas PBR y modelos 3D) al proyecto Unity TallerAPista y los anota en ASSETS.md. Usala cuando el usuario pida un cielo/HDRI, una textura (asfalto, pasto, tierra, cordón, concreto…) o un modelo de Poly Haven, o diga "polyhaven" / "poly haven".
---

# Poly Haven → TallerAPista

Poly Haven (https://polyhaven.com) es una fuente aprobada en `ASSETS.md`: todo es **CC0**.
La API pública (`https://api.polyhaven.com`) no necesita clave.

Todo se hace con el script `scripts/polyhaven.py` (Python 3, solo librería estándar;
Pillow es opcional, para generar el mapa Metallic/Smoothness). Correlo desde la raíz del repo:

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

## Cuidado

- No commitear 4k/8k ni EXR sin preguntar: inflan el repo (no hay Git LFS configurado).
- No tocar assets ya bajados salvo con `--forzar`.
- Si la API falla, decir el error tal cual; no inventar ids: siempre sacarlos de `buscar`.
