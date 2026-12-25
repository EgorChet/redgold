// Проверка и подготовка заявки. Правила телефона строже, чем в lead.js соседних сайтов
const digits = (v) => String(v || '').replace(/\D/g, '');
const splitExt = (v) => { const s = String(v || '').trim(), m = s.match(/^(.*?)(\s*(?:доб|ext|#|,).*)$/i); return m ? [m[1], m[2]] : [s, '']; };

/** Текст ошибки телефона или пустая строка. Добавочный («доб. 176») в счёт цифр не идёт. */
export function phoneError(v) {
  const [s] = splitExt(v), d = digits(s), n = d.length;
  const few = 'Проверьте номер: не хватает цифр', many = 'Проверьте номер: лишние цифры';
  if (s.startsWith('+') && d[0] !== '7') return n < 10 ? few : n > 15 ? many : '';
  // +7, а также 7 или 8 отдельно от кода и мобильный 79…/89…: всего 11 цифр
  if (s.startsWith('+') || /^[78][\s(-]/.test(s) || /^[78]9/.test(d)) return n < 11 ? few : n > 11 ? many : '';
  if (n < 10) return few;
  if (d[0] === '0') return 'Проверьте номер: напишите его с + и кодом страны';
  if (/^[78]/.test(d)) return n > 11 ? many : '';
  return n > 15 ? many : '';
}
export const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

/** Российские номера приводим к виду +7 (900) 123-45-67. Неполные, зарубежные и неоднозначные оставляем как ввели. */
export function prettyPhone(v) {
  const [s, ext] = splitExt(v);
  if (phoneError(v) || (s.startsWith('+') && digits(s)[0] !== '7')) return v;
  let d = digits(s);
  if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
  else if (!(d.length === 10 && /^[3-69]/.test(d))) return v;
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}${ext}`;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
