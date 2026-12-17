"""도로·하천 실제 모양을 게임용 아주 작은 표로 굽는 스크립트.

사용법(파이썬 3 + shapely 필요):
  python tools/bake_roads_rivers.py roads.geojson rivers.geojson > src/roads-data.js

- 기준점: 두촌농협 37.868521, 128.020933 = 게임 좌표 (29, 8), 1칸 = 10m (bake_terrain.py와 같음)
- 게임 땅(±68칸) 밖은 버리고, 도로는 1.5m, 하천은 5m 오차로 단순화한다. 좌표는 0.1칸(1m) 단위 정수.
- 도로: 행정안전부 도로명주소 실폭도로 / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)
"""
import sys, json
from shapely.geometry import shape, box
from shapely.ops import unary_union
import shapely

LON, LAT = 128.020933, 37.868521
def to_game(lon, lat): return (29 + (lon - LON) * 88000 / 10, 8 - (lat - LAT) * 111000 / 10)
MAX_ROAD_FEATURE_M2 = 100000
CLIP = box(-68, -68, 68, 68)

def bake(path, tol, min_area, max_m2=float("inf")):
    feats = json.load(open(path))['features']
    gs = []
    for f in feats:
        s = shape(f['geometry'])
        if s.area * 111000 * 88000 > max_m2: continue   # 원본의 거대한 '면 전체' 도형(길이 아닌 동네 전체를 덮음)은 제외
        gs.append(shapely.transform(s, lambda a: [to_game(x, y) for x, y in a]).buffer(0))
    u = unary_union(gs).intersection(CLIP).simplify(tol)
    polys = [p for p in (u.geoms if hasattr(u, 'geoms') else [u]) if p.geom_type == 'Polygon' and p.area >= min_area]
    q = lambda ring: [round(c * 10) for xy in list(ring.coords)[:-1] for c in xy]
    return [{'o': q(p.exterior), 'h': [q(i) for i in p.interiors]} for p in polys]

roads = bake(sys.argv[1], 0.15, 1.0, MAX_ROAD_FEATURE_M2)
rivers = bake(sys.argv[2], 0.5, 3.0)
print('// 자동 생성: tools/bake_roads_rivers.py. 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...], 게임 1칸 = 10m')
print('// 도로: 행정안전부 도로명주소 실폭도로(라이선스 확인 필요) / 하천: 국토지리정보원 국가기본도 실폭하천(CC BY)')
print('export const ROADS = ' + json.dumps(roads, separators=(',', ':')) + ';')
print('export const RIVERS = ' + json.dumps(rivers, separators=(',', ':')) + ';')
