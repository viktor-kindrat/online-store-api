# M&H — API інтернет-магазину

Backend курсового проєкту «Інтернет-магазин» (варіант 13). Це модульний моноліт на NestJS 12 і TypeScript (ESM), з TypeORM і PostgreSQL. Клієнт живе в окремому репозиторії `online-store-web`.

- Продакшн: https://mh.khvis.dev (API — `/api/v1`). Swagger UI (`/docs`) вмикається лише поза продакшном.
- Специфікація OpenAPI: [`openapi.json`](openapi.json) (оновлення: `pnpm openapi:export`)

## Архітектура

Модулі в `src/modules`:

| Модуль | Відповідальність |
| --- | --- |
| `identity` | Реєстрація, підтвердження email, вхід, refresh-сесії, ролі |
| `customers` | Профіль покупця, адреси, список покупців для адміністратора |
| `catalog` | Категорії, товари, зображення, медіа редактора опису |
| `inventory` | Залишки, резервування, списання та повернення на склад |
| `cart` | Кошик покупця |
| `promotions` | Промокоди, розрахунок знижки, ліміти використань |
| `orders` | Оформлення та розрахунок замовлення, статуси, способи доставки |
| `payments` | Платежі, вебхуки провайдера, повернення коштів |
| `reporting` | Звіти: виручка, продажі за категоріями, топ товарів |
| `notifications` | Листи: код підтвердження, оплачене замовлення |

Модулі мають до чотирьох шарів: `domain`, `application`, `infrastructure` і `presentation` (`reporting` лише читає дані й не має доменного шару, `notifications` містить тільки адаптери листів). Інші модулі бачать лише `public/` модуля (порти й DTO) та `<module>.module.ts`; `public/` є лише в модулів, якими користуються інші. Виняток — `reporting`: для звітів він читає таблиці інших модулів агрегуючими SQL-запитами. Спільне ядро лежить у `src/shared`, технічна інфраструктура (БД, конфігурація, логування, сховище, rate limit) — у `src/infrastructure`.

Межі перевіряє архітектурний тест `test/architecture/module-boundaries.spec.ts`. Він падає, якщо:

- модуль імпортує внутрішні файли іншого модуля;
- шари залежать не в тому напрямку;
- домен залежить від NestJS, TypeORM, Express чи AWS SDK.

### Патерни GoF

| Патерн | Де | Навіщо |
| --- | --- | --- |
| Strategy | `promotions/domain/strategies` (`DiscountCalculator`, `PercentageDiscountStrategy`, `FixedDiscountStrategy`) | Тип знижки обирається під час виконання без розгалужень у сценаріях |
| Factory Method | `payments/infrastructure/providers` (`PaymentProviderCreator` → `MockPaymentProviderCreator`, `WayForPayProviderCreator`) | Створення провайдера інкапсульоване в підкласі творця; `DefaultPaymentProviderFactory` обирає творця за назвою провайдера |
| Template Method | `PaymentProviderCreator.startPayment()` | Спільний алгоритм запуску оплати; змінний крок — лише `createProvider()` |
| Adapter | `WayForPayPaymentProvider`, `MockPaymentProvider` за портом `PaymentProvider`; `S3StorageAdapter`, `RedisCacheStore`, `BrevoOrderPaidNotifier`, `MailOrderPaidNotifier` та ін. | Ізолює домен від протоколів зовнішніх сервісів |
| Observer | `payments/application/events` (`OrderPaidPublisher`, `NotificationObserver`, `SalesAuditObserver`); `CatalogChangedPublisher`, `CacheInvalidationObserver` | Реакції на оплату (лист, запис у лог) та інвалідація кешу каталогу підключаються без зміни сценаріїв |
| Facade | `OrdersPaymentFacade`, `PromotionsFacade`, `UserDirectoryFacade` за портами з `public/` | Простий інтерфейс до підсистеми іншого модуля |

## Надійність і безпека

- **Склад.** Резервування та списання атомарні. Двоє покупців, які одночасно беруть останню одиницю, отримують одне замовлення і одну відповідь 409. Неоплачені резерви скасовує планувальник; він працює лише на одному екземплярі завдяки advisory lock PostgreSQL.
- **Ідемпотентність.** `POST /orders`, `POST /orders/:id/payments`, `POST /orders/:id/cancellation` і `POST /admin/orders/:id/cancellation` приймають заголовок `Idempotency-Key`. Ключ захоплюється до виконання запиту, тож паралельний дубль отримує 409 `IDEMPOTENCY_REQUEST_IN_PROGRESS`. Невдалий запит звільняє ключ.
- **Промокоди.** Використання резервується під блокуванням рядка, підтверджується після оплати і звільняється при скасуванні чи протермінуванні.
- **Платежі.** Підпис WayForPay порівнюється за сталий час. Перевіряються мерчант, валюта (UAH) і сума. Повторний або паралельний вебхук не проводить оплату вдруге.
- **HTTP.** helmet (CSP, HSTS у продакшні), CORS лише для вітрини, перевірка `Origin` для `/auth/*` і CSRF-токен для cookie-сесії. Rate limit — 120 запитів/хв на IP, лічильник у Redis, спільний для екземплярів.
- **Дані.**
  - HTML опису товару очищується на сервері за тим самим allowlist, що й у клієнті.
  - Тип завантажених зображень визначається за вмістом файлу (PNG, JPEG, WebP, GIF).
  - Медіа віддаються з CSP `sandbox`.
