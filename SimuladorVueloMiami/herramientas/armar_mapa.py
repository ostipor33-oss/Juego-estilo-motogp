"""Convierte los datos de OpenStreetMap (bajar_osm.py) en el mapa del simulador.
Uso: python3 armar_mapa.py <carpeta_con_json> <carpeta_salida>   (requiere shapely y Pillow)"""
import json, math, random, re, sys
from pathlib import Path
from PIL import Image, ImageDraw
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

# ---- textura del suelo (10 m por píxel, en 2 x 3 baldosas) ----
M = 10
AN, AL = int((X1 - X0) / M), int((Y1 - Y0) / M)
px = lambda pts: [((x - X0) / M, (Y1 - y) / M) for x, y in pts]
img = Image.new('RGB', (AN, AL), (150, 150, 134))
d = ImageDraw.Draw(img)
for _ in range(AN * AL // 14):   # grano de barrio: techos y árboles
    x, y = random.randrange(AN), random.randrange(AL)
    d.rectangle([x, y, x + random.randrange(1, 3), y + random.randrange(1, 3)], fill=random.choice(
        [(197, 195, 188), (178, 172, 160), (96, 116, 78), (116, 134, 90), (174, 130, 108), (216, 214, 208), (128, 130, 126)]))
def pintar(geoms, color, grano=()):
    for g in geoms:
        for p in partes(g):
            d.polygon(px(p.exterior.coords), fill=color)
            if grano:
                a, b, c, e = p.bounds
                for _ in range(min(int(p.area / 700), 4000)):
                    qx, qy = random.uniform(a, c), random.uniform(b, e)
                    if p.contains(Point(qx, qy)):
                        u, v = px([(qx, qy)])[0]; d.rectangle([u, v, u + 1, v + 1], fill=random.choice(grano))
pintar(industria, (176, 174, 170), [(226, 226, 224), (150, 150, 152), (205, 200, 190)])
pintar(campo, (128, 134, 84), [(150, 126, 90), (108, 128, 70)])
pintar(parques, (86, 112, 66), [(70, 96, 54), (108, 130, 80)])
pintar(golf, (104, 146, 76), [(130, 170, 92), (88, 124, 66)])
pintar(humedal, (70, 92, 60), [(58, 80, 52), (100, 104, 70)])
pintar(aeropuertos, (150, 154, 118), [(138, 144, 104), (164, 160, 128)])
pintar(plataformas, (188, 187, 182))
pintar(arena, (232, 214, 168))
for t, c in rodajes: d.line(px(c), fill=(172, 171, 168), width=2)
for t, c in pistas: d.line(px(c), fill=(82, 84, 88), width=6)
for tipo in sorted(ANCHO, key=ANCHO.get):
    color = (206, 202, 192) if tipo in ('residential', 'unclassified') else (186, 182, 172) if tipo == 'tertiary' else (108, 108, 112)
    for e in calles:
        if e['tags']['highway'] == tipo:
            d.line(px(xy(e['geometry'])), fill=color, width=max(1, round(ANCHO[tipo] / M)))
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
def num(s):
    r = re.match(r'[\d.]+', s or ''); return float(r.group()) if r else 0
altos = []
for e in leer('altos'):
    for p in areas(e):
        for q in partes(p):
            h = num(e['tags'].get('height')) or num(e['tags'].get('building:levels')) * 3.3
            if 16 <= h <= 320 and q.area > 60: altos.append(caja(q, h))
ocupado = STRtree([Point(a[0], -a[1]).buffer(max(a[2], a[3]) * .6) for a in altos])

# ---- casas y galpones a lo largo de las calles reales ----
vacio = prep(unary_union(parques + golf + humedal + arena + aeropuertos + campo).simplify(8))
pind = prep(unary_union(industria))
candidatos = []
for e in calles:
    if e['tags']['highway'] not in ('residential', 'tertiary', 'secondary', 'unclassified') or e['tags'].get('bridge'): continue
    l = LineString(xy(e['geometry']))
    s = random.uniform(10, 60)
    while s < l.length:
        a, b = l.interpolate(s - 5), l.interpolate(s + 5)
        ang = math.atan2(b.y - a.y, b.x - a.x); lado = random.choice((-1, 1)); c = l.interpolate(s)
        candidatos.append((c.x - math.sin(ang) * 20 * lado, c.y + math.cos(ang) * 20 * lado, ang))
        s += 75
random.shuffle(candidatos)
casas = []
for x, y, ang in candidatos:
    if len(casas) >= 60000: break
    p = Point(x, y)
    if not ptierra.contains(p) or vacio.contains(p) or len(ocupado.query(p, predicate='within')): continue
    ind = pind.contains(p)
    w, dd, h = (random.uniform(30, 70), random.uniform(18, 35), random.uniform(7, 11)) if ind else (random.uniform(12, 22), random.uniform(9, 15), random.uniform(4, 8))
    casas.append([round(x), round(-y), round(w), round(dd), round(math.degrees(ang)), round(h), 1 if ind else 0])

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
    'altos': altos, 'casas': casas, 'palmas': palmas,
}
json.dump(mapa, open(SAL / 'mapa.json', 'w'), separators=(',', ':'))
print('altos', len(altos), 'casas', len(casas), 'palmas', len(palmas), 'puentes', len(puentes), 'textura', AN, AL)
