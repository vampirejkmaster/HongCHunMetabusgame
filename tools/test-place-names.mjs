import assert from 'node:assert/strict';
import { buildingName, regionShort } from '../src/place-names.js';
assert.equal(buildingName('화촌면', 'school'), '화촌초등학교');
assert.equal(buildingName('두촌면', 'coop'), '두촌농협');
assert.equal(buildingName('영귀미면', 'terminal'), '영귀미버스터미널');
assert.equal(buildingName('내면', 'estate'), '내면부동산');
assert.equal(regionShort('홍천읍'), '홍천읍');
console.log('ok place-names');
