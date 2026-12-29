"""Convierte los datos de OpenStreetMap (bajar_osm.py) en el mapa del simulador.
Uso: python3 armar_mapa.py <carpeta_con_json> <carpeta_salida>   (requiere shapely y Pillow)"""
import base64, json, math, random, re, struct, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
from shapely.prepared import prep
import shapely

ENT, SAL = Path(sys.argv[1]), Path(sys.argv[2])
S, W, N, E = 25.50, -80.45, 25.94, -80.07
LAT0, LON0 = 25.7743, -80.1870
KX, KY = 111320 * math.cos(math.radians(25.77)), 110574
xy = lambda g: [((p['lon'] - LON0) * KX, (p['lat'] - LAT0) * KY) for p in g]   # x=este, y=norte
X0, X1 = (W - LON0) * KX, (E - LON0) * KX
Y0, Y1 = (S - LAT0) * KY, (N - LAT0) * KY
MARCO = box(X0, Y0, X1, Y1)
leer = lambda n: json.load(open(ENT / (n + '.json')))
random.seed(7)

def areas(el):
    """Polígonos de un way cerrado o de una relación multipolígono."""
    if el['type'] == 'way':
        p = xy(el['geometry'])
        return [Polygon(p).buffer(0)] if len(p) > 3 and p[0] == p[-1] else []
    def armar(rol):
        ls = [LineString(xy(m['geometry'])) for m in el.get('members', [])
              if m.get('role') == rol and len(m.get('geometry') or []) > 1]
        return unary_union(list(polygonize(unary_union(ls)))) if ls else Polygon()
    g = armar('outer').difference(armar('inner'))
    return [g] if not g.is_empty else []

def partes(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for h in getattr(g, 'geoms', []) for p in partes(h)]

# ---- tierra y agua a partir de la línea de costa (tierra a la izquierda) ----
costa = [xy(e['geometry']) for e in leer('costa')]
caras = list(polygonize(unary_union([LineString(c) for c in costa] + [MARCO.exterior])))
arbol = STRtree(caras)
votos = [0] * len(caras)
for c in costa:
    for (ax, ay), (bx, by) in zip(c, c[1:]):
        l = math.hypot(bx - ax, by - ay)
        if l < 1: continue
        mx, my, nx, ny = (ax + bx) / 2, (ay + by) / 2, -(by - ay) / l, (bx - ax) / l
        for signo in (1, -1):
            for i in arbol.query(Point(mx + nx * signo * .4, my + ny * signo * .4), predicate='within'):
                votos[i] += signo * l
tierra = unary_union([c for c, v in zip(caras, votos) if v > 0]).intersection(MARCO)
lagos = unary_union([g for e in leer('agua') for g in areas(e)]).intersection(MARCO)
tierra = tierra.difference(lagos).simplify(5)
polis = [p for p in partes(tierra) if p.area > 1500]
tierra = unary_union(polis)
ptierra = prep(tierra)
print('tierra', len(polis), 'polígonos', sum(len(p.exterior.coords) for p in polis), 'vértices')

# ---- capas ----
verde = leer('verde'); aero = leer('aero'); calles = leer('calles'); canales = leer('canales')
capa = lambda f: [g for e in verde if f(e.get('tags', {})) for g in areas(e)]
parques = capa(lambda t: t.get('leisure') in ('park', 'nature_reserve') or t.get('natural') == 'wood' or t.get('landuse') == 'forest')
golf = capa(lambda t: t.get('leisure') == 'golf_course')
humedal = capa(lambda t: t.get('natural') == 'wetland')
arena = capa(lambda t: t.get('natural') in ('beach', 'sand'))
campo = capa(lambda t: t.get('landuse') == 'farmland')
industria = capa(lambda t: t.get('landuse') in ('industrial', 'commercial', 'retail'))
aeropuertos = [g for e in aero if e.get('tags', {}).get('aeroway') == 'aerodrome' for g in areas(e)]
plataformas = [g for e in aero if e.get('tags', {}).get('aeroway') == 'apron' for g in areas(e)]
terminales = [p for e in aero if e.get('tags', {}).get('aeroway') in ('terminal', 'hangar') for g in areas(e) for p in partes(g)]
lineas = lambda tipo: [(e['tags'], xy(e['geometry'])) for e in aero if e['type'] == 'way' and e['tags'].get('aeroway') == tipo]
pistas, rodajes = lineas('runway'), lineas('taxiway') + lineas('taxilane')
ANCHO = {'motorway': 30, 'trunk': 26, 'primary': 22, 'secondary': 18, 'tertiary': 13,
         'motorway_link': 10, 'trunk_link': 10, 'residential': 7, 'unclassified': 8}