- **Логи.** Структуровані JSON-логи (nestjs-pino) з `X-Request-Id`. Токени, cookie та CSRF-заголовки маскуються.

## Локальний запуск

Потрібні Node 22+, pnpm і Docker.

```bash
pnpm install
cp .env.example .env
pnpm db:up
pnpm migration:run
pnpm seed
pnpm start:dev
```

- `cp .env.example .env`: задайте `DATABASE_PORT=5433`, бо на цьому порту тестову БД шукають e2e-тести (`vitest.config.e2e.ts`). Вітрина в режимі розробки працює на http://localhost:3001, тому цю адресу треба вказати в `CORS_ORIGIN` і `WEB_PUBLIC_URL`.
- `pnpm db:up` запускає PostgreSQL у docker compose на порту з `DATABASE_PORT`.
- `pnpm seed` створює адміністратора, демо-каталог і промокод `WELCOME10`.
- `pnpm start:dev` запускає API на http://localhost:3000/api/v1, Swagger — на `/docs`.
- За замовчуванням `MAIL_TRANSPORT=log`, тому код підтвердження email з'являється в лозі API.

Перевірка стану: `GET /api/v1/health`.

### Перевірки якості

```bash
pnpm exec tsc --noEmit -p tsconfig.json
pnpm lint
pnpm test
pnpm test:e2e
```

- `tsc`: строгі прапорці з розділу 10.1 ТЗ.
- `pnpm lint`: oxlint з type-aware правилами; `no-explicit-any` — помилка.
- `pnpm test`: unit-тести і архітектурний тест меж модулів.
- `pnpm test:e2e`: наскрізні сценарії на окремій БД `online_store_test`, яку команда створює сама.

Той самий набір запускає CI перед кожним деплоєм.

### Міграції

```bash
pnpm migration:generate src/infrastructure/database/migrations/<Name>
pnpm migration:run
pnpm migration:revert
```

### Увесь стек у Docker

Потрібні лише Git і Docker. API разом із PostgreSQL і Redis запускається з готового образу з GHCR. Образ вітрини в GHCR зібраний з адресою продакшн-API (`NEXT_PUBLIC_API_URL` вбудовується під час збирання), тому сервіс `web` з `docker-compose.full.yml` локально не запускають. Натомість вітрину збирають заново з адресою локального API:

```bash
git clone https://github.com/viktor-kindrat/online-store-web.git ../online-store-web
docker compose -f docker-compose.full.yml up -d api
cd ../online-store-web
docker build -t online-store-web:local \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:8081/api/v1 .
docker run -d -p 8080:3000 \
  --add-host=host.docker.internal:host-gateway \
  -e API_INTERNAL_URL=http://host.docker.internal:8081/api/v1 \
  online-store-web:local
```

Вітрина — http://localhost:8080, API — http://localhost:8081/api/v1, Swagger — http://localhost:8081/docs.

- Міграції та seed запускаються автоматично під час старту контейнера API. Дані адміністратора задано змінними `ADMIN_EMAIL` і `ADMIN_PASSWORD` у `docker-compose.full.yml`.
- Листи пишуться в лог: код підтвердження email видно в `docker compose -f docker-compose.full.yml logs api`.
- Контейнер API працює від користувача `node`.

## Конфігурація

Змінні описані й перевіряються в `src/infrastructure/config/env.schema.ts`; приклад — `.env.example`. Найважливіші:

| Змінна | Призначення |
| --- | --- |
| `DATABASE_*` | Підключення до PostgreSQL |
| `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`, `REFRESH_TTL_DAYS` | Токени доступу та refresh-сесії |
| `REDIS_URL` | Кеш каталогу та спільний rate limit; без неї обидва працюють у пам'яті процесу |
| `STORAGE_DRIVER`, `STORAGE_DIR`, `AWS_REGION`, `MEDIA_PUBLIC_BASE_URL` | Локальне сховище або S3 |
| `PAYMENT_PROVIDER`, `WAYFORPAY_*` | `mock` або `wayforpay`; для WayForPay обов'язкові мерчант, ключ і домен |
| `CORS_ORIGIN`, `PUBLIC_API_URL`, `WEB_PUBLIC_URL` | Адреса вітрини та посилання в листах |
| `MAIL_*`, `SMTP_URL`, `BREVO_*` | Доставка листів |
| `LOG_LEVEL` | Рівень логування (`info` за замовчуванням) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Адміністратор для seed, створюється лише якщо жодного ще немає; у продакшні пароль обов'язковий |

