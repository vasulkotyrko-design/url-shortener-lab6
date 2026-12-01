// Перевірка вхідних даних за правилами з openapi.yaml.
// Кожна функція або повертає "чисті" дані, або кидає ApiError 400.
const config = require('./config');
const { validationError } = require('./errors');

const CODE_RE = /^[A-Za-z0-9_-]{3,32}$/; // формат короткого коду / alias
const RESERVED = new Set(['api', 'docs', 'health']); // шляхи самого сервера
const MAX_URL_LENGTH = 2048;
const SERVICE_HOST = new URL(config.baseUrl).host; // напр. "localhost:8080"

// Повертає текст проблеми з адресою або null, якщо адреса коректна
function checkUrl(value) {
  if (typeof value !== 'string') return 'Поле url має бути рядком';
  if (value.length === 0) return 'Поле url не може бути порожнім';
  if (value.length > MAX_URL_LENGTH) return `Адреса довша за ${MAX_URL_LENGTH} символів`;

  let parsed;
  try {
    parsed = new URL(value); // вбудований у Node.js розбір адреси за стандартом WHATWG
  } catch {
    return 'Рядок не є абсолютною адресою (URL)';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Адреса має починатися з http:// або https://';
  }
  if (!parsed.hostname) return 'В адресі немає імені хоста';
  if (parsed.username || parsed.password) {
    return 'Адреса не може містити логін або пароль';
  }
  if (parsed.host === SERVICE_HOST) {
    return 'Не можна скорочувати адреси самого сервісу';
  }
  return null;
}

function checkAlias(value) {
  if (typeof value !== 'string') return 'Поле alias має бути рядком';
  if (!CODE_RE.test(value)) {
    return 'Alias: лише латинські літери, цифри, "_" і "-", довжина 3-32 символи';
  }
  if (RESERVED.has(value.toLowerCase())) {
    return `Alias '${value}' зарезервований сервісом`;
  }
  return null;
}

// Тіло має бути JSON-об'єктом. Якщо клієнт не надіслав Content-Type: application/json,
// express.json() тіло не читає і req.body === undefined — це теж помилка 400.
function requireJsonObject(body) {
  if (body === undefined || body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError([
      {
        field: 'body',
        message: "Тіло запиту має бути JSON-об'єктом із заголовком Content-Type: application/json",
      },
    ]);
  }
}

// Поля, яких немає в списку дозволених (наприклад, clicks чи code), відхиляються
function unknownFields(body, allowed) {
  return Object.keys(body)
    .filter((key) => !allowed.includes(key))
    .map((key) => ({ field: key, message: 'Невідоме поле або поле лише для читання' }));
}

// POST /api/links  ->  { url, alias? }
function parseCreateBody(body) {
  requireJsonObject(body);
  const details = unknownFields(body, ['url', 'alias']);

  if (body.url === undefined) {
    details.push({ field: 'url', message: "Поле url обов'язкове" });
  } else {
    const problem = checkUrl(body.url);
    if (problem) details.push({ field: 'url', message: problem });
  }

  if (body.alias !== undefined) {
    const problem = checkAlias(body.alias);
    if (problem) details.push({ field: 'alias', message: problem });
  }

  if (details.length) throw validationError(details);
  return { url: body.url, alias: body.alias };
}

// PATCH /api/links/{code}  ->  { url }
function parseUpdateBody(body) {
  requireJsonObject(body);
  const details = unknownFields(body, ['url']);

  if (body.url === undefined) {
    details.push({ field: 'url', message: "Поле url обов'язкове" });
  } else {
    const problem = checkUrl(body.url);
    if (problem) details.push({ field: 'url', message: problem });
  }

  if (details.length) throw validationError(details);
  return { url: body.url };
}

// Ціле число з рядка запиту в межах [min, max]; якщо параметра немає — значення за замовчуванням
function parseIntParam(query, name, def, min, max, details) {
  const raw = query[name];
  if (raw === undefined) return def;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    details.push({ field: name, message: `${name} має бути цілим невід'ємним числом` });
    return def;
  }
  const n = Number(raw);
  if (n < min || n > max) {
    details.push({ field: name, message: `${name} має бути в межах ${min}..${max}` });
  }
  return n;
}

// GET /api/links?limit=&offset=
function parsePagination(query) {
  const details = [];
  const limit = parseIntParam(query, 'limit', 20, 1, 100, details);
  const offset = parseIntParam(query, 'offset', 0, 0, Number.MAX_SAFE_INTEGER, details);
  if (details.length) throw validationError(details);
  return { limit, offset };
}

// Чи може рядок взагалі бути коротким кодом (інакше одразу 404, без запиту до бази)
const isValidCode = (code) => CODE_RE.test(code);

module.exports = { parseCreateBody, parseUpdateBody, parsePagination, isValidCode };