# ---- color del suelo por tipo de terreno (el detalle fino lo pone el shader) ----
M = 10
AN, AL = int((X1 - X0) / M), int((Y1 - Y0) / M)
px = lambda pts: [((x - X0) / M, (Y1 - y) / M) for x, y in pts]
def num(s):
    r = re.match(r'[\d.]+', s or ''); return float(r.group()) if r else 0
torres = []
for e in leer('altos'):
    h = num(e['tags'].get('height')) or num(e['tags'].get('building:levels')) * 3.3
    for p in areas(e): torres += [(q, h) for q in partes(p) if 16 <= h <= 320 and q.area > 60]
puerto = [p for p in polis if p.contains(Point((-80.165 - LON0) * KX, (25.7722 - LAT0) * KY))]
CEMENTO = industria + [t.buffer(45) for t, _ in torres] + puerto
# (geometrías, color, código para la máscara)
CAPAS = [(campo, (134, 138, 84), 90), (CEMENTO, (150, 148, 141), 100), (parques, (92, 118, 62), 90), (golf, (108, 148, 72), 90), (humedal, (66, 88, 50), 120),
         (aeropuertos, (128, 136, 84), 90), (plataformas, (158, 157, 151), 240), (arena, (232, 214, 168), 110)]
img = Image.new('RGB', (AN, AL), (106, 122, 74)); d = ImageDraw.Draw(img)
for gs, color, _ in CAPAS:
    for g in gs:
        for p in partes(g): d.polygon(px(p.exterior.coords), fill=color)
