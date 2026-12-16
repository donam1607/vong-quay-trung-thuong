const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const Draw = require('../draw.js');

const random = [null, null, null];
const tier = (name, count, ...winners) => ({ name, count, winners });
const config = {
  min: 1, max: 250, locks: random,
  prizes: [tier('Giải ba', 3, 5), tier('Giải nhì', 2), tier('Giải nhất', 1)]
};

test('Load as a classic browser script without a bundler', () => {
  const page = { crypto: globalThis.crypto };
  page.window = page;
  runInNewContext(readFileSync(require.resolve('../draw.js'), 'utf8'), page);
  assert.equal(page.Draw.validate(config), null);
  assert.equal(page.Draw.pick(page.Draw.eligible(1, 250, [0, 2, 7])), 27);
});

test('Display all tickets as three digits, including leading zeros', () => {
  assert.deepEqual([0, 1, 9, 10, 100, 250, 999].map(Draw.format),
    ['000', '001', '009', '010', '100', '250', '999']);
});

test('The default range is inclusive and sorted. Already drawn numbers stay excluded', () => {
  const all = Draw.eligible(1, 250, random, []);
  assert.deepEqual(all, Array.from({ length: 250 }, (_, i) => i + 1));
  assert.deepEqual(Draw.eligible(1, 6, random, [1, 3, 6]), [2, 4, 5]);
  assert.deepEqual(Draw.eligible(0, 0, random), [0]);
  assert.deepEqual(Draw.eligible(999, 999, random), [999]);
});

test('Locks preserve position and zero, even near a range boundary', () => {
  assert.deepEqual(Draw.eligible(1, 250, [null, 0, 5], [105]), [5, 205]);
  assert.deepEqual(Draw.eligible(98, 104, [1, 0, null]), [100, 101, 102, 103, 104]);
  assert.deepEqual(Draw.eligible(1, 250, [2, 5, 0]), [250]);
  assert.deepEqual(Draw.eligible(1, 250, [2, 5, 1]), []);
  assert.deepEqual(Draw.eligible(1, 250, [0, 0, 1], [1]), []);
  assert.deepEqual(Draw.eligible(0, 250, [0, 0, 0]), [0]);
});

test('Unusable ranges and locks fail closed', () => {
  for (const [min, max] of [[0, 1000], [-1, 2], [10, 9], [1.25, 20], [1, Infinity], ['1', 250]]) {
    assert.deepEqual(Draw.eligible(min, max, random), []);
    assert.ok(Draw.validate({ ...config, min, max }));
  }
  for (const locks of [null, [], new Array(3), [0, 0, '1'], [10, 0, 0], [-1, null, 0]]) {
    assert.deepEqual(Draw.eligible(0, 999, locks), []);
    assert.ok(Draw.validate({ ...config, locks }));
  }
});

test('Reject biased random samples before selecting a ticket', t => {
  const samples = [0xffffffff, 0xfffffffe, 0, 1];
  t.mock.method(globalThis.crypto, 'getRandomValues', buffer => {
    buffer[0] = samples.shift();
    return buffer;
  });
  assert.equal(Draw.pick([]), null);
  assert.equal(Draw.pick([10, 20, 30]), 30);
  assert.equal(Draw.pick([10, 20, 30]), 10);
  assert.equal(Draw.pick([10, 20, 30]), 20);
  assert.equal(samples.length, 0);
});

test('Validate the lock for the next draw only. Finished events may keep exhausted locks', () => {
  assert.equal(Draw.validate(config), null);
  assert.equal(Draw.validate({ ...config, locks: [2, 5, 0] }), null);
  assert.ok(Draw.validate({ ...config, locks: [0, 0, 5] }));
  assert.ok(Draw.validate({ ...config, locks: [2, 5, 1] }));
  const finished = { min: 0, max: 0, locks: [0, 0, 0], prizes: [tier('A', 1, 0)] };
  assert.equal(Draw.validate(finished), null);
  assert.equal(Draw.next(finished.prizes), -1);
});

test('Reject invalid prize lists, duplicate labels, duplicates and winners outside the range', () => {
  for (const prizes of [
    [], [null], [tier(' ', 1)], [tier('Giải  Ba', 1), tier(' giải ba ', 1)],
    [tier('A', 1.25)], [tier('A', 0)], [tier('A', -1)], [tier('A', 250), tier('B', 1)],
    [tier('A', 1, 1, 2)], [tier('A', 2, 2, 2)], [tier('A', 1, 5), tier('B', 1, 5)],
    [tier('A', 1, 0)], [tier('A', 1, 251)], [tier('A', 1, '2')], [{ name: 'A', count: 1 }]
  ]) assert.ok(Draw.validate({ ...config, prizes }));
});

