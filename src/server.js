// Точка входу: запускає HTTP-сервер Express на заданому порту.
const app = require('./app');
const config = require('./config');

app.listen(config.port, () => {
  console.log(`URL shortener: ${config.baseUrl} (порт ${config.port})`);
});
