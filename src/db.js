// Підключення до PostgreSQL через pg-promise.
// pgp() створює "фабрику", а pgp(config) — об'єкт db з пулом з'єднань.
// Сам об'єкт ще не відкриває з'єднання: воно береться з пулу під час першого запиту.
const pgp = require('pg-promise')();
const config = require('./config');

const db = pgp(config.db);

module.exports = { db, pgp };
