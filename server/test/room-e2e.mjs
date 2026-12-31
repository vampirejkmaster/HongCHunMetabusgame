// 로컬 서버(npx wrangler dev --port 8787) 를 띄운 뒤: npm i ws && node server/test/room-e2e.mjs
import WebSocket from 'ws';
const URL='ws://localhost:8787/room/duchon';
const O={headers:{Origin:'http://localhost:8080'}};
const open=(id,name,who='',rank='')=>new Promise((res,rej)=>{const w=new WebSocket(`${URL}?id=${id}&name=${encodeURIComponent(name||'')}&who=${who}&rank=${rank}`,O);w.log=[];w.on('message',m=>{const s=String(m); if(s==='pong'){w.pong=1;return;} w.log.push(JSON.parse(s));});w.on('open',()=>res(w));w.on('error',rej);w.on('unexpected-response',(q,r)=>rej(new Error('http '+r.statusCode)));});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=true; const check=(c,m)=>{console.log(c?'PASS':'FAIL',m); if(!c) ok=false;};
const a=await open('aaaaaaaa11','철수','woman',8); const b=await open('bbbbbbbb22','씨발놈','',encodeURIComponent('농부<b>'));
await sleep(200);
check(a.log[0].t==='hello'&&a.log[0].name==='철수','A hello name');
check(/^토박이-\d{4}$/.test(b.log[0].name),'B bad name -> auto: '+b.log[0].name);
const lotA=a.log[0].lot; check(Number.isInteger(lotA)&&Number.isInteger(b.log[0].lot)&&lotA!==b.log[0].lot,'different lots');
a.send(JSON.stringify({t:'pos',x:1,z:2,ry:0.5})); await sleep(200);
check(b.log.some(m=>m.t==='join'&&m.p.name==='철수'&&m.p.x===1&&m.p.who==='woman'&&m.p.rank===8),'B sees A join as woman with title number');
b.send(JSON.stringify({t:'pos',x:5,z:6,ry:1})); await sleep(200);
check(a.log.some(m=>m.t==='join'&&m.p.x===5&&m.p.who==='man'&&m.p.rank===0),'A sees B join, default man, bad rank becomes 0');
a.send(JSON.stringify({t:'pos',x:3,z:4,ry:0})); await sleep(150);
check(b.log.some(m=>m.t==='pos'&&m.x===3),'B sees A move');
a.send(JSON.stringify({t:'pos',x:9,z:9,ry:0})); a.send(JSON.stringify({t:'pos',x:10,z:10,ry:0})); await sleep(150);
check(!b.log.some(m=>m.x===10),'rate limit drops fast pos');
a.send(JSON.stringify({t:'pos',x:1e9,z:0,ry:0})); await sleep(150);
check(!b.log.some(m=>m.x===1e9),'out of range dropped');
a.send(JSON.stringify({t:'hi'})); await sleep(150);
check(b.log.some(m=>m.t==='hi'&&m.e===0),'wave relayed');
await sleep(1000); a.send(JSON.stringify({t:'hi',e:2})); await sleep(150);
check(b.log.some(m=>m.t==='hi'&&m.e===2),'emote relayed');
await sleep(1000); a.send(JSON.stringify({t:'hi',e:'<b>'})); await sleep(150);
check(b.log.filter(m=>m.t==='hi').at(-1).e===0,'bad emote becomes 0');
a.send(JSON.stringify({t:'name',name:'영희'})); await sleep(150);
check(b.log.some(m=>m.t==='name'&&m.name==='영희'),'rename relayed');
a.send(JSON.stringify({t:'name',name:'관리자'})); await sleep(150);
check(a.log.some(m=>m.t==='badname'),'impersonation name refused');
check(a.log.every(m=>!JSON.stringify(m).includes('aaaaaaaa11')) && b.log.every(m=>!JSON.stringify(m).includes('aaaaaaaa11')),'secret id never sent to others');
a.send('ping'); await sleep(150); check(a.pong===1,'ping auto-pong');
// reconnect replaces
const a2=await open('aaaaaaaa11','철수'); await sleep(300);
check(a.readyState===WebSocket.CLOSED||a.readyState===WebSocket.CLOSING,'old connection replaced');
check(a2.log[0].lot===lotA,'same lot after reconnect');
b.close(); await sleep(200);
check(a2.log[0].players[0]?.rank===0,'hello has the title number');
check(a2.log[0].players.length===1&&/^토박이-/.test(a2.log[0].players[0].name),'hello lists the other player');
// 정원·채널은 server/test/channel-e2e.mjs 에서 본다
check(a2.log[0].ch===1,'first players share channel 1');
// origin / bad requests
try{ await new Promise((res,rej)=>{const w=new WebSocket(URL+'?id=eeeeeeee55',{headers:{Origin:'https://evil.example'}});w.on('open',res);w.on('unexpected-response',(q,r)=>rej(r.statusCode));w.on('error',rej);}); check(false,'evil origin blocked'); }catch(e){ check(String(e).includes('403'),'evil origin blocked: '+e); }
try{ await open('x','z'); check(false,'bad id'); }catch(e){ check(String(e).includes('400'),'bad id rejected: '+e.message); }
console.log(ok?'ALL OK':'SOME FAILED'); process.exit(0);