test('A complete event fills each tier in sequence and never repeats a winner', () => {
  const session = { min: 0, max: 249, locks: random, prizes: [tier('A', 240), tier('B', 9), tier('C', 1)] };
  const used = [];
  for (let turn = 0; turn < 250; turn++) {
    assert.equal(Draw.validate(session), null);
    const index = Draw.next(session.prizes);
    assert.equal(index, turn < 240 ? 0 : turn < 249 ? 1 : 2);
    const ticket = Draw.pick(Draw.eligible(session.min, session.max, session.locks, used));
    assert.ok(Number.isInteger(ticket));
    session.prizes[index].winners.push(ticket);
    used.push(ticket);
  }
  assert.equal(new Set(used).size, 250);
  assert.equal(Draw.next(session.prizes), -1);
  assert.equal(Draw.validate(session), null);
  assert.equal(Draw.pick(Draw.eligible(0, 249, random, used)), null);
});

test('Existing events without a plan keep using the digit locks', () => {
  const legacy = { ...config, locks: [null, 0, 5] };
  assert.equal(Draw.validate(legacy), null);
  assert.equal(Draw.scheduled(legacy), null);
  assert.deepEqual(Draw.candidates(legacy), [105, 205]);
});

test('A scheduled ticket including 000 overrides the digit locks and survives reset', () => {
  const prize = { ...tier('A', 2), plan: [0] };
  const session = { min: 0, max: 5, locks: [0, 0, 4], prizes: [prize] };
  assert.equal(Draw.validate(session), null);
  assert.equal(Draw.scheduled(session), 0);
  assert.deepEqual(Draw.candidates(session), [0]);
  prize.winners.push(0);
  assert.equal(Draw.scheduled(session), null);
  assert.deepEqual(Draw.candidates(session), [4]);
  prize.winners.push(4);
  assert.equal(Draw.validate(session), null);
  assert.equal(Draw.scheduled(session), null);
  assert.deepEqual(Draw.candidates(session), []);
  prize.winners = [];
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session), [0]);
});

test('Random draws reserve future assignments within the current tier and across tiers', () => {
  const session = {
    min: 0, max: 5, locks: random,
    prizes: [
      { ...tier('A', 3, 2), plan: [2, null, 1] },
      { ...tier('B', 2), plan: [null, 0] },
      { ...tier('C', 1), plan: [4] }
    ]
  };
  for (const options of [[3, 5], [1], [5], [0], [4]]) {
    assert.equal(Draw.validate(session), null);
    assert.deepEqual(Draw.candidates(session), options);
    const active = session.prizes[Draw.next(session.prizes)];
    active.winners.push(options[0]);
  }
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session), []);
});

test('Reject locks that would consume a future prize', () => {
  const session = { ...config, locks: [0, 0, 1], prizes: [{ ...tier('A', 2), plan: [null, 1] }] };
  assert.ok(Draw.validate(session));
  assert.deepEqual(Draw.candidates(session), []);
  session.locks = [0, 0, null];
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session), [2, 3, 4, 5, 6, 7, 8, 9]);
});

test('Reject malformed plans, out-of-range values, duplicates and conflicts with previous draws', () => {
  for (const plan of [null, 6, {}, new Array(1), [1, null, null], [0], [251], ['12'], [2.5], [4, 4]]) {
    assert.ok(Draw.validate({ ...config, prizes: [{ ...tier('A', 2), plan }] }));
  }
  for (const prizes of [
    [{ ...tier('A', 2, 4), plan: [5] }],
    [{ ...tier('A', 2, 4), plan: [null, 4] }],
    [{ ...tier('A', 1), plan: [7] }, { ...tier('B', 1), plan: [7] }],
    [{ ...tier('A', 1), plan: [7] }, tier('B', 1, 7)],
    [tier('A', 1, 7), { ...tier('B', 1), plan: [7] }]
  ]) assert.ok(Draw.validate({ ...config, prizes }));
});

test('Digit masks preserve leading zeroes, wildcard positions and legacy integers', () => {
  assert.deepEqual(Draw.digits(), random);
  assert.deepEqual(Draw.digits(null), random);
  assert.deepEqual(Draw.digits(0), [0, 0, 0]);
  assert.deepEqual(Draw.digits(17), [0, 1, 7]);
  assert.deepEqual(Draw.digits(905), [9, 0, 5]);
  const mask = [null, 0, 2];
  const copy = Draw.digits(mask);
  assert.deepEqual(copy, mask);
  copy[0] = 5;
  assert.equal(mask[0], null);
  for (const invalid of [[null], [null, null, null, null], [0, 1, '2'], [0, 1, 10], [0, -1, null]]) {
    assert.ok(Draw.validate({ ...config, prizes: [{ ...tier('Bad', 1), plan: [invalid] }] }));
  }
});

