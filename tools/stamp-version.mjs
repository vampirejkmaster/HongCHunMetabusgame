// 사이트 파일 내용으로 버전 번호(해시)를 만들어 version.json·index.html에 도장 찍기.
// 사용: node tools/stamp-version.mjs         (찍기)
//       node tools/stamp-version.mjs --check (최신인지 검사만, 다르면 종료코드 1)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STAMP_RE = /<meta name="hc-version" content="[^"]*" \/>\n  /;
const VER_RE = /(src\/main\.js|style\.css|updater\.js)\?v=[A-Za-z0-9]+/g;

function walk(dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const rel = (p) => p.slice(root.length + 1).split('\\').join('/');

export function compute() {
  const files = [...walk(join(root, 'src')), ...walk(join(root, 'assets')), ...walk(join(root, 'vendor'))].map(rel);
  files.push('style.css', 'updater.js');
  const h = createHash('sha256');
  for (const f of files) { h.update(f); h.update(readFileSync(join(root, f))); }
  // index.html은 도장·?v= 부분을 뺀 내용으로 계산
  h.update(readFileSync(join(root, 'index.html'), 'utf8').replace(STAMP_RE, '').replace(VER_RE, '$1'));
  const version = h.digest('hex').slice(0, 10);
  // 갱신 때 다시 받을 코드 파일 목록(옛 캐시 덮어쓰기용)
  return { version, files: files.filter((f) => f.startsWith('src/')) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const info = compute();
  const idxPath = join(root, 'index.html');
  let idx = readFileSync(idxPath, 'utf8');
  idx = idx.replace(STAMP_RE, '');
  idx = idx.replace('<title>', `<meta name="hc-version" content="${info.version}" />\n  <title>`);
  idx = idx.replace(VER_RE, `$1?v=${info.version}`);
  const json = JSON.stringify(info, null, 1) + '\n';
  if (process.argv.includes('--check')) {
    const ok = idx === readFileSync(idxPath, 'utf8') && json === readFileSync(join(root, 'version.json'), 'utf8');
    console.log(ok ? `version OK (${info.version})` : '버전 도장이 오래됐어요: node tools/stamp-version.mjs 를 실행하세요');
    process.exit(ok ? 0 : 1);
  }
  writeFileSync(idxPath, idx);
  writeFileSync(join(root, 'version.json'), json);
  console.log('stamped', info.version);
}
