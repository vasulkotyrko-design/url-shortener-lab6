-- Скрипт ініціалізації бази даних.
-- Офіційний образ postgres виконує файли з /docker-entrypoint-initdb.d
-- ЛИШЕ ОДИН РАЗ — коли том із даними порожній (перший запуск).

CREATE TABLE IF NOT EXISTS links (
    -- Короткий код: і первинний ключ, і частина адреси /{code}.
    -- Латиниця, цифри, "_" та "-", довжина 3..32 символи.
    code        VARCHAR(32)  PRIMARY KEY
                CHECK (code ~ '^[A-Za-z0-9_-]{3,32}$'),

    -- Оригінальна (довга) адреса. Лише http/https, не довше 2048 символів.
    url         TEXT         NOT NULL
                CHECK (char_length(url) <= 2048 AND url ~* '^https?://'),

    -- Лічильник переходів: тільки сервер його змінює, не може бути від'ємним.
    clicks      BIGINT       NOT NULL DEFAULT 0
                CHECK (clicks >= 0),

    -- Час створення та останньої зміни адреси (з часовим поясом).
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Перелік посилань повертається від найновіших до найстаріших —
-- індекс робить таке сортування швидким навіть для великої таблиці.
CREATE INDEX IF NOT EXISTS links_created_at_idx ON links (created_at DESC);
