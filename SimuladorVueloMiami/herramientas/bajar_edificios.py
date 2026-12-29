"""Baja las huellas de edificios de OpenStreetMap y guarda sólo su rectángulo mínimo.
Uso: python3 bajar_edificios.py <carpeta>   Se puede cortar y volver a lanzar: retoma donde quedó."""
import json, math, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shapely
S, W, N, E, C = 25.50, -80.45, 25.94, -80.07, 12
KX, KY, LAT0, LON0 = 111320 * math.cos(math.radians(25.77)), 110574, 25.7743, -80.1870
SAL = Path(sys.argv[1]) / 'edif'; SAL.mkdir(exist_ok=True)
SERV = ['https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
num = lambda s: float(m.group()) if (m := re.match(r'[\d.]+', s or '')) else 0
def bajar(ij, a, b, c, d, niv=0):
    tmp = SAL / f'{ij}_{niv}_{a:.4f}_{b:.4f}.tmp'
    for k in range(6):
        u = SERV[(k + hash(ij)) % len(SERV)]
        r = subprocess.run(['curl', '-s', '-m', '150', '-A', 'map-build/1.0', '-o', str(tmp), '-w', '%{http_code}', '--data-urlencode',
            f'data=[out:json][timeout:120];way[building]({a},{b},{c},{d});out tags geom;', u], capture_output=True, text=True)
        try:
            j = json.load(open(tmp)) if r.stdout == '200' else None
            if j and 'remark' not in j: tmp.unlink(); return j['elements']
        except Exception: pass
        time.sleep(4)
    if niv >= 2: raise RuntimeError(ij)
    m, n = (a + c) / 2, (b + d) / 2
    return sum((bajar(ij, *q, niv + 1) for q in ((a, b, m, n), (m, b, c, n), (a, n, m, d), (m, n, c, d))), [])
def tarea(t):
    i, j = t; f = SAL / f'{i}_{j}.json'
    if f.exists(): return
    try: els = bajar(f'{i}-{j}', S + (N - S) * i / C, W + (E - W) * j / C, S + (N - S) * (i + 1) / C, W + (E - W) * (j + 1) / C)
    except Exception as e: print('FALLO', t, flush=True); return
    r = []
    for e in els:
        p = [((q['lon'] - LON0) * KX, (q['lat'] - LAT0) * KY) for q in e['geometry']]
        if len(p) < 4: continue
        g = shapely.Polygon(p); mr = shapely.oriented_envelope(g)
        if g.area < 45 or mr.geom_type != 'Polygon': continue
        c = list(mr.exterior.coords); ax, ay, bx, by = c[1][0]-c[0][0], c[1][1]-c[0][1], c[2][0]-c[1][0], c[2][1]-c[1][1]
        T = e.get('tags', {}); o = mr.centroid
        r.append([e['id'], round(o.x, 1), round(-o.y, 1), round(math.hypot(ax, ay), 1), round(math.hypot(bx, by), 1), round(math.degrees(math.atan2(ay, ax))),
                  round(num(T.get('height')) or num(T.get('building:levels')) * 3.3, 1), T['building'], round(g.area / max(mr.area, 1), 2)])
    json.dump(r, open(f, 'w')); print(t, len(r), flush=True)
ts = sorted(((i, j) for i in range(C) for j in range(C)), key=lambda t: (t[0] - 7.5) ** 2 + (t[1] - 8.5) ** 2)
with ThreadPoolExecutor(4) as ex: list(ex.map(tarea, ts))
print('listo', flush=True)
