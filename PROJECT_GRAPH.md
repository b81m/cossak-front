# Граф структуры проекта (`cossak-front`)

Краткая карта модулей, маршрутов, API-запросов и тестов для быстрого ориентирования без полного обхода репозитория.

## Граф зависимостей

```mermaid
flowchart TD
  Main["src/main.js"] --> App["src/App.vue"]
  Main --> Router["src/router/index.js"]
  Main --> CSS["src/assets/archive.css"]

  Router -->|"/ (Login)"| Login["src/components/LoginForm.vue"]
  Router -->|"/upload (Upload)"| Upload["src/components/UploadForm.vue"]
  Router -->|"/all (AllCertificates)"| All["src/components/AllCertificates.vue"]
  Router -->|"/cossak/:imageId (CertificateInfo)"| Info["src/components/CertificateInfo.vue"]
  Router -->|"/admin (AdminPanel)"| Admin["src/components/AdminPanel.vue"]
  Router --> Axios["src/api/axios.js"]
  Router --> Auth["src/api/auth.js"]
  Router --> Header["src/components/HeaderForPages.vue"]

  Upload --> Header
  All --> Header
  Info --> Header
  Admin --> Header
  Info --> Scan["src/components/ScanViewer.vue"]

  Login --> Axios
  Login --> Auth
  Login --> Val["src/api/validation.js"]
  Upload --> Axios
  Header --> Axios
  Header --> Auth
  All --> Axios
  All --> Recog["src/api/recognition.js"]
  Info --> Axios
  Info --> Recog
  Admin --> Axios
  Admin --> Auth
  Admin --> Val
  Admin --> Recog
```

## Точка входа, роутинг и API

| Файл | Назначение | Ключевые символы / эндпоинты |
| --- | --- | --- |
| `src/main.js` | Инициализация Vue, Bootstrap, стилей и роутера | `createApp(App).use(router).mount('#app')` |
| `src/App.vue` | Корневой контейнер с `<router-view :key="$route.path">` | — |
| `src/router/index.js` | Маршруты, гарды авторизации и роли `ADMIN`, `document.title`, обработчик `401` | `routes`, `beforeEach`, `afterEach`, `setUnauthorizedHandler` |
| `src/api/axios.js` | Экземпляр `axios` (`VUE_APP_API_URL` / `localhost:8080`, `timeout: 15000`), Bearer-токен, перехват `401` | `apiClient`, `setUnauthorizedHandler` |
| `src/api/auth.js` | Управление токеном, кэшем профиля и загрузкой текущего пользователя | `getStoredToken`, `getCachedUser`, `setAuthSession`, `clearAuthSession`, `clearUserCache`, `fetchCurrentUser`, `GET /me` |
| `src/api/validation.js` | Клиентская валидация `username`, `email`, `institution` и требований к паролю | `validateUsername`, `validateEmail`, `validateInstitution`, `getPasswordRules`, `validatePassword` |
| `src/api/recognition.js` | Статусы распознавания и их русские подписи | `recognitionLabels`, `isRecognitionActive` |
| `src/assets/archive.css` | Тема оформления, CSS-переменные, стили статусов | `.archive-mark`, `.recognition-status` |

## Компоненты (`src/components/`)

| Компонент | Роль | Взаимодействие с API / дочерние компоненты |
| --- | --- | --- |
| `HeaderForPages.vue` | Шапка навигации, профиль пользователя и заведение, ссылка в админ-панель (`ADMIN`), выход | `GET /me` (через `auth.js`), `POST /logout`; экспорт `clearUsernameCache`; проп `beforeLogout` |
| `LoginForm.vue` | Вход и регистрация (`username`, `email`, `institution`, роль `USER`/`ADMIN`, чеклист пароля, 409 Conflict) | `POST /login`, `POST /register` |
| `AdminPanel.vue` | Панель администратора: управление сотрудниками и лента документов заведения | `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/:id/role`, `DELETE /admin/users/:id/institution`, `GET /admin/images` |
| `UploadForm.vue` | Загрузка скана (drag-and-drop, превью, прогресс, валидация JPG/PNG ≤ 20 МБ) | `POST /cossak/add` (`FormData`, `onUploadProgress`) |
| `AllCertificates.vue` | Галерея с поиском (`?q=`), пагинацией (`?page=`), автообновлением, статусом сервиса, массовым повтором и inline-удалением | `GET /cossak/history`, `GET /cossak/service-status`, `POST /cossak/retry-failed`, `DELETE /cossak/:id` |
| `CertificateInfo.vue` | Карточка грамоты: polling статуса (`errorMessage`), статус сервиса, бинарные сканы, редактор расшифровки, сброс/подстановка оригинала, экспорт TXT | `GET /cossak/:id`, `GET /cossak/:id/status`, `GET /cossak/service-status`, `GET /cossak/:id/original`, `GET /cossak/:id/translated`, `POST /cossak/:id/retry`, `PUT /cossak/:id/transcript`, `GET /cossak/:id/transcript` |
| `ScanViewer.vue` | Просмотр скана: исходный/обработанный, зум (`Ctrl+wheel`/кнопки), перетаскивание, поворот на 90°, разворачивание | Пропсы `originalSrc`, `processedSrc` |

## Тесты (`tests/`) и конфигурация

- Конфигурация: `vitest.config.js` (окружение `jsdom`, алиас `@` → `src/`).
- Покрытие по модулям:
  - `tests/axios.spec.js` — `src/api/axios.js`
  - `tests/auth.spec.js` — `src/api/auth.js`
  - `tests/validation.spec.js` — `src/api/validation.js`
  - `tests/router.spec.js` — `src/router/index.js`
  - `tests/HeaderForPages.spec.js` — `src/components/HeaderForPages.vue`
  - `tests/LoginForm.spec.js` — `src/components/LoginForm.vue`
  - `tests/AdminPanel.spec.js` — `src/components/AdminPanel.vue`
  - `tests/UploadForm.spec.js` — `src/components/UploadForm.vue`
  - `tests/AllCertificates.spec.js` — `src/components/AllCertificates.vue`
  - `tests/CertificateInfo.spec.js` — `src/components/CertificateInfo.vue`
  - `tests/ScanViewer.spec.js` — `src/components/ScanViewer.vue`

## Основные команды

- `npm run serve` — локальный dev-сервер
- `npm test` — запуск unit/компонентных тестов (`vitest run`)
- `npm run lint` — проверка ESLint
- `npm run build` — production-сборка в `dist/`
