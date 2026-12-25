// Проверка и подготовка заявки (те же правила, что в lead.js соседних сайтов, но без Vue)
const digits = (v) => String(v || '').replace(/\D/g, '');
/** Мобильный без последней цифры: 10 цифр с 79 или 89. Российских кодов 79x и 89x нет, это «+7 9…» или «8 9…». */
export const shortMobile = (v) => /^[78]9\d{8}$/.test(digits(v));
export const validPhone = (v) => { const n = digits(v).length; return n >= 10 && n <= 15 && !shortMobile(v); };
export const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

/** Российские номера приводим к виду +7 (900) 123-45-67, остальные не трогаем. */
export function prettyPhone(v) {
  // неполный номер и зарубежный с кодом не на 7 оставляем как ввели
  if (shortMobile(v) || /^\s*\+\s*[^7\s]/.test(String(v || ''))) return v;
  let d = digits(v);
  if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
  else if (!(d.length === 10 && !String(v).trim().startsWith('+'))) return v;
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
