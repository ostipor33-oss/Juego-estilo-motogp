#!/usr/bin/env python3
"""Poly Haven -> proyecto Unity TallerAPista.

Busca y descarga HDRIs, texturas y modelos CC0 de la API pública de Poly Haven
(https://api.polyhaven.com, no necesita clave) y anota cada descarga en ASSETS.md.

Uso:
  polyhaven.py categorias <hdris|textures|models>
  polyhaven.py buscar <hdris|textures|models> [--categoria C] [--texto T] [--max N]
  polyhaven.py info <asset_id>
  polyhaven.py bajar <asset_id> [--res 1k|2k|4k|8k] [--uso "dónde se usa"] [--forzar]
  polyhaven.py bajar <asset_id> --web <carpeta> [--res 1k]   # para artefactos de Claude / three.js

Sin --web baja al proyecto Unity y anota en ASSETS.md.
Con --web baja formatos que un artefacto de Claude puede servir (.gltf.json, .jpg) a <carpeta>/{models,textures,hdris}/<id>/
y anota los créditos en <carpeta>/creditos.json.
"""
import argparse
import base64
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.polyhaven.com"
UA = "TallerAPista-polyhaven-skill/1.0"
TIPOS = {0: "hdris", 1: "textures", 2: "models"}

RAIZ = Path(__file__).resolve().parents[4]  # .claude/skills/polyhaven/scripts/ -> repo
ARTE = RAIZ / "TallerAPista" / "Assets" / "_Project" / "Art"
CARPETA = {"hdris": ARTE / "HDRIs", "textures": ARTE / "Textures", "models": ARTE / "Models"}
ASSETS_MD = RAIZ / "ASSETS.md"

# Mapas de textura que sirven en Unity (URP). nor_gl = normal estilo OpenGL, que es el que usa Unity.
MAPAS = {"Diffuse": "jpg", "nor_gl": "png", "Rough": "jpg", "AO": "jpg",
         "Metal": "jpg", "Displacement": "png"}


def get_json(ruta):
    req = urllib.request.Request(API + ruta, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def bajar_archivo(url, destino, forzar=False):
    destino.parent.mkdir(parents=True, exist_ok=True)
    if destino.exists() and not forzar:
        print(f"  ya existe: {destino.relative_to(RAIZ)}")
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=300) as r, open(destino, "wb") as f:
        while True:
            bloque = r.read(1 << 20)
            if not bloque:
                break
            f.write(bloque)
    mb = destino.stat().st_size / 1e6
    print(f"  bajado: {destino.relative_to(RAIZ)} ({mb:.1f} MB)")


def elegir_res(dic, res):
    """Devuelve la resolución pedida o la más cercana hacia abajo."""
    orden = ["1k", "2k", "4k", "8k", "16k"]
    disponibles = [r for r in orden if r in dic]
    if res in dic:
        return res
    menores = [r for r in disponibles if orden.index(r) <= orden.index(res)]
    return (menores or disponibles)[-1]


def cmd_categorias(a):
    for nombre, n in get_json(f"/categories/{a.tipo}").items():
        print(f"{n:5d}  {nombre}")


def cmd_buscar(a):
    ruta = f"/assets?t={a.tipo}"
    if a.categoria:
        ruta += "&c=" + urllib.parse.quote(a.categoria)
    datos = get_json(ruta)
    texto = (a.texto or "").lower()
    filas = []
    for aid, d in datos.items():
        bolsa = " ".join([aid, d.get("name", ""), " ".join(d.get("tags", [])),
                          " ".join(d.get("categories", []))]).lower()
        if texto and not all(p in bolsa for p in texto.split()):
            continue
        filas.append((d.get("download_count", 0), aid, d.get("name", "")))
    filas.sort(reverse=True)
    for _, aid, nombre in filas[: a.max]:
        print(f"{aid:40s} {nombre}")
    print(f"\n{len(filas)} resultados (mostrando {min(len(filas), a.max)}, ordenados por descargas)")


