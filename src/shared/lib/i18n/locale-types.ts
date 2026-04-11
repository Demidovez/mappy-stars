export type Locale = "en" | "ru";

export const dictionaries: Record<Locale, Record<string, string>> = {
  en: {
    appTitle: "Mappy-Stars",
    heroTitle: "Turn a meaningful date into a poster written in the stars",
    heroSubtitle:
      "Mappy-Stars is an online poster builder where you compose a star map, date, divider, and text in a Figma-like editor, then export everything on the server.",
    landingHeroEyebrow: "Star map poster builder",
    landingPrimaryCta: "Create your poster",
    landingSecondaryCta: "See how it works",
    landingHeroCardBadge: "Poster preview",
    landingHeroCardTitle: "A memory framed as a constellation",
    landingHeroCardDate: "September 12, 2024",
    landingHeroCardText: "The night everything aligned",
    landingFeaturesTitle: "What you can do",
    landingFeaturesSubtitle:
      "The first MVP is focused on a clear flow: create, customize, save, and export.",
    landingFeatureEditorTitle: "Figma-like editor",
    landingFeatureEditorDesc:
      "Manage layers on the left, edit properties on the right, and position elements on the canvas.",
    landingFeatureStarMapTitle: "Meaningful star map",
    landingFeatureStarMapDesc:
      "Build a poster around a specific date and choose the shape, background, and star colors.",
    landingFeatureExportTitle: "Server-side export",
    landingFeatureExportDesc:
      "Generate PNG and PDF on the server so poster creation stays controlled and abuse-resistant.",
    landingFeatureExperienceTitle: "Themes and languages",
    landingFeatureExperienceDesc:
      "Switch between light and dark mode and use the interface in English or Russian.",
    landingStepsTitle: "How it works",
    landingStepsSubtitle:
      "The user flow stays simple while rendering, storage, and export logic remain on the backend.",
    landingStep1Title: "1. Start a project",
    landingStep1Desc:
      "Create a poster project and open the editor with the initial set of elements.",
    landingStep2Title: "2. Customize every layer",
    landingStep2Desc:
      "Adjust the star map, date, divider, and text until the poster matches the moment you want to capture.",
    landingStep3Title: "3. Save and export",
    landingStep3Desc:
      "Store the project, activate Pro access with VIP1 if needed, and export the final poster as PNG or PDF.",
    landingArchitectureTitle: "How the project is built",
    landingArchitectureSubtitle:
      "The product is split into focused services so the editor remains fast and poster generation stays secure.",
    landingArchitectureFrontendTitle: "Frontend",
    landingArchitectureFrontendDesc:
      "Next.js, React, Chakra UI, localization, responsive layout, and the editor experience.",
    landingArchitectureBackendTitle: "Backend",
    landingArchitectureBackendDesc:
      "NestJS modules for authentication, projects, promo codes, subscriptions, and export jobs.",
    landingArchitectureStarMapTitle: "Star map service",
    landingArchitectureStarMapDesc:
      "A dedicated service returns SVG for the star map contract and can later be replaced by real astronomy logic.",
    landingArchitectureConfigTitle: "Deployment",
    landingArchitectureConfigDesc:
      "Dockerfiles and Docker Compose make local startup and VPS deployment predictable.",
    landingFooterTitle: "Build a gift around a date that matters",
    landingFooterSubtitle:
      "Design the poster in the browser, keep generation on the server, and grow from MVP to production.",
    projects: "Projects",
    auth: "Sign in",
    signOut: "Sign out",
    switchToLightTheme: "Light",
    switchToDarkTheme: "Dark",
    email: "Email",
    password: "Password",
    displayName: "Display name",
    register: "Create account",
    login: "Login",
    authEmailRequired: "Enter your email address",
    authEmailInvalid: "Enter a valid email address",
    authPasswordRequired: "Enter your password",
    authPasswordTooShort: "Password must be at least 8 characters",
    loading: "Loading...",
    openProjects: "Open dashboard",
    authHint: "Sign in to save projects and export posters.",
  },
  ru: {
    appTitle: "Mappy-Stars",
    heroTitle: "Превратите важную дату в постер, написанный звездами",
    heroSubtitle:
      "Mappy-Stars — это онлайн-конструктор постеров, где можно собрать звездную карту, дату, разделитель и текст в редакторе в стиле Figma, а потом экспортировать результат на сервере.",
    landingHeroEyebrow: "Конструктор постеров со звездной картой",
    landingPrimaryCta: "Создать постер",
    landingSecondaryCta: "Как это работает",
    landingHeroCardBadge: "Превью постера",
    landingHeroCardTitle: "Памятный момент в виде созвездия",
    landingHeroCardDate: "12 сентября 2024",
    landingHeroCardText: "Ночь, когда все совпало",
    landingFeaturesTitle: "Что умеет сервис",
    landingFeaturesSubtitle:
      "Первый MVP сосредоточен на понятном сценарии: создать, настроить, сохранить и экспортировать.",
    landingFeatureEditorTitle: "Редактор в стиле Figma",
    landingFeatureEditorDesc:
      "Слои слева, свойства справа и свободное размещение элементов на холсте.",
    landingFeatureStarMapTitle: "Осмысленная звездная карта",
    landingFeatureStarMapDesc:
      "Собирайте постер вокруг конкретной даты и настраивайте форму, фон и цвет звезд.",
    landingFeatureExportTitle: "Серверный экспорт",
    landingFeatureExportDesc:
      "PNG и PDF генерируются на сервере, поэтому экспорт остается контролируемым и защищенным от abuse.",
    landingFeatureExperienceTitle: "Темы и языки",
    landingFeatureExperienceDesc:
      "Переключайте светлую и темную тему и используйте интерфейс на русском или английском.",
    landingStepsTitle: "Как это работает",
    landingStepsSubtitle:
      "Для пользователя все должно быть просто, а рендеринг, хранение и экспорт остаются на backend.",
    landingStep1Title: "1. Создайте проект",
    landingStep1Desc:
      "Откройте новый постер и сразу получите стартовый набор элементов.",
    landingStep2Title: "2. Настройте композицию",
    landingStep2Desc:
      "Меняйте звездную карту, дату, разделитель и текст, пока постер не передаст нужную историю.",
    landingStep3Title: "3. Сохраните и экспортируйте",
    landingStep3Desc:
      "Сохраняйте проект, активируйте Pro через VIP1 при необходимости и выгружайте итоговый PNG или PDF.",
    landingArchitectureTitle: "Как устроен проект",
    landingArchitectureSubtitle:
      "Продукт разделен на отдельные сервисы, чтобы редактор оставался быстрым, а генерация постеров — безопасной.",
    landingArchitectureFrontendTitle: "Frontend",
    landingArchitectureFrontendDesc:
      "Next.js, React, Chakra UI, локализация, адаптивная верстка и сам редактор.",
    landingArchitectureBackendTitle: "Backend",
    landingArchitectureBackendDesc:
      "NestJS-модули для авторизации, проектов, промокодов, тарифов и экспортных задач.",
    landingArchitectureStarMapTitle: "Star-map service",
    landingArchitectureStarMapDesc:
      "Отдельный сервис возвращает SVG по контракту звездной карты и позже может получить реальную астрономическую логику.",
    landingArchitectureConfigTitle: "Деплой",
    landingArchitectureConfigDesc:
      "Dockerfile и Docker Compose делают локальный запуск и деплой на VPS предсказуемыми.",
    landingFooterTitle: "Соберите подарок вокруг даты, которая важна",
    landingFooterSubtitle:
      "Создавайте постер в браузере, генерируйте его на сервере и развивайте продукт от MVP до production.",
    projects: "Проекты",
    auth: "Войти",
    signOut: "Выйти",
    switchToLightTheme: "Светлая",
    switchToDarkTheme: "Темная",
    email: "Email",
    password: "Пароль",
    displayName: "Имя",
    register: "Создать аккаунт",
    login: "Войти",
    authEmailRequired: "Введите email",
    authEmailInvalid: "Введите корректный email",
    authPasswordRequired: "Введите пароль",
    authPasswordTooShort: "Пароль должен содержать минимум 8 символов",
    loading: "Загрузка...",
    openProjects: "Открыть проекты",
    authHint: "Войдите, чтобы сохранять проекты и экспортировать постеры.",
  },
};
