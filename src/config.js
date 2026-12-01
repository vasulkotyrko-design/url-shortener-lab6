// Налаштування застосунку беруться зі змінних середовища.
// dotenv підхоплює файл .env під час локального запуску (npm start);
// у Docker змінні вже передає compose (env_file), і dotenv нічого не перезаписує.
require('dotenv').config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 8080,
  // Адреса, з якої складаються короткі посилання: BASE_URL + "/" + code
  baseUrl: (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
  },
};

module.exports = config;
