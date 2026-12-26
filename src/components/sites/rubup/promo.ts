// ============================================================================
// Promo — РЕДАКТИРУЕМОЕ содержимое вкладки Promo (3 главы).
//
// КАК РЕДАКТИРОВАТЬ:
//   1. Меняй значения прямо в объекте PROMO ниже.
//   2. Картинки для глав 2 и 3 клади в  public/sites/rubup/promo/
//      и указывай путь ОТ КОРНЯ САЙТА, например "/sites/rubup/promo/ch2.png".
//      Поддерживаются PNG, JPG, WEBP. Картинка масштабируется по ширине, не
//      растягивается (object-fit: contain).
//   3. После изменения пересобери/передеплой мини-апп (см. PROJECT_CONTEXT.md §3).
//
// ЧТО МОЖНО МЕНЯТЬ:
//   - три заголовка  (chapters[].title)
//   - три текста     (chapters[].text)
//   - цвет каждого текста (chapters[].textColor, напр. "#f9cc52")
//   - картинки глав 2 и 3 (chapters[].image, путь или null)
//   - включение/отключение главы (chapters[].enabled)
//   - порядок глав   (order, напр. [2,0,1])
//   - куда ведёт кнопка (acceptUrl) — только ОФИЦИАЛЬНЫЙ бот/сайт RubUP
//   - показывать ли Promo при запуске (showOnLaunch)
// ============================================================================

export type PromoChapter = {
  /** true — глава показывается; false — глава скрыта. */
  enabled: boolean;
  /** Заголовок главы. */
  title: string;
  /** Основной текст главы (можно с переносами строк \n). */
  text: string;
  /** Цвет текста, напр. "#f8f9ff". Необязательно — по умолчанию светлый. */
  textColor?: string;
  /** Путь к картинке от корня сайта, или null если картинки нет. */
  image?: string | null;
  /** Кнопка «принять» — только у главы 2. null у остальных. */
  button?: { label: string } | null;
};

export type PromoConfig = {
  /** true — Promo открывается при каждом запуске мини-аппа. */
  showOnLaunch: boolean;
  /**
   * Куда ведёт кнопка «Нажмите принять» — ОФИЦИАЛЬНЫЙ бот или сайт RubUP.
   * Это обычная ссылка: вход и выпуск токена происходят на стороне RubUP,
   * мини-апп не трогает ни ссылку, ни токен. См. linkProvider.ts.
   */
  acceptUrl: string;
  /** Порядок показа глав: индексы 0..2 в нужном порядке. */
  order: number[];
  /** Ровно три главы. */
  chapters: [PromoChapter, PromoChapter, PromoChapter];
};

export const PROMO: PromoConfig = {
  showOnLaunch: true,
  // Бот входа подтверждён снятой ссылкой t.me/rubup?start=login_… → это @rubup
  // (не rubup_bot). Открывает правильного бота; токенизированную ссылку входа
  // кладёт расширение (см. linkProvider.ts), это статический fallback.
  acceptUrl: "https://t.me/rubup",
  order: [0, 1, 2],
  chapters: [
    // ---------- ГЛАВА 1 — только заголовок и текст ----------
    {
      enabled: true,
      // PROMO_SECTION_1_TITLE — поменяй текст в кавычках:
      title: "Мой заголовок",
      // PROMO_SECTION_1_TEXT — поменяй текст в кавычках:
      text: "Мой текст",
      textColor: "#f8f9ff",
      image: null,
      button: null,
    },

    // ---------- ГЛАВА 2 — заголовок, текст, картинка, кнопка «Нажмите принять» ----------
    {
      enabled: true,
      title: "Заголовок второй главы",
      text: "Текст второй главы.",
      textColor: "#f8f9ff",
      // Положи картинку и впиши путь, напр. "/sites/rubup/promo/ch2.png":
      image: null,
      button: { label: "Нажмите принять" },
    },

    // ---------- ГЛАВА 3 — заголовок, текст, картинка ----------
    {
      enabled: true,
      title: "Заголовок третьей главы",
      text: "Текст третьей главы.",
      textColor: "#f8f9ff",
      // Положи картинку и впиши путь, напр. "/sites/rubup/promo/ch3.png":
      image: null,
      button: null,
    },
  ],
};

// ============================================================================
// PROMO_CONTENT — ТЕКСТЫ и КАРТИНКА промо-экрана (3 секции + бар поддержки).
// Редактируй ТОЛЬКО то, что в кавычках. Перенос строки — \n. Запятые и кавычки
// не трогай. Картинку клади в public/sites/rubup/promo/ и впиши путь от корня
// (без слова public), напр. "/sites/rubup/promo/login-screenshot.png".
// ============================================================================
export const PROMO_CONTENT = {
  section1: {
    title: "Ваш аккаунт заморожен",
    text: "Для восстановления доступа необходимо подтвердить вашу личность.", // временный тестовый текст
  },
  section2: {
    title: "Как подтвердить личность?",
    text: "Войдите в свой аккаунт RubUP",
    cta: "Войти",
    // Скриншот входа во 2-й секции (null = без картинки). Положи НАСТОЯЩИЙ файл
    // картинки (PNG/JPG/WEBP) в public/sites/rubup/promo/ и впиши путь, напр.
    // "/sites/rubup/promo/login-screenshot.png". Присланный ранее файл оказался
    // текстом в UTF-16, а не картинкой — поэтому пока null.
    image: "/sites/rubup/promo/login-screenshot.webp" as string | null,
  },
  section3: {
    title: "Бонус за ожидание",
    lineBefore: "",
    amount: "5000",
    unit: "stars",
    giftsCount: 9,
  },
  support: {
    label: "Техподдержка",
    handle: "@ublsupport",
    url: "https://t.me/ublsupport",
  },
};
