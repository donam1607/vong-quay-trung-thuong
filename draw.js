(function () {
  'use strict';

  const format = number => String(number).padStart(3, '0');
  const next = prizes => prizes.findIndex(prize => prize.winners.length < prize.count);
  const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  const validRange = (min, max) => inRange(min, 0, 999) && inRange(max, min, 999);
  const validLocks = locks => Array.isArray(locks) && locks.length === 3 &&
    [0, 1, 2].every(i => locks[i] === null || inRange(locks[i], 0, 9));

  function eligible(min, max, locks, used = []) {
    if (!validRange(min, max) || !validLocks(locks)) return [];
    const excluded = new Set(used);
    const candidates = [];
    for (let ticket = min; ticket <= max; ticket++) {
      if (excluded.has(ticket)) continue;
      const digits = format(ticket);
      if (locks.every((digit, i) => digit === null || digit === Number(digits[i]))) {
        candidates.push(ticket);
      }
    }
    return candidates;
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

  function validate(config) {
    const { min, max, prizes, locks } = config || {};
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
    if (used.size < total && !eligible(min, max, locks, used).length) {
      return 'Không còn số hợp lệ cho lượt tiếp theo. Hãy đổi chữ số cố định hoặc chọn ngẫu nhiên.';
    }
    return null;
  }

  const Draw = Object.freeze({ format, next, eligible, pick, validate });
  if (typeof module !== 'undefined' && module.exports) module.exports = Draw;
  else window.Draw = Draw;
})();
