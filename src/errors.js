// Єдиний формат помилок для всього сервісу (схема Error з openapi.yaml):
//   { "error": "КОД", "message": "текст", "details": [ { "field", "message" } ] }

class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status; // HTTP-код стану (400, 404, 409 ...)
    this.code = code; // машинний код помилки (VALIDATION_ERROR ...)
    this.details = details; // необов'язковий перелік проблем із полями
  }
}

// Зручні "фабрики" для типових помилок
const validationError = (details) =>
  new ApiError(400, 'VALIDATION_ERROR', 'Некоректні дані запиту', details);

const notFound = (code) =>
  new ApiError(404, 'NOT_FOUND', `Посилання '${code}' не знайдено`);

const aliasTaken = (alias) =>
  new ApiError(409, 'ALIAS_TAKEN', `Alias '${alias}' уже зайнятий`);

// Middleware для запитів, яким не підійшов жоден маршрут
function unknownRoute(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Маршрут ${req.method} ${req.path} не існує`));
}

// Обробник помилок Express: має 4 параметри, реєструється останнім.
// Express 5 сам передає сюди помилки з async-обробників (без try/catch).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Помилки, які ми створили свідомо
  if (err instanceof ApiError) {
    const body = { error: err.code, message: err.message };
    if (err.details) body.details = err.details;
    return res.status(err.status).json(body);
  }

  // Помилки express.json(): синтаксично зламаний JSON
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'INVALID_JSON',
      message: 'Тіло запиту не є коректним JSON',
    });
  }

  // Інші помилки читання тіла (завелике тіло, невідоме кодування тощо)
  if (err.status >= 400 && err.status < 500) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: `Тіло запиту не прийнято: ${err.message}`,
    });
  }

  // Непередбачена помилка (наприклад, база недоступна): деталі — лише в лог
  console.error(err);
  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'Внутрішня помилка сервера',
  });
}

module.exports = {
  ApiError,
  validationError,
  notFound,
  aliasTaken,
  unknownRoute,
  errorHandler,
};