def cmd_info(a):
    d = get_json(f"/info/{a.asset}")
    print(json.dumps({k: d.get(k) for k in
                      ["name", "type", "categories", "tags", "authors", "dimensions",
                       "max_resolution", "description"]}, indent=2, ensure_ascii=False))
    print(f"Página: https://polyhaven.com/a/{a.asset}")


def mapa_metal_suavidad(carpeta, aid, res):
    """Crea el mapa Metallic/Smoothness de URP Lit: RGB = metal, A = 1 - rugosidad."""
    try:
        from PIL import Image, ImageOps
    except ImportError:
        print("  (sin Pillow: no se generó el mapa _metsmooth; instalalo con 'pip install pillow')")
        return
    rough = next(carpeta.glob(f"{aid}_rough_{res}.*"), None)
    if rough is None:
        return
    r = Image.open(rough).convert("L")
    metal_path = next(carpeta.glob(f"{aid}_metal_{res}.*"), None)
    m = Image.open(metal_path).convert("L").resize(r.size) if metal_path else Image.new("L", r.size, 0)
    img = Image.merge("RGBA", (m, m, m, ImageOps.invert(r)))
    destino = carpeta / f"{aid}_metsmooth_{res}.png"
    img.save(destino)
    print(f"  generado: {destino.relative_to(RAIZ)} (Metallic/Smoothness para URP Lit)")


def anotar(aid, info, tipo, uso):
    if not ASSETS_MD.exists():
        print("  ¡ojo! no encontré ASSETS.md; anotá el asset a mano")
        return
    texto = ASSETS_MD.read_text(encoding="utf-8")
    url = f"https://polyhaven.com/a/{aid}"
    if url in texto:
        print("  ASSETS.md ya lo tenía anotado")
        return
    autores = ", ".join((info.get("authors") or {}).keys()) or "?"
    nombre_tipo = {"hdris": "HDRI", "textures": "Textura PBR", "models": "Modelo 3D"}[tipo]
    fila = (f"| {info.get('name', aid)} (`{aid}`) | {nombre_tipo} | {autores} / Poly Haven "
            f"| {url} | CC0 | {uso or '(pendiente)'} |")
    lineas = texto.splitlines()
    vacia = [i for i, l in enumerate(lineas) if "_(todavía ninguno)_" in l]
    if vacia:
        lineas[vacia[0]] = fila
    else:
        # Insertar después de la última fila de la tabla
        ult = max(i for i, l in enumerate(lineas) if l.startswith("|"))
        lineas.insert(ult + 1, fila)
    ASSETS_MD.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print("  anotado en ASSETS.md")