test('A selected tier can be drawn before an earlier one. Partial winners keep their plan after undo', () => {
  const first = { ...tier('A', 2, 5), plan: [[0, null, 5], [0, 1, null]] };
  const last = { ...tier('B', 1), plan: [[null, null, 5]] };
  const session = { min: 0, max: 25, locks: random, prizes: [first, last] };
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session, 1), [15, 25]);
  assert.deepEqual(Draw.candidates(session, -1), []);
  assert.deepEqual(Draw.candidates(session, 2), []);
  last.winners.push(15);
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session, 1), []);
  assert.deepEqual(Draw.candidates(session, 0), [10, 11, 12, 13, 14, 16, 17, 18, 19]);
  last.winners.pop();
  assert.deepEqual(Draw.candidates(session, 1), [15, 25]);
  assert.ok(Draw.candidates(session).includes(15));
  first.winners[0] = 8;
  assert.ok(Draw.validate(session));
});

test('Reject overlapping plans when all entries match individually but the union is too small', () => {
  // The two ranges 000..009 and ?00 intersect on 000. In 000..100 only
  // 11 distinct tickets satisfy either, so 12 constrained turns cannot fit.
  const session = {
    min: 0, max: 100, locks: random,
    prizes: [
      tier('Free', 1),
      { ...tier('A', 10), plan: Array(10).fill([0, 0, null]) },
      { ...tier('B', 2), plan: Array(2).fill([null, 0, 0]) }
    ]
  };
  assert.ok(Draw.validate(session));
  for (const i of [0, 1, 2]) assert.deepEqual(Draw.candidates(session, i), []);
  session.prizes[1].plan.pop();
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session, 0), Array.from({ length: 90 }, (_, i) => i + 10));
  assert.deepEqual(Draw.candidates(session, 1), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(Draw.candidates(session, 2), [0, 100]);
});

test('Compare every legal choice with exhaustive matching on a small intersecting ticket pool', () => {
  const pool = [0, 1, 10, 11];
  const used = tier('Done', 8, 2, 3, 4, 5, 6, 7, 8, 9);
  const patterns = [null, 0, [0, 0, null], [0, 1, null], [null, null, 0], [null, null, 1]];
  function bruteForce(plan) {
    const possible = plan.map(() => new Set());
    const chosen = [];
    function search(i) {
      if (i === plan.length) {
        chosen.forEach((n, j) => possible[j].add(n));
        return;
      }
      const mask = plan[i];
      for (const n of pool) {
        if (chosen.includes(n)) continue;
        if (typeof mask === 'number' && mask !== n) continue;
        if (Array.isArray(mask) && mask.some((d, k) => d !== null && d !== +Draw.format(n)[k])) continue;
        chosen.push(n);
        search(i + 1);
        chosen.pop();
      }
    }
    search(0);
    return possible.map(set => [...set].sort((a, b) => a - b));
  }
  for (const size of [3, 4]) {
    for (let code = 0; code < patterns.length ** size; code++) {
      const plan = Array.from({ length: size }, (_, i) => patterns[Math.floor(code / patterns.length ** i) % patterns.length]);
      const prizes = [...plan.map((mask, i) => ({ ...tier(String(i), 1), plan: [mask] })), used];
      const session = { min: 0, max: 11, locks: random, prizes };
      const expected = bruteForce(plan);
      assert.equal(Draw.validate(session) === null, expected[0].length > 0);
      expected.forEach((allowed, i) => assert.deepEqual(Draw.candidates(session, i), allowed, JSON.stringify({ plan, i })));
    }
  }
});

test('All 1000 draws are possible in arbitrary tier order with overlapping digit constraints', () => {
  const prizes = Array.from({ length: 10 }, (_, h) => ({
    ...tier(String(h), 100),
    plan: Array.from({ length: 100 }, (_, i) =>
      i % 3 === 0 ? [h, null, null] : i % 3 === 1 ? [null, Math.floor(i / 10), null] : [null, null, i % 10])
  }));
  const session = { min: 0, max: 999, locks: random, prizes };
  assert.equal(Draw.validate(session), null);
  const seen = new Set();
  for (let turn = 0; turn < 1000; turn++) {
    const index = (turn * 7 + 3) % 10;
    const options = Draw.candidates(session, index);
    assert.ok(options.length > 0);
    const n = options[(turn * 17) % options.length];
    assert.ok(!seen.has(n));
    const mask = prizes[index].plan[prizes[index].winners.length];
    assert.ok(mask.every((d, i) => d === null || d === +Draw.format(n)[i]));
    seen.add(n);
    prizes[index].winners.push(n);
  }
  assert.equal(seen.size, 1000);
  assert.equal(Draw.validate(session), null);
  assert.deepEqual(Draw.candidates(session), []);
});
