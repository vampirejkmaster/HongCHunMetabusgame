"""국토지리정보원 공개 DEM(90m)에서 자은리 주변 높낮이를 게임용 작은 표로 굽는 스크립트.

사용법(파이썬 3 + rasterio, scipy, pyproj 필요):
  python tools/bake_terrain.py <DEM .img 경로> > src/terrain-data.js

- 기준점: 홍천농협 두촌지점(자은장터길 16-1) 위도 37.868521, 경도 128.020933
- 게임 좌표 x=29, z=8 이 기준점이다. 게임 1칸 = 실제 10m, 위로 1.4배 과장(VS).
- 게임 땅 가로세로 140칸(= 실제 1.4km)을 2칸 간격으로 71x71개 높이로 저장한다.
"""
import sys, json
import numpy as np, rasterio
from pyproj import Transformer
from scipy.ndimage import map_coordinates

LON, LAT = 128.020933, 37.868521
ANCHOR_X, ANCHOR_Z = 29, 8      # 기준점이 놓이는 게임 좌표
METERS_PER_UNIT = 10
VS = 1.4                         # 세로 과장 배율
STEP, HALF = 2, 70

d = rasterio.open(sys.argv[1]); a = d.read(1).astype(float); b = d.bounds
X0, Y0 = Transformer.from_crs(4326, d.crs.to_epsg() or 5179, always_xy=True).transform(LON, LAT)
def sample(E, N):  # 부드럽게 이어 붙이기(3차 보간)
    return map_coordinates(a, [(b.top - N) / 90 - 0.5, (E - b.left) / 90 - 0.5], order=3, mode='nearest')
e0 = float(sample(np.array([X0]), np.array([Y0]))[0])
xs = np.arange(-HALF, HALF + 0.1, STEP)
X, Z = np.meshgrid(xs, xs)
H = (sample(X0 + (X - ANCHOR_X) * METERS_PER_UNIT, Y0 - (Z - ANCHOR_Z) * METERS_PER_UNIT) - e0) / METERS_PER_UNIT * VS
print('// 자동 생성: tools/bake_terrain.py. 국토지리정보원 공개 DEM(90m) 기반, 지형: 국토지리정보원')
print('// 기준 고도(농협 앞) = %.1fm. 높이는 게임 단위(1칸=10m, 세로 %.1f배)' % (e0, VS))
print('export const TERRAIN = ' + json.dumps({'x0': -HALF, 'step': STEP, 'n': len(xs), 'data': [round(float(v), 2) for v in H.ravel()]}) + ';')
