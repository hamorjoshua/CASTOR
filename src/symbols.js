// Small, single-colour marks for the printed orders and controls.
const marks = {
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  scroll: '<path d="M19 3H7a3 3 0 0 0-3 3v11m12 1V6a3 3 0 0 1 6 0v2h-6M8 8h4m-4 4h4M1.5 17H13a3 3 0 0 0 6 0v-1h-3m0 4H5a3.5 3.5 0 0 1-3.5-3Z"/>',
  sun: '<circle cx="12" cy="12" r="5.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.5 2.5m11 11L20 20M4 20l2.5-2.5m11-11L20 4"/>',
  allies: '<path d="M2 9 12 3l10 6H2Zm2 10h16M2 22h20M5 12v4m5-4v4m4-4v4m5-4v4"/>',
  strength: '<path d="M12 2Q8 5 3 5c0 8 2 13 9 17 7-4 9-9 9-17-5 0-9-3-9-3Z"/><path d="M12 5v13q5-3 6-10Z" stroke="none" fill="currentColor"/>',
  grain: '<path d="M3 22 18 7M11 14C6 14 6 8 8 6q4 4 3 8Zm4-4q-4-2-2-8 4 4 2 8ZM7 18q-5 0-4-8 4 3 4 8Zm3-3q4-2 8 2-6 3-8-2Zm4-4q4-3 8 1-5 3-8-1ZM6 19q4-2 8 2-5 2-8-2ZM17 8q-1-5 5-6 0 6-5 6Z" fill="currentColor" stroke-width="1"/>',
  march: '<g fill="currentColor" stroke="none"><path d="M4 13C3 10 0 3 5 2c4-1 5 5 4 10Zm.4 1.6 4.7-1 .4 2.5c.3 3-4.4 3.7-4.8.7Z"/><path d="M20 17c1-3 4-10-1-11-4-1-5 5-4 10Zm-.4 1.6-4.7-1-.4 2.2c-.3 3 4.4 3.7 4.8.7Z"/></g>',
  garrison: '<path d="M4 21V6l3-3 3 3v15m4 0V6l3-3 3 3v15M2 10h20M2 16h20M2 21h20"/>',
  undo: '<path d="m8 5-6 6 6 6M2 11h12q7 0 7 8"/>',
  arrow: '<path d="M2 12h19m-7-7 7 7-7 7"/>',
  warn: '<path d="M12 3 1.5 21h21ZM12 9v5m0 3v.2"/>',
  tick: '<path stroke-width="3" d="m4 12 5 5L20 6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>'
};

export const icon = name => `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true"
  fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
  stroke-linejoin="round">${marks[name]}</svg>`;

export const art = name => `<i class="art ${name}" aria-hidden="true"></i>`;