for e in canales: d.line(px(xy(e['geometry'])), fill=(52, 98, 104), width=3 if e['tags'].get('waterway') == 'river' else 2)
NX, NY = 2, 3
for i in range(NX):
    for j in range(NY):
        img.crop((i * AN // NX, j * AL // NY, (i + 1) * AN // NX, (j + 1) * AL // NY)).save(SAL / f'suelo_{i}_{j}.jpg', quality=72)

# ---- puentes: tramos de calle marcados como puente que pasan sobre el agua ----
puentes = []
for e in calles:
    if e['tags'].get('bridge') in (None, 'no'): continue
    l = LineString(xy(e['geometry']))
    if l.length < 40 or l.difference(tierra).length < 30: continue
    puentes.append((ANCHO[e['tags']['highway']], list(l.simplify(4).coords)))

# ---- máscara de alturas: 0 agua, 80 tierra, 160 puente, 240 pavimento del aeropuerto ----
mk = Image.new('L', (AN, AL), 0); m = ImageDraw.Draw(mk)
for p in polis:
    m.polygon(px(p.exterior.coords), fill=80)
for p in polis:
    for h in p.interiors: m.polygon(px(h.coords), fill=0)
for p in sorted(polis, key=lambda p: -p.area):
    if any(Polygon(h).contains(p.representative_point()) for q in polis if q is not p and q.area > p.area for h in q.interiors):
        m.polygon(px(p.exterior.coords), fill=80)
# tipo de terreno, sólo donde ya hay tierra
tipo = Image.new('L', (AN, AL), 80); dt = ImageDraw.Draw(tipo)
for gs, _, k in CAPAS:
    if k != 240:
        for g in gs:
            for p in partes(g): dt.polygon(px(p.exterior.coords), fill=k)
mk.paste(tipo, mask=mk.point(lambda v: 255 if v else 0)); m = ImageDraw.Draw(mk)
for a, c in puentes: m.line(px(c), fill=160, width=max(2, round(a / M)))
for g in plataformas:
    for p in partes(g): m.polygon(px(p.exterior.coords), fill=240)
for t, c in rodajes: m.line(px(c), fill=240, width=3)
for t, c in pistas: m.line(px(c), fill=240, width=6)
mk.save(SAL / 'alturas.png', optimize=True)

# ---- edificios altos (rectángulo mínimo de cada huella) ----
def caja(p, h):
    r = list(p.minimum_rotated_rectangle.exterior.coords)
    ax, ay = r[1][0] - r[0][0], r[1][1] - r[0][1]
    bx, by = r[2][0] - r[1][0], r[2][1] - r[1][1]
    c = p.minimum_rotated_rectangle.centroid
    return [round(c.x), round(-c.y), round(math.hypot(ax, ay)), round(math.hypot(bx, by)), round(math.degrees(math.atan2(ay, ax))), round(h)]
altos = [caja(q, h) for q, h in torres]

# ---- resto de los edificios: huellas reales, 8 bytes cada uno ----
tt = STRtree(terminales); filas, vistos = [], set()
for f in sorted((ENT / 'edif').glob('*.json')):
    for i, x, z, w, dd, ang, h, clase, lleno in json.load(open(f)):
        if i in vistos or 16 <= h <= 320: continue
        vistos.add(i); p = Point(x, -z)
        if not (X0 < x < X1 and -Y1 < z < -Y0) or len(tt.query(p, predicate='within')): continue
        k = max(.72, lleno) ** .5; w, dd = w * k, dd * k; a = w * dd
        if not h: h = 4.2 + (i % 5) * .35 if a < 330 else 6.5 + (i % 4) if a < 1100 else 9 + (i % 4)
        filas.append((round(x), round(z), min(255, max(4, round(w))), min(255, max(4, round(dd))), ang % 180, min(255, max(3, round(h)))))
filas.sort(key=lambda f: (f[0] // 1000, f[1] // 1000))
json.dump({'n': len(filas), 'b64': base64.b64encode(b''.join(struct.pack('<hhBBBB', *f) for f in filas)).decode()}, open(SAL / 'edificios.json', 'w'))
# densidad de techos (40 m por píxel): cómo se ve la ciudad más allá de donde se dibujan los edificios
dw, dh = AN // 4, AL // 4; den = [0.] * (dw * dh)
for x, z, w, dd, _, _ in filas:
    u, v = int((x - X0) / 40), int((z + Y1) / 40)
    if 0 <= u < dw and 0 <= v < dh: den[v * dw + u] += w * dd / 1600
di = Image.new('L', (dw, dh)); di.putdata([min(255, int(q * 255)) for q in den]); di.filter(ImageFilter.GaussianBlur(1)).save(SAL / 'densidad.png', optimize=True)

# ---- calles: [tipo, puntos, x, z, dx, dz, ...] en medios metros ----
TIPOS = ['residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway', 'motorway_link', 'trunk_link']
vias = []
for e in calles:
    c = LineString(xy(e['geometry'])).simplify(1.2).coords; pts = [(round(x * 2), round(-y * 2)) for x, y in c]
    vias += [TIPOS.index(e['tags']['highway']), len(pts), *pts[0]]
    for a, b in zip(pts, pts[1:]): vias += [b[0] - a[0], b[1] - a[1]]
json.dump(vias, open(SAL / 'calles.json', 'w'), separators=(',', ':'))

# ---- contenedores apilados en el puerto ----
cont = []
if puerto:
    pp = puerto[0].buffer(-28); ej = math.radians(-27); ux, uy = math.cos(ej), math.sin(ej); o = pp.centroid
    malos = [Point(f[0], -f[1]).buffer(max(f[2], f[3]) * .62 + 4) for f in filas if pp.contains(Point(f[0], -f[1]))]
    malos += [g for e in calles if (g := LineString(xy(e['geometry'])).buffer(11)).intersects(pp)] + [t.buffer(12) for t, _ in torres if t.intersects(pp)]
    libre = prep(pp.difference(unary_union(malos)))
    for i in range(-130, 131):
        if i % 9 in (0, 1): continue
        for j in range(-45, -3):
            if j % 8 in (0, 1): continue
            x, y = o.x + ux * i * 13 - uy * j * 3.1, o.y + uy * i * 13 + ux * j * 3.1
            if libre.contains(Point(x, y).buffer(7)): cont.append([round(x, 1), round(-y, 1), random.choice((1, 2, 2, 3, 3, 4))])

# ---- palmeras en playas y parques ----
palmas = []
for g, cada in [(x, 1400) for x in arena] + [(x, 9000) for x in parques + golf]:
    for p in partes(g):
        a, b, c, e_ = p.bounds
        for _ in range(min(int(p.area / cada) + 1, 250)):
            q = Point(random.uniform(a, c), random.uniform(b, e_))
            if p.contains(q) and ptierra.contains(q): palmas.append([round(q.x), round(-q.y)])
random.shuffle(palmas); palmas = palmas[:7000]

inv = lambda c: [v for x, y in c for v in (round(x, 1), round(-y, 1))]
# tierra recortada por baldosa (cada una lleva su textura) y franjas fuera del marco
baldosas = []
for i in range(NX):
    for j in range(NY):
        u0, u1, v0, v1 = i * AN // NX, (i + 1) * AN // NX, j * AL // NY, (j + 1) * AL // NY
        r = box(X0 + u0 * M, Y1 - v1 * M, X0 + u1 * M, Y1 - v0 * M)
        baldosas.append({'i': i, 'j': j, 'r': [round(X0 + u0 * M), round(-(Y1 - v0 * M)), round(X0 + u1 * M), round(-(Y1 - v1 * M))],
            'tierra': [[inv(q.exterior.coords)] + [inv(h.coords) for h in q.interiors] for q in partes(tierra.intersection(r)) if q.area > 300]})
relleno = []
for y, fuera in ((Y1 - 8, Y1 + 9000), (Y0 + 8, Y0 - 9000)):
    for t in getattr(tierra.intersection(LineString([(X0, y), (X1, y)])), 'geoms', []):
        a, _, c, _ = t.bounds
        relleno.append([round(a), round(-fuera), round(c), round(-(y + (8 if fuera > y else -8)))])
relleno.append([round(X0 - 12000), round(-(Y1 + 9000)), round(X0), round(-(Y0 - 9000))])

mapa = {
    'marco': [round(X0), round(-Y1), round(X1), round(-Y0)],
    'baldosas': baldosas, 'relleno': relleno,
    'pistas': [[t.get('ref', ''), inv(c)] for t, c in pistas],
    'rodajes': [inv(LineString(c).simplify(3).coords) for t, c in rodajes],
    'terminales': [[inv(p.simplify(4).exterior.coords), 16] for p in terminales if p.area > 900],
    'puentes': [[a, inv(c)] for a, c in puentes],
    'altos': altos, 'palmas': palmas, 'contenedores': cont, 'ejePuerto': 27,
}
json.dump(mapa, open(SAL / 'mapa.json', 'w'), separators=(',', ':'))
print('altos', len(altos), 'edificios', len(filas), 'contenedores', len(cont), 'palmas', len(palmas), 'puentes', len(puentes), 'textura', AN, AL)
