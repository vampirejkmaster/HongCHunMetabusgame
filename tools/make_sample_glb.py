# 샘플 모델(태클박스) 만들기: python tools/make_sample_glb.py → assets/models/tacklebox.glb
# 규칙: 원점은 바닥 가운데, 1 단위 = 1m, 앞면 +Z, 압축 없음
import json, os, struct

FACES = [((1,0,0),[(1,-1,1),(1,-1,-1),(1,1,-1),(1,1,1)]), ((-1,0,0),[(-1,-1,-1),(-1,-1,1),(-1,1,1),(-1,1,-1)]),
         ((0,1,0),[(-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)]), ((0,-1,0),[(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1)]),
         ((0,0,1),[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]), ((0,0,-1),[(1,-1,-1),(-1,-1,-1),(-1,1,-1),(1,1,-1)])]
# (이름, 크기 w h d, 가운데 x y z, 색 RGB 선형값)
PARTS = [('body', (.6, .26, .34), (0, .13, 0), (.05, .22, .12)), ('lid', (.62, .08, .36), (0, .30, 0), (.09, .32, .18)),
         ('latch', (.08, .07, .02), (0, .25, .18), (.75, .5, .05)), ('handle', (.24, .04, .06), (0, .40, 0), (.03, .03, .03)),
         ('postL', (.04, .06, .06), (-.1, .36, 0), (.03, .03, .03)), ('postR', (.04, .06, .06), (.1, .36, 0), (.03, .03, .03))]

blob, views, accessors, meshes, nodes, materials = bytearray(), [], [], [], [], []

def add(data, fmt, kind, ctype, **extra):
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data) * struct.calcsize(fmt)})
    for v in data:
        blob.extend(struct.pack(fmt, *v) if isinstance(v, tuple) else struct.pack(fmt, v))
    blob.extend(b'\0' * (-len(blob) % 4))
    accessors.append({'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(data), 'type': kind, **extra})
    return len(accessors) - 1

for i, (name, size, at, rgb) in enumerate(PARTS):
    pos, nor, idx = [], [], []
    for n, corners in FACES:
        start = len(pos)
        pos += [tuple(c[k] * size[k] / 2 for k in range(3)) for c in corners]
        nor += [n] * 4
        idx += [start, start + 1, start + 2, start, start + 2, start + 3]
    half = [s / 2 for s in size]
    p = add(pos, '<3f', 'VEC3', 5126, min=[-h for h in half], max=half)
    q = add(nor, '<3f', 'VEC3', 5126)
    r = add(idx, '<H', 'SCALAR', 5123)
    materials.append({'pbrMetallicRoughness': {'baseColorFactor': [*rgb, 1], 'roughnessFactor': .9, 'metallicFactor': 0}})
    meshes.append({'primitives': [{'attributes': {'POSITION': p, 'NORMAL': q}, 'indices': r, 'material': i}]})
    nodes.append({'name': name, 'mesh': i, 'translation': list(at)})

doc = json.dumps({'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
                  'materials': materials, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}, separators=(',', ':')).encode()
doc += b' ' * (-len(doc) % 4)
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'models')
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, 'tacklebox.glb'), 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(doc) + 8 + len(blob)))
    f.write(struct.pack('<I4s', len(doc), b'JSON') + doc + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
