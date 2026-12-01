// Перехід за коротким посиланням: GET /{code}
// Стоїть поза /api, щоб коротка адреса була короткою: http://localhost:8080/aB3xK9p
const express = require('express');
const repo = require('../linksRepository');
const { notFound } = require('../errors');
const { isValidCode } = require('../validation');

const router = express.Router();

router.get('/:code', async (req, res) => {
  const { code } = req.params;

  // Лічильник збільшується тим самим запитом, що й читає адресу
  const url = isValidCode(code) ? await repo.registerClick(code) : null;
  if (!url) throw notFound(code);

  // 302 Found: тимчасове перенаправлення. Браузер не запам'ятовує його назавжди
  // (на відміну від 301), а no-store забороняє кешувати відповідь —
  // тому кожен перехід приходить на сервер і потрапляє в лічильник.
  res.set('Cache-Control', 'no-store');
  res.redirect(302, url);
});

module.exports = router;
