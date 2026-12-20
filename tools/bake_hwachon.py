"""화촌면 장면용 작은 표를 굽는 스크립트: 도로·하천(실폭)과 "중요한 건물만".

사용법(파이썬 3 + shapely, pyproj, pyshp 필요. 원본은 Data/ 아래 강원도 전체 파일 — 저장소에는 올리지 않는다):
  python tools/bake_hwachon.py            # src/hwachon-roads-data.js, src/hwachon-data.js 를 쓴다

- 기준점: 화촌면 구성포리 소재지 근처 (EPSG:5186 좌표 E0, N0) = 게임 좌표 (0, 0). 1칸 = 10m. 땅은 ±68칸.
  다른 마을을 기준으로 하려면 아래 ANCHOR 한 줄만 바꾼다(예: 성산리 면사무소 285188, 575019).
- 원칙: 건물은 6,860동을 다 담지 않는다. 이름이 있고 눈에 띄는 곳(학교·보건진료소·제각·운동장 등)만 담는다.
  다른 면 맵도 같은 원칙으로 — 땅 위 도로·하천 + 명소 몇 곳. 이미 있는 두촌면 건물은 건드리지 않는다.
- 도로: 행정안전부 도로명주소 실폭도로(라이선스 확인 필요) / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)
  건물: 국토교통부 GIS건물통합정보(브이월드), CC BY
"""
import os, re, json, struct, zipfile
import shapefile
from pyproj import Transformer
from shapely.geometry import Polygon, box, shape
from shapely.ops import unary_union, transform as sh_transform
from shapely.validation import make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'Data')
SRC = os.path.join(HERE, '..', 'src')
ANCHOR = (281350.0, 575050.0)          # 구성포리 소재지(보건진료소·화성분교 근처), EPSG:5186 미터
HALF = 68                               # 땅 반쪽(칸)
CLIP = box(-HALF, -HALF, HALF, HALF)
MAX_LANDMARKS = 12

to5186 = Transformer.from_crs(5179, 5186, always_xy=True)
to_lonlat = Transformer.from_crs(5186, 4326, always_xy=True)
def game(E, N): return ((E - ANCHOR[0]) / 10, -(N - ANCHOR[1]) / 10)
q = lambda ring: [round(c * 10) for xy in list(ring.coords)[:-1] for c in xy]   # 0.1칸(=1m) 정수

def bake_shp(path, tol, min_area, src_5179=True):
    r = shapefile.Reader(path, encoding='cp949')
    gs = []
    # 5186 창을 5179로 옮겨 shp 범위(bbox)로 먼저 거른다 (여유 700m)
    inv = Transformer.from_crs(5186, 5179, always_xy=True)
    cs = [inv.transform(ANCHOR[0] + dx, ANCHOR[1] + dy) for dx in (-800, 800) for dy in (-800, 800)]
    bx0, bx1 = min(c[0] for c in cs), max(c[0] for c in cs); by0, by1 = min(c[1] for c in cs), max(c[1] for c in cs)
    for s in r.iterShapes():
        if s.shapeType not in (5, 15, 25) or not (s.bbox[0] < bx1 and s.bbox[2] > bx0 and s.bbox[1] < by1 and s.bbox[3] > by0): continue
        g = shape(s.__geo_interface__)
        g = sh_transform(lambda x, y, z=None: tuple(game(*to5186.transform(x, y))), g)
        gs.append(make_valid(g))
    u = unary_union(gs).intersection(CLIP).simplify(tol)
    flat = lambda g: [p for h in g.geoms for p in flat(h)] if hasattr(g, 'geoms') else [g]
    polys = [p for p in flat(u) if p.geom_type == 'Polygon' and p.area >= min_area]
    return [{'o': q(p.exterior), 'h': [q(i) for i in p.interiors]} for p in polys]

def find(folder, ext):
    d = os.path.join(DATA, folder)
    return os.path.join(d, [f for f in os.listdir(d) if f.endswith(ext)][0])

# ---------- 건물: 이름 있는 눈에 띄는 곳만 ----------
NOISE = re.compile(r'^(주\d*동?|\d+동|제\d+호|주동|\.|.*\(.*\)|.*[0-9]+-[0-9]+.*)$')   # 번지·동 번호뿐인 이름은 제외
LIKE = ('초등학교', '중학교', '분교', '초교', '보건', '진료소', '제각', '면사무소', '우체국', '운동장', '체육관', '교회', '성당', '회관', '경로당', '휴게소', '정류장', '농협', '파출소', '복지')
SKIP_USE = ('동.식물 관련시설', '창고시설', '위험물저장및처리시설', '공장')

