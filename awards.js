'use strict';

// Recognizable prize names take precedence over the order of custom tiers.
window.awardIcon = function awardIcon(place, index, name = '') {
  const label = String(name).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const tier = label.match(/^(?:(?:giai|thuong|hang) )*(dac biet|khuyen khich|nhat|nhi|ba|1|2|3)(?: |$)/);
  const ranks = { 'dac biet': 0, nhat: 1, nhi: 2, ba: 3, 'khuyen khich': 4, 1: 1, 2: 2, 3: 3 };
  const rank = tier ? ranks[tier[1]] : place;
  let shape;

  if (rank === 0) {
    shape = '<path d="M4.65 16.6 2.2 6.9q-.23-1 .6-.4l5.4 4 3.35-7q.45-.95.9 0l3.35 7 5.4-4q.83-.6.6.4l-2.45 9.7q-.16.7-.9.7H5.55q-.74 0-.9-.7Z M5.6 20.7h12.8"/>' +
      '<path d="m12 10.8 1.4 1.9-1.4 1.9-1.4-1.9Z" stroke="none" fill="currentColor"/>';
  } else if (rank >= 1 && rank <= 3) {
    // Draw the numbers as paths to retain the same proportions on every device.
    const number = {
      1: 'm10.2 7.5 2.15-1.6v6.65m-1.95 0h3.9',
      2: 'M9.9 7.6a2.13 2.13 0 0 1 4.21.42c0 1.41-1.29 2.03-4.21 4.53h4.3',
      3: 'M10 6.9c1.23-1.89 4.1-1.08 4 .68-.05 1.04-.96 1.63-2.29 1.63 1.41 0 2.48.52 2.48 1.66 0 1.98-3.06 2.48-4.28.64'
    };
    shape = '<path d="M6.8 14.2 5 21.8l3.64-1.65 2.55 1.7L12 16.5l.81 5.35 2.55-1.7L19 21.8l-1.8-7.6"/>' +
      '<circle cx="12" cy="9.25" r="7.2"/><path stroke-width="1.55" d="' + number[rank] + '"/>';
  } else {
    shape = '<rect x="2.25" y="7.8" width="19.5" height="4.2" rx="1.2"/>' +
      '<path d="M4 12v7.75a1.6 1.6 0 0 0 1.6 1.6h12.8a1.6 1.6 0 0 0 1.6-1.6V12M12 7.8v13.55' +
      'M12 7.8C11 4 9.8 2.35 7.65 2.35a2.72 2.72 0 0 0 0 5.45M12 7.8C13 4 14.2 2.35 16.35 2.35a2.72 2.72 0 0 1 0 5.45"/>';
  }

  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    shape + '</g></svg>';
};
