import assert from 'assert';
import { replay, validate, nextPicks } from './engine.js';
const ball = (x = {}) => ({ s: 0, n: 1, b: 0, kind: 'bat', runs: 0, wicket: '', ...x });
const s = replay([ball({ runs: 4 }), ball({ kind: 'wd', runs: 1 }), ball({ kind: 'nb', runs: 6 })]);
assert.deepStrictEqual([s.runs, s.legal, s.extras, s.freeHit], [13, 1, 3, true]);
assert.ok(validate(s, ball({ wicket: 'Bowled', out: 0 })));
const over = replay(Array(6).fill(ball()));
assert.deepStrictEqual(nextPicks(ball(), over), { striker: 1, non: 0, bowler: null });
console.log('All scoring tests passed');