def landmarks():
    z = zipfile.ZipFile(os.path.join(DATA, 'AL_D010_51_20261209.zip'))
    dbf = z.open('AL_D010_51_20261209.dbf'); head = dbf.read(32)
    hl, rl = struct.unpack('<HH', head[8:12]); dbf.read(hl - 32)
    shp = z.open('AL_D010_51_20261209.shp'); shp.read(100)
    found = {}
    while True:
        r = dbf.read(rl)
        if len(r) < rl: break
        h = shp.read(8)
        if len(h) < 8: break
        c = shp.read(struct.unpack('>i', h[4:])[0] * 2)
        if r[67:321].find('화촌면'.encode('cp949')) < 0: continue
        if len(c) < 44: continue
        x0, y0, x1, y1 = struct.unpack('<4d', c[4:36])
        gx, gz = game((x0 + x1) / 2, (y0 + y1) / 2)
        if abs(gx) > HALF - 2 or abs(gz) > HALF - 2: continue
        name = r[1279:1533].decode('cp949', 'ignore').replace('\x00', '').strip()
        use = r[591:845].decode('cp949', 'ignore').replace('\x00', '').strip()
        if not name or NOISE.match(name) or use in SKIP_USE: continue
        if not (any(k in name for k in LIKE) or name.endswith('사')): continue
        nparts, npts = struct.unpack('<ii', c[36:44])
        pts = struct.unpack('<%dd' % (npts * 2), c[44 + 4 * nparts:44 + 4 * nparts + 16 * npts])
        first = struct.unpack('<%di' % nparts, c[44:44 + 4 * nparts])
        end = first[1] if nparts > 1 else npts
        ring = [game(pts[2 * i], pts[2 * i + 1]) for i in range(0, end)]
        poly = make_valid(Polygon(ring))
        if poly.geom_type != 'Polygon': poly = max(getattr(poly, 'geoms', []), key=lambda g: g.area, default=None)
        if poly is None or poly.is_empty: continue
        area = poly.area * 100                                   # 칸² → m²
        best = found.get(name)
        if not best or area > best['area']:
            found[name] = {'name': name, 'use': use, 'area': round(area), 'poly': poly}
    out = sorted(found.values(), key=lambda b: -b['area'])[:MAX_LANDMARKS]
    res = []
    for b in out:
        s = b['poly'].simplify(0.1)
        if s.geom_type != 'Polygon': continue
        res.append({'name': b['name'], 'use': b['use'], 'area': b['area'], 'p': q(s.exterior)})
    res.sort(key=lambda b: (b['p'][1], b['p'][0]))              # 북쪽에서 남쪽으로
    return res

if __name__ == '__main__':
    roads = bake_shp(find('(도로명주소)실폭도로_강원특별자치도', '.shp'), 0.15, 1.0)
    rivers = bake_shp(find('국가기본도_실폭하천_강원특별자치도', '.shp'), 0.5, 3.0)
    lm = landmarks()
    lon, lat = to_lonlat.transform(*ANCHOR)
    head = '// 자동 생성: tools/bake_hwachon.py. 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...], 게임 1칸 = 10m\n'
    with open(os.path.join(SRC, 'hwachon-roads-data.js'), 'w', encoding='utf8', newline='\n') as f:
        f.write(head + '// 도로: 행정안전부 도로명주소 실폭도로(라이선스 확인 필요) / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)\n')
        f.write('export const HW_ROADS = ' + json.dumps(roads, separators=(',', ':')) + ';\n')
        f.write('export const HW_RIVERS = ' + json.dumps(rivers, separators=(',', ':')) + ';\n')
    with open(os.path.join(SRC, 'hwachon-data.js'), 'w', encoding='utf8', newline='\n') as f:
        f.write(head + '// 화촌면 구성포리 장면의 중요한 건물만(이름 있는 학교·보건진료소·제각 등). 건물 데이터: 국토교통부 GIS건물통합정보(브이월드), CC BY\n')
        f.write('export const HWACHON = ' + json.dumps({'lon': round(lon, 6), 'lat': round(lat, 6), 'e5186': ANCHOR[0], 'n5186': ANCHOR[1]}) + ';\n')
        f.write('export const HW_LANDMARKS = ' + json.dumps(lm, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('roads', len(roads), 'rivers', len(rivers), 'landmarks', [(b['name'], b['use'], b['area']) for b in lm])
