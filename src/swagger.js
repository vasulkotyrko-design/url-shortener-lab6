// Swagger UI будується з того самого openapi.yaml під час запуску сервера.
// Специфікація не дублюється в коді: ми лише читаємо файл і передаємо його бібліотеці.
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

const specPath = path.join(__dirname, '..', 'openapi.yaml');
const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));

module.exports = {
  serve: swaggerUi.serve,
  setup: swaggerUi.setup(spec, { customSiteTitle: 'URL Shortener API' }),
};
