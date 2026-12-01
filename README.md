# URL Shortener — сервіс скорочення посилань

Лабораторна робота № 6. Express.js 5 + PostgreSQL (pg-promise) у Docker, API описане в `openapi.yaml` (design-first).

## Запуск з нуля

Потрібні: Git і Docker Desktop (Docker Compose v2).

```bash
git clone <адреса цього репозиторію>
cd url-shortener
cp .env.sample .env        # Windows PowerShell: Copy-Item .env.sample .env
# відкрийте .env і задайте власний POSTGRES_PASSWORD
docker compose up --build
```

Після запуску:

| Адреса | Що там |
|---|---|
| http://localhost:8080/docs | Swagger UI (інтерактивна документація з `openapi.yaml`) |
| http://localhost:8080/health | стан сервера і бази |
| http://localhost:8080/api/links | API керування посиланнями |
| http://localhost:8080/{code} | перехід за коротким посиланням |

Зупинка: `docker compose down` (дані зберігаються в томі `pgdata`).
Повне очищення разом із даними: `docker compose down --volumes`.

## API коротко

| Метод | Шлях | Дія | Коди |
|---|---|---|---|
| POST | `/api/links` | створити посилання (`url`, необов'язковий `alias`) | 201, 400, 409 |
| GET | `/api/links?limit=&offset=` | перелік посилань | 200, 400 |
| GET | `/api/links/{code}` | інформація про посилання | 200, 404 |
| PATCH | `/api/links/{code}` | змінити оригінальну адресу (`url`) | 200, 400, 404 |
| DELETE | `/api/links/{code}` | видалити посилання | 204, 404 |
| GET | `/{code}` | перехід (302 + підрахунок) | 302, 404 |
| GET | `/health` | стан сервісу | 200, 503 |

Повний контракт — у [openapi.yaml](openapi.yaml). Перевірка специфікації:

```bash
npm install
npm run lint:api
```

## Приклад

```bash
curl -i -X POST http://localhost:8080/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.postgresql.org/docs/","alias":"pg-docs"}'

curl -i http://localhost:8080/pg-docs      # 302, Location: https://www.postgresql.org/docs/
```

Команди перевірки всіх операцій і кодів стану — у [test.txt](test.txt).

## Структура

```
openapi.yaml            специфікація API — єдине джерело правди
compose.yaml            сервіси app (Express) і db (PostgreSQL), том pgdata
Dockerfile              образ сервера (node:24-alpine)
db/init.sql             створення таблиці links (виконується на порожньому томі)
src/server.js           точка входу, app.listen
src/app.js              порядок middleware і маршрутів
src/config.js           налаштування зі змінних середовища (.env)
src/db.js               підключення pg-promise
src/swagger.js          Swagger UI з openapi.yaml
src/routes/links.js     /api/links — CRUD
src/routes/redirect.js  /{code} — перехід і підрахунок
src/linksRepository.js  SQL-запити
src/validation.js       перевірка url, alias, limit, offset
src/codegen.js          генерація короткого коду
src/errors.js           єдиний формат помилок і обробник помилок
```
