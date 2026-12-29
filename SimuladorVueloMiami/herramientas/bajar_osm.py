import json,subprocess,time,sys
S,W,N,E=25.50,-80.45,25.94,-80.07
SERV=['https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter']
def pedir(q):
    for i,u in enumerate(SERV*3):
        r=subprocess.run(['curl','-s','-m','200','-A','map-build/1.0','-o','tmp.json','-w','%{http_code}','--data-urlencode','data='+q,u],capture_output=True,text=True)
        if r.stdout=='200':
            try:
                d=json.load(open('tmp.json'))
                if 'remark' not in d: return d['elements']
            except Exception: pass
        time.sleep(5)
def bajar(nombre,partes,n):
    els={}
    pend=[(S+(N-S)*i/n,W+(E-W)*j/n,S+(N-S)*(i+1)/n,W+(E-W)*(j+1)/n,0) for i in range(n) for j in range(n)]
    while pend:
        a,b,c,d,niv=pend.pop()
        bb=f'({a},{b},{c},{d});'
        r=pedir('[out:json][timeout:120];('+''.join(p+bb for p in partes)+');out geom;')
        if r is None:
            if niv>=2: print('FALLO',nombre,a,b,flush=True); continue
            mx,my=(a+c)/2,(b+d)/2
            pend+=[(a,b,mx,my,niv+1),(mx,b,c,my,niv+1),(a,my,mx,d,niv+1),(mx,my,c,d,niv+1)]; continue
        for e in r: els[(e['type'],e['id'])]=e
    json.dump(list(els.values()),open(nombre+'.json','w'))
    print(nombre,len(els),flush=True)
bajar('agua',['way[natural=water]','relation[natural=water]'],2)
bajar('aero',['way[aeroway]','relation[aeroway]'],1)
