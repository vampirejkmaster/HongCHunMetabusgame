"""철정리 가게 건물을 게임용 작은 표로 굽는 스크립트.

사용법(파이썬 3 + shapely 필요):
  python tools/bake_chulleong.py duchon-buildings.geojson > src/chulleong-data.js

- 건물 3,674동 전체가 아니라, 사용자가 지번으로 알려 준 가게 건물(NAMED)만 담는다.
- 기준점(철정리 중심 근처): 경도 127.98968, 위도 37.80212 = 게임 좌표 (0, 0). 1칸 = 10m (위도 1도 111km, 경도 1도 88km).
- 좌표는 0.1칸(1m) 단위 정수. 건물 데이터: 국토교통부 GIS건물통합정보(브이월드), CC BY
"""
import sys, json
from shapely.geometry import shape, box
import shapely

LON0, LAT0 = 127.98968, 37.80212
# 사용자가 알려 준 지번의 가게 이름 (지번, 용도 → 이름). 데이터에 상호가 없어 사용자가 알려 준 것만 적는다.
NAMED = {('847-2', '제2종근린생활시설'): '뚜레한우', ('1246-54', '단독주택'): '에덴슈퍼'}
CLIP = box(-70, -70, 70, 70)
def to_game(lon, lat): return ((lon - LON0) * 8800, -(lat - LAT0) * 11100)

out = []
for f in json.load(open(sys.argv[1]))['features']:
    p = f['properties']
    key = (p['no'], p['use'])
    if not p['addr'].endswith('철정리') or p['area'] <= 0: continue
    if key not in NAMED: continue
    s = shapely.transform(shape(f['geometry']), lambda a: [to_game(x, y) for x, y in a]).buffer(0)
    if not CLIP.contains(s.centroid): continue
    s = s.simplify(0.1)
    if s.geom_type != 'Polygon': continue
    ring = [round(c * 10) for xy in list(s.exterior.coords)[:-1] for c in xy]
    d = {'no': p['no'], 'use': p['use'], 'area': round(p['area']), 'p': ring}
    if key in NAMED: d['name'] = NAMED[key]
    out.append(d)
out.sort(key=lambda b: (b['p'][1], b['p'][0]))   # 북쪽(위)에서 남쪽으로, 번호 부여 기준
print('// 자동 생성: tools/bake_chulleong.py. 철정리 가게 건물(사용자가 지번으로 알려 준 곳만). 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...]')
print('// 건물 데이터: 국토교통부 GIS건물통합정보(브이월드), CC BY. 이 건물이 어떤 가게인지는 데이터에 없어 사용자가 지번으로 알려 준 것이다.')
print('export const CHULLEONG = ' + json.dumps({'lon': LON0, 'lat': LAT0}) + ';')
print('export const SHOP_BUILDINGS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';')
