(function () {
  'use strict';

  const format = number => String(number).padStart(3, '0');
  const next = prizes => prizes.findIndex(prize => prize.winners.length < prize.count);
  const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const validRange = (min, max) => inRange(min, 0, 999) && inRange(max, min, 999);
  const validLocks = locks => Array.isArray(locks) && locks.length === 3 &&
    [0, 1, 2].every(i => locks[i] === null || inRange(locks[i], 0, 9));

  const allDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  function digits(value) {
    if (validLocks(value)) return value.slice();
    if (inRange(value, 0, 999)) return [Math.floor(value / 100), Math.floor(value / 10) % 10, value % 10];
    return [null, null, null];
  }

  function eligible(min, max, locks, used = []) {
    if (!validRange(min, max) || !validLocks(locks)) return [];
    const excluded = used instanceof Set ? used : new Set(used);
    const result = [];
    const [hundreds, tens, units] = locks.map(d => d === null ? allDigits : [d]);
    for (const h of hundreds) for (const t of tens) for (const u of units) {
      const ticket = h * 100 + t * 10 + u;
      if (ticket >= min && ticket <= max && !excluded.has(ticket)) result.push(ticket);
    }
    return result;
  }

  function scheduled({ prizes }, index = next(prizes)) {
    const prize = prizes[index];
    return prize?.plan?.[prize.winners.length] ?? null;
  }

  // Match the other constrained turns to distinct tickets. Identical digit
  // patterns share a node and a capacity. Unrestricted turns take any leftovers.
  function safeOptions(options, groups) {
    if (!options.length || !groups.length) return options;
    const owner = new Array(1000);
    function assign(group, visited) {
      if (visited.has(group)) return false;
      visited.add(group);
      const open = group.options.find(n => !owner[n]);
      if (open !== undefined) {
        owner[open] = group;
        return true;
      }
      for (const n of group.options) {
        if (assign(owner[n], visited)) {
          owner[n] = group;
          return true;
        }
      }
      return false;
    }
    groups.sort((a, b) => a.options.length - b.options.length);
    for (const group of groups) {
      for (let i = 0; i < group.count; i++) {
        if (!assign(group, new Set())) return [];
      }
    }

    // A matched ticket is safe iff its owner can move along an alternating
    // path to a free ticket. One reverse traversal finds every such owner.
    const movable = new Set();
    for (const group of groups) {
      for (const n of group.options) {
        if (!owner[n]) movable.add(group);
        else if (owner[n] !== group) owner[n].neighbors.push(group);
      }
    }
    for (const group of movable) {
      for (const neighbor of group.neighbors) movable.add(neighbor);
    }
    return options.filter(n => !owner[n] || movable.has(owner[n]));
  }

  function pick(candidates) {
    const size = candidates.length;
    if (!size) return null;
    // Reject the incomplete final block so each candidate has equal probability.
    const limit = Math.floor(2 ** 32 / size) * size;
    const sample = new Uint32Array(1);
    do {
      globalThis.crypto.getRandomValues(sample);
    } while (sample[0] >= limit);
    return candidates[sample[0] % size];
  }

  // Both entry points use the same checks, including when a different prize
  // is selected, a previous result is cleared or an old event is restored.
  function analyze(config, active) {
    const { min, max, prizes, locks = digits() } = config || {};
    if (!validRange(min, max)) {
      return 'Chọn khoảng số từ 000 đến 999. Số bắt đầu phải nhỏ hơn hoặc bằng số kết thúc.';
    }
    if (!Array.isArray(prizes) || !prizes.length) return 'Hãy thêm ít nhất một hạng giải.';
    if (!validLocks(locks)) return 'Mỗi ô cần chọn ngẫu nhiên hoặc một chữ số từ 0 đến 9.';

    const names = new Set();
    const used = new Set();
    let total = 0;
    for (const prize of prizes) {
      if (typeof prize?.name !== 'string' || !prize.name.trim()) return 'Vui lòng nhập đủ tên các hạng giải.';
      const name = prize.name.trim().normalize().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
      if (names.has(name)) return 'Tên các hạng giải không được trùng nhau.';
      names.add(name);

      if (!Number.isInteger(prize.count) || prize.count < 1) return 'Số lượng mỗi giải phải là số nguyên dương.';
      total += prize.count;
      if (!Array.isArray(prize.winners)) return 'Danh sách số trúng thưởng không hợp lệ.';
      if (prize.winners.length > prize.count) return 'Số lượng giải không thể ít hơn số đã trao.';
      for (const ticket of prize.winners) {
        if (!inRange(ticket, min, max)) return 'Khoảng số phải bao gồm tất cả các số đã trúng.';
        if (used.has(ticket)) return 'Một số chỉ được trúng thưởng một lần.';
        used.add(ticket);
      }
    }
    const capacity = max - min + 1;
    if (total > capacity) return `Tổng số giải vượt quá ${capacity} số trong khoảng đã chọn.`;
    if (active === undefined) active = next(prizes);
    const groups = new Map();
    for (const [index, { name, count, winners, plan = [] }] of prizes.entries()) {
      if (!Array.isArray(plan) || plan.length > count) {
        return `Danh sách số đặt trước của ${name} không hợp lệ hoặc vượt quá số lượt.`;
      }
      for (const [i, value] of plan.entries()) {
        if (value === null) continue;
        if (!validLocks(value) && !inRange(value, 0, 999)) {
          return `${name}, lượt ${i + 1} có chữ số không hợp lệ.`;
        }
        const mask = digits(value);
        if (i < winners.length) {
          const won = digits(winners[i]);
          if (mask.some((d, j) => d !== null && d !== won[j])) {
            return `${name}, lượt ${i + 1} đã trao cho số ${format(winners[i])}.`;
          }
          continue;
        }
        if (mask.every(d => d === null) || (index === active && i === winners.length)) continue;
        const key = mask.join(',');
        if (!groups.has(key)) groups.set(key, { options: eligible(min, max, mask, used), count: 0, neighbors: [] });
        const group = groups.get(key);
        if (++group.count > group.options.length) {
          return `${name}, lượt ${i + 1} không còn số phù hợp. Hãy kiểm tra khoảng số và các lượt đặt trước.`;
        }
      }
    }
    if (used.size === total) return [];
    if (!inRange(active, 0, prizes.length - 1) || prizes[active].winners.length >= prizes[active].count) {
      return 'Hãy chọn một hạng giải còn lượt quay.';
    }
    const mask = digits(scheduled(config, active) ?? locks);
    const options = eligible(min, max, mask, used);
    const safe = safeOptions(options, [...groups.values()]);
    return safe.length ? safe : 'Không đủ số phù hợp cho tất cả các lượt. Hãy kiểm tra khoảng số và các chữ số đã đặt.';
  }

  function candidates(config, index) {
    const result = analyze(config, index);
    return Array.isArray(result) ? result : [];
  }

  function validate(config) {
    const result = analyze(config);
    return Array.isArray(result) ? null : result;
  }

  const Draw = Object.freeze({ format, next, digits, eligible, scheduled, candidates, pick, validate });
  if (typeof module !== 'undefined' && module.exports) module.exports = Draw;
  else window.Draw = Draw;
})();
