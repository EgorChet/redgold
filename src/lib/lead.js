// Проверка и подготовка заявки (те же правила, что в lead.js соседних сайтов, но без Vue)
const digits = (v) => String(v || '').replace(/\D/g, '');
export const validPhone = (v) => { const n = digits(v).length; return n >= 10 && n <= 15; };
export const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

/** Российские номера приводим к виду +7 (900) 123-45-67, остальные не трогаем. */
export function prettyPhone(v) {
  let d = digits(v);
  if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
  else if (!(d.length === 10 && !String(v).trim().startsWith('+'))) return v;
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
