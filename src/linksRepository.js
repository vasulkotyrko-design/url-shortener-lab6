// Усі SQL-запити до таблиці links в одному місці.
// Значення передаються параметрами ($1, $2 ...) — pg-promise сам екранує їх,
// тому SQL-ін'єкція неможлива.
const { db } = require('./db');

// Перетворення рядка таблиці на об'єкт Link зі специфікації
function toLink(row, baseUrl) {
  return {
    code: row.code,
    shortUrl: `${baseUrl}/${row.code}`,
    url: row.url,
    clicks: Number(row.clicks), // BIGINT приходить із pg рядком
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Вставка з конкретним кодом. Якщо код зайнятий — ON CONFLICT нічого не робить
// і повертається null (без винятку і без "гонки" між перевіркою та вставкою).
function insert(code, url) {
  return db.oneOrNone(
    `INSERT INTO links (code, url) VALUES ($1, $2)
     ON CONFLICT (code) DO NOTHING
     RETURNING *`,
    [code, url],
  );
}

function findByCode(code) {
  return db.oneOrNone('SELECT * FROM links WHERE code = $1', [code]);
}

// Сторінка переліку + загальна кількість — в одному з'єднанні (task)
function list(limit, offset) {
  return db.task(async (t) => {
    const rows = await t.any(
      'SELECT * FROM links ORDER BY created_at DESC, code LIMIT $1 OFFSET $2',
      [limit, offset],
    );
    const { total } = await t.one('SELECT count(*)::int AS total FROM links');
    return { rows, total };
  });
}

function updateUrl(code, url) {
  return db.oneOrNone(
    `UPDATE links SET url = $2, updated_at = now()
     WHERE code = $1
     RETURNING *`,
    [code, url],
  );
}

// Повертає true, якщо рядок справді був видалений
async function remove(code) {
  const result = await db.result('DELETE FROM links WHERE code = $1', [code]);
  return result.rowCount > 0;
}

// Атомарне збільшення лічильника: одна команда UPDATE і читає, і змінює,
// тому одночасні переходи не "губляться" (немає SELECT, а потім UPDATE).
async function registerClick(code) {
  const row = await db.oneOrNone(
    `UPDATE links SET clicks = clicks + 1
     WHERE code = $1
     RETURNING url`,
    [code],
  );
  return row ? row.url : null;
}

module.exports = { toLink, insert, findByCode, list, updateUrl, remove, registerClick };
