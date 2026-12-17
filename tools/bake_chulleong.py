"""철정리 후보 건물(가게로 쓸 만한 용도)을 게임용 작은 표로 굽는 스크립트.

사용법(파이썬 3 + shapely 필요):
  python tools/bake_chulleong.py duchon-buildings.geojson > src/chulleong-data.js

- 건물 3,674동 전체가 아니라, 철정리 중심 약 1.4km 안의 '가게·시설 용도' 건물만 후보로 담는다(주택·창고·축사 제외).
- 기준점(철정리 중심 근처): 경도 127.98968, 위도 37.80212 = 게임 좌표 (0, 0). 1칸 = 10m (위도 1도 111km, 경도 1도 88km).
- 좌표는 0.1칸(1m) 단위 정수. 건물 데이터: 국토교통부 GIS건물통합정보(브이월드), CC BY
"""
import sys, json
from shapely.geometry import shape, box
import shapely

LON0, LAT0 = 127.98968, 37.80212
USES = ('제1종근린생활시설', '제2종근린생활시설', '근린생활시설', '판매시설', '운수시설', '숙박시설', '문화및집회시설', '교육연구시설', '공공용시설', '종교시설', '노유자시설', '업무시설')
SHORT = {'제1종근린생활시설': '1종근생', '제2종근린생활시설': '2종근생', '근린생활시설': '근생', '판매시설': '판매', '운수시설': '운수', '숙박시설': '숙박', '문화및집회시설': '문화집회', '교육연구시설': '교육', '공공용시설': '공공', '종교시설': '종교', '노유자시설': '노유자', '업무시설': '업무'}
CLIP = box(-70, -70, 70, 70)
def to_game(lon, lat): return ((lon - LON0) * 8800, -(lat - LAT0) * 11100)

out = []
for f in json.load(open(sys.argv[1]))['features']:
    p = f['properties']
    if not p['addr'].endswith('철정리') or p['use'] not in USES or p['area'] <= 0: continue
    s = shapely.transform(shape(f['geometry']), lambda a: [to_game(x, y) for x, y in a]).buffer(0)
    if not CLIP.contains(s.centroid): continue
    s = s.simplify(0.1)
    if s.geom_type != 'Polygon': continue
    ring = [round(c * 10) for xy in list(s.exterior.coords)[:-1] for c in xy]
    out.append({'no': p['no'], 'use': SHORT[p['use']], 'area': round(p['area']), 'p': ring})
out.sort(key=lambda b: (b['p'][1], b['p'][0]))   # 북쪽(위)에서 남쪽으로, 번호 부여 기준
print('// 자동 생성: tools/bake_chulleong.py. 철정리 후보 건물(가게 용도만). 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...]')
print('// 건물 데이터: 국토교통부 GIS건물통합정보(브이월드), CC BY. 이 건물이 어떤 가게인지는 데이터에 없어 사용자가 골라 정한다.')
print('export const CHULLEONG = ' + json.dumps({'lon': LON0, 'lat': LAT0}) + ';')
print('export const CANDIDATES = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';')
