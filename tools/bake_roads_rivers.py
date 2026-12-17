"""도로·하천 실제 모양을 게임용 아주 작은 표로 굽는 스크립트.

사용법(파이썬 3 + shapely 필요):
  python tools/bake_roads_rivers.py roads.geojson rivers.geojson > src/roads-data.js            # 두촌면(자은리)
  python tools/bake_roads_rivers.py roads.geojson rivers.geojson chulleong > src/chulleong-roads-data.js   # 철정리

- 기준점: 두촌농협 37.868521, 128.020933 = 게임 좌표 (29, 8), 1칸 = 10m (bake_terrain.py와 같음)
- 게임 땅(±68칸) 밖은 버리고, 도로는 1.5m, 하천은 5m 오차로 단순화한다. 좌표는 0.1칸(1m) 단위 정수.
- 도로: 행정안전부 도로명주소 실폭도로 / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)
"""
import sys, json
from shapely.geometry import shape, box
from shapely.ops import unary_union
import shapely
from shapely.validation import make_valid

if len(sys.argv) > 3 and sys.argv[3] == 'chulleong':
    LON, LAT, AX, AZ, SUFFIX = 127.98968, 37.80212, 0, 0, 'CL_'      # 철정리 장면 기준점(bake_chulleong.py와 같음)
else:
    LON, LAT, AX, AZ, SUFFIX = 128.020933, 37.868521, 29, 8, ''
def to_game(lon, lat): return (AX + (lon - LON) * 88000 / 10, AZ - (lat - LAT) * 111000 / 10)
CLIP = box(-68, -68, 68, 68)

def bake(path, tol, min_area):
    feats = json.load(open(path))['features']
    gs = []
    for f in feats:
        s = shape(f['geometry'])
        g = shapely.transform(s, lambda a: [to_game(x, y) for x, y in a])
        gs.append(make_valid(g))          # 꼬인 도형은 buffer(0)으로 고치면 면이 번지므로 make_valid로 고친다
    u = unary_union(gs).intersection(CLIP).simplify(tol)
    def flat(g):
        return [q for h in g.geoms for q in flat(h)] if hasattr(g, 'geoms') else [g]
    polys = [p for p in flat(u) if p.geom_type == 'Polygon' and p.area >= min_area]
    q = lambda ring: [round(c * 10) for xy in list(ring.coords)[:-1] for c in xy]
    return [{'o': q(p.exterior), 'h': [q(i) for i in p.interiors]} for p in polys]

roads = bake(sys.argv[1], 0.15, 1.0)
rivers = bake(sys.argv[2], 0.5, 3.0)
print('// 자동 생성: tools/bake_roads_rivers.py. 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...], 게임 1칸 = 10m')
print('// 도로: 행정안전부 도로명주소 실폭도로(라이선스 확인 필요) / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)')
print('export const %sROADS =' % SUFFIX + ' ' + json.dumps(roads, separators=(',', ':')) + ';')
print('export const %sRIVERS =' % SUFFIX + ' ' + json.dumps(rivers, separators=(',', ':')) + ';')