### Пошта

Після реєстрації надсилається шестизначний код:

- код діє 10 хвилин;
- повторне надсилання можливе через 60 секунд, не більше 5 листів на годину;
- для одного коду дозволено 5 помилкових спроб.

Сесія видається лише після `POST /auth/email-verification/confirm`, а оформити замовлення можна тільки з підтвердженим email. Змінити email можна в профілі: `POST /auth/email-change/code` надсилає код на нову адресу, а стара діє, доки його не підтверджено через `POST /auth/email-change/confirm`. Після оплати покупець отримує лист-квитанцію «Замовлення MH-… оплачено» з переліком товарів, а після переведення в обробку, відправлення, доставки чи скасування — лист про новий статус (у листі про скасування оплаченого замовлення вказано суму повернення). Листи про замовлення надсилаються після фіксації транзакції; збій пошти лише логується.

`MAIL_TRANSPORT` задає спосіб доставки:

| Значення | Що відбувається |
| --- | --- |
| `log` | Лист пишеться в лог |
| `file` | Лист зберігається в `MAIL_FILE_DIR` |
| `smtp` | Відправлення через `SMTP_URL` |
| `ses` | Відправлення через Amazon SES |
| `memory` | Для e2e-тестів |

`MAIL_TEMPLATE_SOURCE=brevo` передає параметри шаблону в Brevo API. Чернетки шаблонів для Brevo генерує `pnpm mail:brevo-templates`.

`EMAIL_VERIFICATION_FIXED_CODE` — тимчасовий фіксований код для середовищ без пошти. У продакшні він ігнорується.

## Деплой

Push у `main` запускає GitHub Actions (`.github/workflows/deploy.yml`):

1. **verify** — tsc, lint, unit-, архітектурні та e2e-тести з сервісом PostgreSQL.
2. **build-and-push** — образ у GHCR. Усі actions закріплені за SHA комітів.
3. **deploy** — SSM-документ `mh-deploy` на EC2 стягує образ і перезапускає сервіс.

До AWS workflow входить через OIDC без статичних ключів. Він бере роль `mh-github-deploy`, якій довіряють лише запуски з гілки `main` цього репозиторію та `online-store-web`. Роль може тільки запустити `mh-deploy` на одному інстансі й прочитати результат.

На сервері працюють docker compose з Caddy (TLS), PostgreSQL і Redis. Секрети зберігаються в AWS Secrets Manager. EBS щодня знімається політикою DLM.

## Відхилення від ТЗ

| ТЗ | Реалізація | Причина |
| --- | --- | --- |
| «Redis і черги для MVP не додаємо» | Redis використовується для кешу каталогу та лічильників rate limit; черг немає | Ліміти мають бути спільними для всіх екземплярів, інакше їх легко обійти |
| Цільовий деплой — ECS Fargate і RDS | Один EC2 (t3.micro) з docker compose, Caddy, GHCR і SSM | Вартість у межах бюджету курсової; образи ті самі, тож перенесення на ECS не потребує змін коду |
| ESLint (type-aware) з `eslint-plugin-boundaries` | oxlint (type-aware) і архітектурний тест меж модулів | oxlint значно швидший; межі перевіряє тест, який також контролює напрям залежностей між шарами |
| Prettier | Prettier лишився (`pnpm format`), у CI не перевіряється | Форматування не впливає на поведінку; CI перевіряє типи, лінт і тести |
| 9 модулів (`identity` … `reporting`) | 10 модулів: доданий `notifications` | Листи (код підтвердження, оплата) мають окремі адаптери й шаблони і не належать жодному доменному модулю |
| `infrastructure/logging` | nestjs-pino (pino-http) | Готові JSON-логи з кореляцією за request id і маскуванням чутливих заголовків |
| `SandboxPaymentProvider` | `WayForPayPaymentProvider` (реальний шлюз), `MockPaymentProvider` локально | Перевірка на справжньому провайдері; патерн Factory Method збережено |
| Email-сповіщення — P2 | Підтвердження email, квитанція про оплату та листи про зміну статусу реалізовані | Підтвердження email захищає від реєстрацій на чужі адреси |
| `test/{e2e,integration,architecture}` | e2e у `test/`, архітектурний тест у `test/architecture`, unit-тести поруч із кодом | Конвенція NestJS і Vitest |

### Відомі обмеження

- Refresh-токен ротується при кожному оновленні, але повторне використання старого токена лише відхиляється і не відкликає всю сесію.
- Access JWT залишається дійсним до 15 хвилин після виходу.
- Реєстрацію непідтвердженого email можна повторити з іншим паролем; останній пароль перезаписує попередній. Якщо клієнт передає пароль під час підтвердження коду, розбіжність дає 409 `REGISTRATION_PASSWORD_CHANGED`. Без пароля захист від такої заміни не працює.