def anotar_web(base, aid, info, tipo, archivos):
    ruta = base / "creditos.json"
    datos = json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else []
    datos = [d for d in datos if d.get("id") != aid]
    datos.append({"id": aid, "nombre": info.get("name", aid), "tipo": tipo,
                  "autores": list((info.get("authors") or {}).keys()),
                  "licencia": "CC0", "url": f"https://polyhaven.com/a/{aid}",
                  "archivos": archivos})
    ruta.write_text(json.dumps(datos, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"  anotado en {ruta}")


def leer_url(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def hdr_a_jpg(datos, destino, exposicion=1.0):
    """Decodifica un .hdr (Radiance RGBE) y lo guarda como JPG con tone mapping (Reinhard).
    Los artefactos de Claude no sirven archivos .hdr, pero sí .jpg."""
    from PIL import Image
    import math
    i = 0
    while True:  # cabecera: líneas de texto hasta una vacía
        fin = datos.index(b"\n", i)
        linea = datos[i:fin]
        i = fin + 1
        if not linea.strip():
            break
    fin = datos.index(b"\n", i)
    partes = datos[i:fin].split()  # p. ej. b"-Y 512 +X 1024"
    i = fin + 1
    alto, ancho = int(partes[1]), int(partes[3])
    # Tabla (mantisa, exponente) -> byte de salida, para no calcular por píxel
    tabla = bytearray(65536)
    for e in range(256):
        esc = math.ldexp(1.0, e - 136) * exposicion if e else 0.0
        for m in range(256):
            v = m * esc
            v = v / (1.0 + v)
            tabla[(m << 8) | e] = min(255, int(255 * v ** (1 / 2.2) + 0.5))
    salida = bytearray(ancho * alto * 3)
    o = 0
    for _ in range(alto):
        if datos[i] == 2 and datos[i + 1] == 2 and ancho >= 8:  # scanline RLE "nuevo"
            i += 4
            canales = []
            for _c in range(4):
                fila = bytearray()
                while len(fila) < ancho:
                    n = datos[i]
                    i += 1
                    if n > 128:
                        fila += bytes([datos[i]]) * (n - 128)
                        i += 1
                    else:
                        fila += datos[i:i + n]
                        i += n
                canales.append(fila)
            r, g, b, e = canales
        else:  # sin compresión
            fila = datos[i:i + ancho * 4]
            i += ancho * 4
            r, g, b, e = fila[0::4], fila[1::4], fila[2::4], fila[3::4]
        for x in range(ancho):
            ex = e[x]
            salida[o] = tabla[(r[x] << 8) | ex]
            salida[o + 1] = tabla[(g[x] << 8) | ex]
            salida[o + 2] = tabla[(b[x] << 8) | ex]
            o += 3
    Image.frombytes("RGB", (ancho, alto), bytes(salida)).save(destino, quality=90)


def cmd_bajar_web(a, info, tipo, archivos):
    """Formatos que un artefacto de Claude puede servir: .jpg y .json.
    - texturas: diff + nor_gl + arm en JPG
    - modelos: glTF con la geometría (.bin) incrustada, guardado como <id>_<res>.gltf.json,
      y sus texturas JPG al lado (ruta relativa)
    - HDRIs: convertidos a JPG equirectangular (cielo + luz ambiente aproximada)"""
    base = Path(a.web).resolve()
    carpeta = base / tipo / a.asset
    print(f"{info.get('name')} [{tipo}] -> {carpeta}  (web)")
    bajados = []

    def guardar(destino, generar):
        destino.parent.mkdir(parents=True, exist_ok=True)
        if destino.exists() and not a.forzar:
            print(f"  ya existe: {destino}")
        else:
            generar(destino)
            print(f"  listo: {destino} ({destino.stat().st_size / 1e6:.1f} MB)")
        bajados.append(destino.relative_to(base).as_posix())

    if tipo == "hdris":
        try:
            import PIL  # noqa: F401
        except ImportError:
            sys.exit("Para HDRIs en modo web hace falta Pillow: pip install pillow")
        res = elegir_res(archivos["hdri"], a.res)
        guardar(carpeta / f"{a.asset}_{res}.jpg",
                lambda d: hdr_a_jpg(leer_url(archivos["hdri"][res]["hdr"]["url"]), d))
    elif tipo == "textures":
        res = None
        # three.js: map = diff, normalMap = nor_gl, aoMap/roughnessMap/metalnessMap = arm (R/G/B)
        for mapa in ["Diffuse", "nor_gl", "arm"]:
            if mapa not in archivos:
                continue
            r = elegir_res(archivos[mapa], a.res)
            res = res or r
            f = archivos[mapa][r].get("jpg") or archivos[mapa][r].get("png")
            guardar(carpeta / Path(urllib.parse.urlparse(f["url"]).path).name,
                    lambda d, u=f["url"]: d.write_bytes(leer_url(u)))
    else:
        res = elegir_res(archivos["gltf"], a.res)
        f = archivos["gltf"][res]["gltf"]
        incluidos = f.get("include", {})

        def armar_gltf(destino):
            g = json.loads(leer_url(f["url"]))
            for buf in g.get("buffers", []):
                uri = buf.get("uri", "")
                if uri in incluidos:
                    crudo = leer_url(incluidos[uri]["url"])
                    buf["uri"] = "data:application/octet-stream;base64," + base64.b64encode(crudo).decode()
            destino.write_text(json.dumps(g, separators=(",", ":")), encoding="utf-8")

        guardar(carpeta / f"{a.asset}_{res}.gltf.json", armar_gltf)
        for rel, inc in incluidos.items():
            if not rel.endswith(".bin"):
                guardar(carpeta / rel, lambda d, u=inc["url"]: d.write_bytes(leer_url(u)))

    if res != a.res:
        print(f"  (no había {a.res}; se usó {res})")
    total = sum((base / b).stat().st_size for b in bajados) / 1e6
    print(f"  total: {total:.1f} MB")
    anotar_web(base, a.asset, info, tipo, bajados)


def cmd_bajar(a):
    info = get_json(f"/info/{a.asset}")
    if a.web:
        return cmd_bajar_web(a, info, TIPOS[info["type"]], get_json(f"/files/{a.asset}"))
    tipo = TIPOS[info["type"]]
    archivos = get_json(f"/files/{a.asset}")
    carpeta = CARPETA[tipo] / a.asset
    print(f"{info.get('name')} [{tipo}] -> {carpeta.relative_to(RAIZ)}")

    if tipo == "hdris":
        res = elegir_res(archivos["hdri"], a.res)
        f = archivos["hdri"][res]["hdr"]
        bajar_archivo(f["url"], carpeta / f"{a.asset}_{res}.hdr", a.forzar)

    elif tipo == "textures":
        res = None
        for mapa, fmt in MAPAS.items():
            if mapa not in archivos:
                continue
            r = elegir_res(archivos[mapa], a.res)
            res = res or r
            opciones = archivos[mapa][r]
            f = opciones.get(fmt) or opciones.get("jpg") or opciones.get("png")
            if f:
                nombre = Path(urllib.parse.urlparse(f["url"]).path).name
                bajar_archivo(f["url"], carpeta / nombre, a.forzar)
        if res:
            mapa_metal_suavidad(carpeta, a.asset, res)

    else:  # models
        res = elegir_res(archivos["fbx"], a.res)
        f = archivos["fbx"][res]["fbx"]
        bajar_archivo(f["url"], carpeta / f"{a.asset}_{res}.fbx", a.forzar)
        for rel, inc in f.get("include", {}).items():
            bajar_archivo(inc["url"], carpeta / rel, a.forzar)

    if res != a.res:
        print(f"  (no había {a.res}; se usó {res})")
    anotar(a.asset, info, tipo, a.uso)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("categorias"); s.add_argument("tipo", choices=CARPETA); s.set_defaults(f=cmd_categorias)
    s = sub.add_parser("buscar"); s.add_argument("tipo", choices=CARPETA)
    s.add_argument("--categoria"); s.add_argument("--texto"); s.add_argument("--max", type=int, default=20)
    s.set_defaults(f=cmd_buscar)
    s = sub.add_parser("info"); s.add_argument("asset"); s.set_defaults(f=cmd_info)
    s = sub.add_parser("bajar"); s.add_argument("asset")
    s.add_argument("--res", default="1k", choices=["1k", "2k", "4k", "8k"])
    s.add_argument("--uso", default=""); s.add_argument("--forzar", action="store_true")
    s.add_argument("--web", metavar="CARPETA", help="bajar formatos web (artefactos) a esta carpeta")
    s.set_defaults(f=cmd_bajar)
    a = p.parse_args()
    try:
        a.f(a)
    except urllib.error.HTTPError as e:
        sys.exit(f"Error de la API de Poly Haven ({e.code}). ¿Está bien escrito el id del asset?")
    except urllib.error.URLError as e:
        sys.exit(f"No pude conectar con Poly Haven: {e.reason}")


if __name__ == "__main__":
    main()
