// Збирання застосунку Express. ПОРЯДОК реєстрації важливий:
// Express перевіряє middleware і маршрути зверху вниз.
const express = require('express');
const { db } = require('./db');
const swagger = require('./swagger');
const linksRouter = require('./routes/links');
const redirectRouter = require('./routes/redirect');
const { unknownRoute, errorHandler } = require('./errors');

const app = express();
app.disable('x-powered-by'); // не розкриваємо, що сервер на Express

// 1. Читання JSON-тіла запиту (лише з Content-Type: application/json, до 10 КБ)
app.use(express.json({ limit: '10kb' }));

// 2. Документація Swagger UI — окремий шлях /docs
app.use('/docs', swagger.serve, swagger.setup);

// 3. Перевірка стану сервісу і бази
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

// 4. API керування посиланнями
app.use('/api/links', linksRouter);

// 5. Перехід за коротким кодом — ПІСЛЯ /docs, /health і /api,
//    щоб ці шляхи не сприймалися як короткі коди
app.use('/', redirectRouter);

// 6. Усе, що не підійшло жодному маршруту, — 404 у єдиному форматі
app.use(unknownRoute);

// 7. Обробник помилок — завжди останній
app.use(errorHandler);

module.exports = app;
