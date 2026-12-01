# Сайт ТЦ «Куб»

Многостраничный сайт торгового центра на шаблоне `webpack-layout-template`
(Pug + SCSS + Webpack 5).

**Это не лендинг: страниц несколько, сейчас свёрстана одна — главная.** На ней шапка
с меню и поиском, hero-слайдер, скролл-сцена с цифрами, категории магазинов
с переключением фото, промо-слайдер и подвал. Остальные страницы (магазины, услуги,
акции, арендаторам, о центре) будут добавляться в `src/pages/` — каждая станет
отдельным HTML-файлом, каркас и шапка с подвалом уже вынесены в layout.

Сборка, шрифты и ассеты описаны ниже — этого достаточно, чтобы поднять проект
и начать правки. Более подробная памятка со всеми найденными граблями лежит
в [AGENTS.md](./AGENTS.md).

## Требования

- **Node.js 24** (проверено на 24.21.0 и npm 12.1.0)
- Макет `.design/Главная.psd` — только на диске, в репозиторий не попадает (80 МБ)

## Установка

```bash
npm ci
```

**Именно `npm ci`, а не `npm install`.** `install` игнорирует `package-lock.json` в части
webpack и ставит 5.113 вместо зафиксированной 5.96.1. На новых версиях сборка падает
с `Cannot find module 'webpack/lib/Cache'` — в 5.113 этот модуль убрали, а зависимость
`pug-plugin` его всё ещё требует. Если в `node_modules` оказался webpack ≥ 5.100,
переустановите через `npm ci`.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | Dev-сервер на `http://localhost:9000` с горячей перезагрузкой. Флаг `-- --no-open` не открывает браузер |
| `npm run build` | Прод-сборка в `dist/`, около 4 секунд |

`dist/` очищается на каждой сборке, ничего не храните внутри.

## Структура

```
.design/                  # исходник макета, в git не попадает
assets/
  fonts/Gilroy/*.ttf      # исходные шрифты, отсюда идёт конвертация
  fonts/converted/        # генерируется сборкой, в .gitignore
  images/header|hero|numbers|categories|promo|footer/
plugins/                  # три кастомных webpack-плагина
src/
  components/core/        # переиспользуемые блоки: header, footer, head, mixin, scripts
  components/sections/    # секции страниц: hero, numbers, categories, promo
  layouts/default.pug     # каркас страницы
  pages/index.pug         # главная; 1 файл в pages/ = 1 страница сайта
  scripts/bundle.js       # библиотеки и общий инициализатор
  scripts/main.js         # инициализация блоков
  styles/style.scss       # вся вёрстка проекта
  styles/core.scss        # ресет, контейнер, базовые виджеты
  styles/variables.scss   # токены: шрифт и палитра
```

Каждый `.pug` в `src/pages/` становится отдельной HTML-страницей сайта в корне `dist/`. Сейчас там только `index.pug` — главная; новые страницы просто добавляются файлом.

Алиасы работают в Pug, SCSS и путях к ассетам: `@src` → `src/`, `@assets` → `assets/`,
`@node` → `node_modules/`.

## Три плагина сборки

1. **`ttf2woff-plugin.js`** — конвертирует TTF в WOFF и WOFF2, генерирует
   `src/styles/fonts.scss`. Кэш: если `fonts.scss` не пуст, конвертация не повторяется —
   после замены шрифтов файл нужно удалить.
2. **`post-production-plugin.js`** — форматирует итоговые HTML и CSS, а в ссылках
   `<a href="@assets/...">` заменяет `@assets` на `/assets`.
3. **`debug-alias-plugin.js`** — печатает список алиасов при сборке, ни на что не влияет.

## Шрифты

Положите `.ttf` в `assets/fonts/<Family>/`, удалите `src/styles/fonts.scss` и соберите
проект. Имя папки станет `font-family`, а начертание и жирность определяются по имени
файла: `Gilroy-SemiBold.ttf` → 600, `Gilroy-ExtraBold.ttf` → 800, `Gilroy-Bold.ttf` → 700.
Таблица весов — в [AGENTS.md](./AGENTS.md).

В проекте подключён **Gilroy** (10 начертаний + курсивы). Семейство в CSS — `"Gilroy"`,
переменная `$font-family-base` в `variables.scss`.

## Ассеты в разметке

Есть асимметрия, которую легко не заметить:

```pug
img(src="@assets/images/photo.jpg")         // → dist: assets/images/photo.jpg
a.lightbox(href="@assets/images/photo.jpg") // → dist: /assets/images/photo.jpg (со слэшем)
```

`img` обрабатывает `pug-plugin`, а `a[href]` — постобработка через `cheerio`. Разница
только в ведущем слэше.

## Готовые виджеты

Инициализируются в `bundle.js`, разметка должна соответствовать:

| Виджет | Разметка |
|---|---|
| Слайдер | `.owl-carousel` |
| Табы | `.tab-viewer` > `.tab[tab-name]`, кнопки `button.btn-tab[target]` |
| Лайтбокс | `a.lightbox(href="@assets/...")` |
| Модалка | `.modal#id` + `a(href="#id" rel="modal:open")` |
| Маска телефона | `input.phone` |
| Якорь | `a(href="#" anchor=".selector")` |

Библиотеки: jQuery, OwlCarousel 2, jQuery Modal, jQuery Mask, Simple Lightbox, GSAP.

## Свёрстанные страницы

### Главная

| Блок | Файлы | Особенность |
|---|---|---|
| Шапка | `core/header.pug` | иконки собраны из альфа-канала PSD и залиты брендовым синим |
| Hero-слайдер | `sections/hero.pug` | пять слайдов, оригинал фото целиком |
| «Куб в цифрах» | `sections/numbers.pug` | скролл-сцена на 400vh, пошаговая анимация на GSAP |
| Категории | `sections/categories.pug` | шесть фото в HTML, переключение по `data-category` |
| «Двойная выгода» | `sections/promo.pug` | карусель, фон — готовая картинка 1920×750 |
| Подвал | `core/footer.pug` | три колонки, декор из контуров кубов |

Заглушки, которые ждут реальных данных: пять одинаковых слайдов в hero и промо,
шесть картинок категорий (сейчас собраны из трёх фото макета).

Остальные страницы сайта появятся позже. Шапка и подвал уже лежат в
`src/components/core/` и подключаются из `src/layouts/default.pug`, так что новая
страница — это файл в `src/pages/` с `extends` и своим `block content`.

## Соглашения по коду

- Отступ — 4 пробела в `.pug`, `.scss`, `.js`
- В SCSS открывающая скобка на новой строке (Allman)
- Классы в `kebab-case`, BEM не используем
- Цвета и размеры — из `variables.scss`, а не числом в правилах
- Стили блоков живут в `style.scss`, логика блоков — отдельной функцией в `main.js`

## Коммиты

Формат — Conventional Commits на русском: `<type>(<scope>): <описание>`, где описание —
краткое страдательное причастие (`добавлено`, `исправлено`, `свёрстан`). Scope —
`backend`, `frontend`, `infra` или `docs`. Подробные правила — в [AGENTS.md](./AGENTS.md).
