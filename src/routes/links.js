// Маршрути API керування посиланнями: /api/links
const express = require('express');
const config = require('../config');
const repo = require('../linksRepository');
const { generateCode } = require('../codegen');
const { aliasTaken, notFound, ApiError } = require('../errors');
const {
  parseCreateBody,
  parseUpdateBody,
  parsePagination,
  isValidCode,
} = require('../validation');

const router = express.Router();
const MAX_ATTEMPTS = 5; // скільки разів пробуємо новий код, якщо випадковий уже зайнятий

// Шукає посилання за кодом або кидає 404
async function findOr404(code) {
  const row = isValidCode(code) ? await repo.findByCode(code) : null;
  if (!row) throw notFound(code);
  return row;
}

// POST /api/links — створити коротке посилання
router.post('/', async (req, res) => {
  const { url, alias } = parseCreateBody(req.body);

  let row;
  if (alias !== undefined) {
    // Клієнт запропонував власний код: зайнятий -> 409 Conflict
    row = await repo.insert(alias, url);
    if (!row) throw aliasTaken(alias);
  } else {
    // Генеруємо випадковий код; при збігу пробуємо інший
    for (let i = 0; i < MAX_ATTEMPTS && !row; i += 1) {
      row = await repo.insert(generateCode(), url);
    }
    if (!row) throw new ApiError(500, 'INTERNAL_ERROR', 'Не вдалося згенерувати унікальний код');
  }

  res
    .status(201)
    .location(`/api/links/${row.code}`) // де тепер живе створений ресурс
    .json(repo.toLink(row, config.baseUrl));
});

// GET /api/links?limit=20&offset=0 — перелік посилань
router.get('/', async (req, res) => {
  const { limit, offset } = parsePagination(req.query);
  const { rows, total } = await repo.list(limit, offset);
  res.json({
    items: rows.map((row) => repo.toLink(row, config.baseUrl)),
    total,
    limit,
    offset,
  });
});

// GET /api/links/:code — інформація про одне посилання (лічильник не змінює)
router.get('/:code', async (req, res) => {
  const row = await findOr404(req.params.code);
  res.json(repo.toLink(row, config.baseUrl));
});

// PATCH /api/links/:code — змінити оригінальну адресу
router.patch('/:code', async (req, res) => {
  const { code } = req.params;
  if (!isValidCode(code)) throw notFound(code);
  // Спочатку перевіряємо тіло (400), потім існування (404)
  const { url } = parseUpdateBody(req.body);
  const row = await repo.updateUrl(code, url);
  if (!row) throw notFound(code);
  res.json(repo.toLink(row, config.baseUrl));
});

// DELETE /api/links/:code — видалити посилання
router.delete('/:code', async (req, res) => {
  const { code } = req.params;
  const deleted = isValidCode(code) && (await repo.remove(code));
  if (!deleted) throw notFound(code);
  res.status(204).end();
});

module.exports = router;
