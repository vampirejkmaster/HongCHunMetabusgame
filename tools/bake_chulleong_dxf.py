"""철정리의 마을 안 길과 작은 물길(선)을 국가 수치지형도 DXF에서 굽는 스크립트.

사용법(파이썬 3, 추가 설치 없음):
  python tools/bake_chulleong_dxf.py 37704080.dxf 37704090.dxf > src/chulleong-lanes-data.js

- 1:5,000 도엽(좌표계 EPSG:5186). A0023210 = 마을 안 길 중심선, E0022112 = 작은 물길 선.
- 큰 도로·하천 면은 chulleong-roads-data.js 에 이미 있어요. 여기서는 선만 더해요.
- 기준점과 축척은 bake_chulleong.py 와 같아요(게임 1칸 = 10m). 땅(±68칸) 밖은 버리고 1m 오차로 단순화.
"""
import sys, math, json

LON0, LAT0, LIMIT = 127.98968, 37.80212, 68
LAYERS = {'A0023210': 'LANES', 'E0022112': 'STREAMS'}

def to_game(x, y):   # EPSG:5186(GRS80, 원점 38N 127E, 가산 200000·600000) → 게임 좌표
    a, f = 6378137.0, 1 / 298.257222101
    e2 = f * (2 - f); ep = e2 / (1 - e2); e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    k = 1 - e2/4 - 3*e2**2/64 - 5*e2**3/256
    def arc(p): return a * (k*p - (3*e2/8 + 3*e2**2/32 + 45*e2**3/1024)*math.sin(2*p) + (15*e2**2/256 + 45*e2**3/1024)*math.sin(4*p) - 35*e2**3/3072*math.sin(6*p))
    mu = (arc(math.radians(38)) + (y - 600000)) / (a * k)
    p = mu + (3*e1/2 - 27*e1**3/32)*math.sin(2*mu) + (21*e1**2/16 - 55*e1**4/32)*math.sin(4*mu) + 151*e1**3/96*math.sin(6*mu)
    C = ep*math.cos(p)**2; T = math.tan(p)**2; N = a/math.sqrt(1 - e2*math.sin(p)**2); R = a*(1 - e2)/(1 - e2*math.sin(p)**2)**1.5; d = (x - 200000)/N
    lat = p - (N*math.tan(p)/R)*(d**2/2 - (5 + 3*T + 10*C - 4*C**2 - 9*ep)*d**4/24)
    lon = 127 + math.degrees((d - (1 + 2*T + C)*d**3/6 + (5 - 2*C + 28*T - 3*C**2 + 8*ep + 24*T**2)*d**5/120)/math.cos(p))
    return ((lon - LON0) * 8800, -(math.degrees(lat) - LAT0) * 11100)

def polylines(path):   # LWPOLYLINE 만 읽어요: (레이어, 점 목록, 닫힘)
    cur = None
    with open(path, encoding='cp949', errors='replace') as fh:
        while True:
            c, v = fh.readline(), fh.readline()
            if not v: break
            c, v = c.strip(), v.strip()
            if c == '0':
                if cur: yield cur
                cur = {'layer': '', 'pts': [], 'closed': False} if v == 'LWPOLYLINE' else None
            elif cur:
                if c == '8': cur['layer'] = v
                elif c == '70': cur['closed'] = bool(int(v) & 1)
                elif c == '10': cur['pts'].append([float(v), 0.0])
                elif c == '20' and cur['pts']: cur['pts'][-1][1] = float(v)

def simplify(pts, tol):   # Douglas-Peucker
    if len(pts) < 3: return pts
    (ax, az), (bx, bz) = pts[0], pts[-1]
    L = math.hypot(bx - ax, bz - az)
    dist = [abs((bx - ax)*(z - az) - (bz - az)*(x - ax))/L if L else math.hypot(x - ax, z - az) for x, z in pts[1:-1]]
    i = max(range(len(dist)), key=dist.__getitem__) + 1
    return simplify(pts[:i+1], tol)[:-1] + simplify(pts[i:], tol) if dist[i-1] > tol else [pts[0], pts[-1]]

out = {name: [] for name in LAYERS.values()}
for path in sys.argv[1:]:
    for e in polylines(path):
        if e['layer'] not in LAYERS: continue
        pts = [to_game(x, y) for x, y in e['pts']]
        if e['closed']: pts.append(pts[0])
        # 땅 밖으로 나간 부분은 잘라 여러 토막으로
        run = []
        for p in pts + [(1e9, 1e9)]:
            if abs(p[0]) <= LIMIT and abs(p[1]) <= LIMIT: run.append(p); continue
            if len(run) > 1: out[LAYERS[e['layer']]].append([round(c * 10) for q in simplify(run, 0.1) for c in q])
            run = []

print('// 자동 생성: tools/bake_chulleong_dxf.py. 좌표는 0.1칸(=1m) 단위 정수 [x,z,x,z,...], 선 하나가 한 배열')
print('// 출처: 국토지리정보원 수치지형도 1:5,000 (도엽 37704080·37704090)')
for name, lines in out.items():
    print('export const CL_%s = %s;' % (name, json.dumps(lines, separators=(',', ':'))))
