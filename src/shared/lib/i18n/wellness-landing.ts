import type { Locale } from "./dictionaries";

/** Marketing landing (wellness) — merged into `t()` in LocaleProvider. */
export const wellnessLanding: Record<Locale, Record<string, string>> = {
  en: {
    homeNavHome: "Home",
    homeNavAbout: "About",
    homeNavServices: "Services",
    homeHeroTitle: "Your date\nYour stars\nYour story",
    homeHeroTitleLead: "Your date\nYour stars\nYour ",
    homeHeroTitleEmphasis: "story",
    homeHeroSubtitle:
      "Capture the stars exactly as they shone in your special moment.",
    homeHeroCta: "Create",
    homeHeroPosterAlt: "Example personalized star map poster",
    homeAboutEyebrow: "How it works",
    homeAboutTitle: "Create your star map in a minute",
    homeAboutBodyBefore:
      "Add your star map, enter the date, time, and place. You’ll see the stars exactly as they were at the best moment of your life. Add a few personal touches—and ",
    homeAboutBodyEmphasis: "you’re done!",
    homeAboutBodyAfter:
      " All that’s left is to print it and hang it on the wall.",
    homeAboutCta: "Try it",
    homeServicesEyebrow: "Services",
    homeServicesTitle: "Your path to well-being",
    homeServicesIntro:
      "Discover expert guidance for a calmer mind and a more balanced life.",
    homeSvcMindTitle: "Mindfulness & meditation",
    homeSvcMindDesc:
      "Guided meditation sessions and stress management techniques.",
    homeSvcTherapyTitle: "One-on-one therapy",
    homeSvcTherapyDesc:
      "Virtual and in-person sessions with licensed professionals.",
    homeSvcCoachingTitle: "Wellness coaching",
    homeSvcCoachingP1:
      "Personalized guidance to build healthier habits, manage stress, and find balance across your life.",
    homeSvcCoachingP2:
      "Our coaches help you create sustainable routines for mental, emotional, and physical well-being.",
    homeBtnLearnMore: "Learn more",
    homeBtnExplore: "Explore",
    homeBtnUse: "Use",
    homeBtnSend: "Send message",
    homeBtnStart: "Get started",
    homeBtnFindTherapist: "Find a therapist",
    homeBtnJoinCommunity: "Join the community",
    homeTestimonialsEyebrow: "Cases",
    homeTestimonialsTitle: "Why do you need a poster?",
    homeTestimonialsIntro:
      "Here are a few reasons why a star map poster is exactly what you need.",
    homeAriaCarouselPrev: "Previous",
    homeAriaCarouselNext: "Next",
    homeAriaOpenExamplePreview: "View full size",
    homeAriaCloseLightbox: "Close",
    homeTestimonial1:
      "“A star map poster is a thoughtful birthday gift—the sky on their day, in the place that matters to them.”",
    homeTestimonial1Author: "— Birthday gift",
    homeTestimonial2:
      "“A star map poster is a meaningful wedding gift—the night sky from the ceremony, the first dance, or the place where yes was said.”",
    homeTestimonial2Author: "— Wedding gift",
    homeTestimonial3:
      "“New home, new chapter—a star map from the day you got the keys is a housewarming gift with a real story behind it.”",
    homeTestimonial3Author: "— Housewarming",
    homeTestimonial4:
      "“Celebrate an anniversary with the sky from your wedding, first date, or the night you met—same stars, years later.”",
    homeTestimonial4Author: "— Anniversary",
    homeTestimonial5:
      "“For a birth or adoption day, capture the sky the moment they arrived—a keepsake new parents can treasure.”",
    homeTestimonial5Author: "— New baby",
    homeTestimonial6:
      "“Valentine’s or any day you want to say ‘I love you’—a star map built around a moment only the two of you share.”",
    homeTestimonial6Author: "— For someone special",
    homePartnersTitleBefore: "Digital poster only: high-quality export — we ",
    homePartnersTitleEmphasis: "don't print",
    homePartnersTitleAfter: "!",
    homeResourcesEyebrow: "For inspiration",
    homeResourcesTitleBefore: "Examples for your ",
    homeResourcesTitleEmphasis: "ideas",
    homeResourcesTitleAfter: " and plans",
    homeResourcesIntro:
      "Here are a few ways to put together your star map poster. Use them as a starting point and make your version unique!",
    homeResourcesMoreBtn: "More options",
    homeResArticlesTitle: "Classic",
    homeResArticlesDesc: "A simple standard poster example",
    homeResMeditationTitle: "Tenderness",
    homeResMeditationDesc: "A gentle design for a gentle moment",
    homeResWebinarsTitle: "Night",
    homeResWebinarsDesc: "Dark design for a bright\nmoment in life",
    homeResMinimalTitle: "Minimal",
    homeResMinimalDesc:
      "Plenty of white space and one short line—your star map stays the hero of the sheet.",
    homeResFocusTitle: "Focus",
    homeResFocusDesc:
      "An oversized date and a bold constellation outline; everything else quietly steps back.",
    homeResKeepsakeTitle: "Keepsake",
    homeResKeepsakeDesc:
      "A neat frame and a handwritten-style caption—like a postcard you tuck into a drawer.",
    homeResAtlasTitle: "Atlas",
    homeResAtlasDesc:
      "A wide layout with a slim legend strip—room for coordinates, a short quote, and tiny constellations along the margin.",
    homeResMonogramTitle: "Monogram",
    homeResMonogramDesc:
      "Your initials sit in a corner medallion so the sky reads like a personal seal.",
    homeResHorizonTitle: "Horizon",
    homeResHorizonDesc:
      "A soft horizon curve grounds the map; the title floats just above that skyline.",
    homeCommunityEyebrow: "Community",
    homeCommunityTitleBefore: "Want to stay in the loop on ",
    homeCommunityTitleEmphasis: "updates",
    homeCommunityTitleAfter: "?",
    homeCommunityBody:
      "Follow new features, news, and updates. You can also ask questions or report issues—someone will always help and get back to you!",
    homeFaqEyebrow: "Need help?",
    homeFaqTitle: "Frequently asked questions",
    homeFaqIntroEmphasis: "Answers",
    homeFaqIntroRest:
      " to common questions about creating, editing, and exporting your poster in Mappy Stars — and about the product itself.",
    homeFaqQ1: "How accurate is the sky for the date, time, and place I enter?",
    homeFaqA1:
      "Your map is generated from astronomical data for the coordinates and instant you provide. For a wall poster, being within a few kilometers and a few minutes is usually plenty; for the closest match to the real sky, use the exact address or coordinates, correct local time, and the right time zone.",
    homeFaqQ2: "Can I change the design after I’ve started?",
    homeFaqA2:
      "Yes. You can adjust text, colors, layout, and decorative elements until you export. Nothing is final until you download your file.",
    homeFaqQ3: "How do I print it—and what can I export?",
    homeFaqA3:
      "From the editor you can export a high-resolution PNG or PDF and send it to any print shop or print at home. Matte or satin paper and larger sizes (for example A3 or A2) help tiny stars stay crisp.",
    homeFaqQ4: "Do I need an account to create or download a poster?",
    homeFaqA4:
      "You can start and edit as a guest. Signing in is required to export PNG or PDF and to keep drafts and downloads tied to one account when you switch devices.",
    homeFaqQ5: "What if I don’t know the exact time of the moment?",
    homeFaqA5:
      "Use your best estimate—many people pick noon local time. The sky shifts slowly over a few hours; for birthdays, proposals, or weddings the difference is often invisible on a poster. If you learn the exact time later, update it and export again.",
    homeFaqQ6: "Is my date, location, and caption kept private?",
    homeFaqA6:
      "Your project stays with your account; we don’t publish your personal moments or captions for marketing without your permission. For details on storage and retention, see our Privacy Policy.",
    homeContactEyebrow: "Get in touch",
    homeContactTitle: "Questions about your star map poster?",
    homeContactIntroEmphasis: "Ask",
    homeContactIntroRest:
      " about the editor, exporting your file, your project, or anything else about Mappy Stars—we’re happy to help.",
    homeContactDetailsHeading: "Contact details",
    homeLabelEmail: "Email",
    homeContactEmailValue: "nikolaydemidovez@gmail.com",
    homeContactTelegramDisplay: "t.me/mappy_stars_official",
    homeContactHours:
      "We typically respond within 12 hours. You can reach out about anything—questions, feedback, or suggestions.",
    homeContactSubmitSuccess: "Message sent. We’ll get back to you soon.",
    homeContactSubmitError:
      "Could not send the message. Please try again or write to us by email.",
    homeFormHeading: "Send us a message",
    homeFormContactLabel: "Your contact",
    homeFormMessageLabel: "Message",
    homePlaceholderContact: "How to reach you (email, Telegram)",
    homePlaceholderMessage: "Your message",
    homeFormMessageHint: "Up to 3000 characters",
    homeFooterAbout: "About",
    homeFooterServices: "Services",
    homeFooterTherapists: "Therapists",
    homeFooterResources: "Resources",
    homeFooterContact: "Contact",
    homeFooterTerms: "Terms of use",
    homeFooterPrivacy: "Privacy policy",
    homeFooterTelegram: "Telegram",
    homeCopyright: "© {{year}} Mappy Stars. All rights reserved.",
    homeFooterCtaTitle: "Create your poster with your story",
    homeAriaLoading: "Loading",
    homeAriaAccount: "Account",
  },
  ru: {
    homeNavHome: "Главная",
    homeNavAbout: "О нас",
    homeNavServices: "Услуги",
    homeHeroTitle: "Твоя дата\nТвои звёзды\nТвоя история",
    homeHeroTitleLead: "Твоя дата\nТвои звёзды\nТвоя ",
    homeHeroTitleEmphasis: "история",
    homeHeroSubtitle:
      "Запечатлейте звёзды именно такими, какими они сияли в ваш особенный миг.",
    homeHeroCta: "Создать",
    homeHeroPosterAlt: "Пример постера с картой звёздного неба",
    homeAboutEyebrow: "Как это работает",
    homeAboutTitle: "Создайте свою звёздную карту за минуту",
    homeAboutBodyBefore:
      "Добавьте звёздную карту, укажите дату, время и место. Вы сможете увидеть звёзды, которые были в лучший момент вашей жизни. Добавьте пару интересных деталей. ",
    homeAboutBodyEmphasis: "И готово!",
    homeAboutBodyAfter: " Останется только распечатать и повесить на стену!",
    homeAboutCta: "Попробовать",
    homeServicesEyebrow: "Услуги",
    homeServicesTitle: "Ваш путь к гармонии",
    homeServicesIntro:
      "Экспертная поддержка для спокойствия ума и сбалансированной жизни.",
    homeSvcMindTitle: "Осознанность и медитация",
    homeSvcMindDesc:
      "Практики медитации с ведущим и техники управления стрессом.",
    homeSvcTherapyTitle: "Индивидуальная терапия",
    homeSvcTherapyDesc:
      "Онлайн и очные сессии с лицензированными специалистами.",
    homeSvcCoachingTitle: "Коучинг здоровья",
    homeSvcCoachingP1:
      "Персональные рекомендации, чтобы выстроить полезные привычки, справляться со стрессом и найти баланс в разных сферах жизни.",
    homeSvcCoachingP2:
      "Коучи помогают закрепить устойчивые ритуалы для психического, эмоционального и физического благополучия.",
    homeBtnLearnMore: "Подробнее",
    homeBtnExplore: "Смотреть",
    homeBtnUse: "Использовать",
    homeBtnSend: "Отправить",
    homeBtnStart: "Начать",
    homeBtnFindTherapist: "Найти специалиста",
    homeBtnJoinCommunity: "Вступить в сообщество",
    homeTestimonialsEyebrow: "Кейсы",
    homeTestimonialsTitle: "Зачем нужен постер?",
    homeTestimonialsIntro:
      "Вот несколько причин, когда постер со звёздной картой — это то, что нужно.",
    homeAriaCarouselPrev: "Назад",
    homeAriaCarouselNext: "Вперёд",
    homeAriaOpenExamplePreview: "Открыть в полный размер",
    homeAriaCloseLightbox: "Закрыть",
    homeTestimonial1:
      "«Постер со звёздной картой — тёплый персональный подарок на день рождения: звёздное небо в тот день и в том месте, которое важно для именинника.»",
    homeTestimonial1Author: "— Подарок на день рождения",
    homeTestimonial2:
      "«Постер со звёздной картой — символичный подарок на свадьбу: небо в момент церемонии, первого танца или в том месте, где было сказано „да“.»",
    homeTestimonial2Author: "— Подарок на свадьбу",
    homeTestimonial3:
      "«Новоселье или первый общий дом — зафиксируйте звёздное небо в день, когда вы получили ключи: подарок с настоящей историей.»",
    homeTestimonial3Author: "— Новоселье",
    homeTestimonial4:
      "«Годовщина свадьбы или первого свидания — те же звёзды, что светили в ваш особенный вечер, только на стене.»",
    homeTestimonial4Author: "— Годовщина",
    homeTestimonial5:
      "«Рождение или появление малыша в семье — небо в тот момент, когда всё изменилось: трогательный подарок родителям.»",
    homeTestimonial5Author: "— Рождение ребёнка",
    homeTestimonial6:
      "«Ко Дню святого Валентина или просто близкому человеку — ваше общее небо в день, который дорог только вам двоим.»",
    homeTestimonial6Author: "— Особый человек",
    homePartnersTitleBefore:
      "Только цифровой постер: экспорт в высоком качестве, ",
    homePartnersTitleEmphasis: "без печати",
    homePartnersTitleAfter: "!",
    homeResourcesEyebrow: "Для вдохновения",
    homeResourcesTitleBefore: "Примеры для ваших ",
    homeResourcesTitleEmphasis: "идей",
    homeResourcesTitleAfter: " и задумок",
    homeResourcesIntro:
      "Здесь несколько вариантов, как вы можете собрать постер со звёздной картой. Возьмите за основу и сделайте ваш вариант уникальным!",
    homeResourcesMoreBtn: "Еще варианты",
    homeResArticlesTitle: "Классика",
    homeResArticlesDesc: "Стандартный пример легкого постера",
    homeResMeditationTitle: "Нежность",
    homeResMeditationDesc: "Нежный дизайн нежного момента",
    homeResWebinarsTitle: "Ночной",
    homeResWebinarsDesc: "Темный дизайн яркого\nмомента жизни",
    homeResMinimalTitle: "Минимализм",
    homeResMinimalDesc:
      "Мало текста и много воздуха: одна фраза и звёздная карта на весь лист.",
    homeResFocusTitle: "Акцент",
    homeResFocusDesc:
      "Крупная дата и контур созвездия — остальное не спорит со звёздами.",
    homeResKeepsakeTitle: "Открытка",
    homeResKeepsakeDesc:
      "Аккуратная рамка и подпись к моменту — как открытка из семейного архива.",
    homeResAtlasTitle: "Атлас",
    homeResAtlasDesc:
      "Широкий формат и узкая полоса легенды — место для координат, короткой цитаты и мелких созвездий по полю.",
    homeResMonogramTitle: "Монограмма",
    homeResMonogramDesc:
      "Инициалы в углу-медальоне: небо читается как личная печать.",
    homeResHorizonTitle: "Горизонт",
    homeResHorizonDesc:
      "Мягкая линия горизонта опускает карту к земле; заголовок парит чуть над «линией неба».",
    homeCommunityEyebrow: "Сообщество",
    homeCommunityTitleBefore: "Хотите быть в курсе ",
    homeCommunityTitleEmphasis: "обновлений",
    homeCommunityTitleAfter: "?",
    homeCommunityBody:
      "Следите за новыми функциями, новостями и обновлениями. Вы также можете задавать возникшие вопросы или писать о проблемах — вам всегда помогут и дадут ответы!",
    homeFaqEyebrow: "Нужна помощь?",
    homeFaqTitle: "Частые вопросы",
    homeFaqIntroEmphasis: "Ответы",
    homeFaqIntroRest:
      " на распространённые вопросы об создании, редактировании, экспорте постера в Mappy Stars. И о самом сервисе.",
    homeFaqQ1: "Насколько точна карта неба для моей даты, времени и места?",
    homeFaqA1:
      "Карта строится по астрономическим данным для координат и момента, которые вы вводите. Для постера на стену обычно достаточно погрешности в несколько километров и несколько минут; чтобы максимально совпасть с реальным небом, укажите точный адрес или координаты, местное время и верную часовую зону.",
    homeFaqQ2: "Можно ли менять оформление после того, как начал?",
    homeFaqA2:
      "Да. До экспорта можно править текст, цвета, композицию и декор. Финальная версия — только после скачивания файла.",
    homeFaqQ3: "Как лучше распечатать и в каком виде можно скачать?",
    homeFaqA3:
      "В редакторе доступен экспорт в высоком разрешении в PNG или PDF — файл можно отнести в типографию или распечатать дома. Для мелких звёзд удобнее матовая или сатиновая бумага и крупный формат, например A3 или A2.",
    homeFaqQ4: "Нужен ли аккаунт, чтобы сделать или скачать постер?",
    homeFaqA4:
      "Собрать макет можно и без входа в гостевом режиме. Чтобы выгрузить PNG или PDF и не потерять черновики при смене устройства, войдите в аккаунт — экспорт и сохранённые проекты привязаны к профилю.",
    homeFaqQ5: "Что делать, если я не знаю точное время события?",
    homeFaqA5:
      "Укажите разумную оценку — часто берут полдень по местному времени. Небо за несколько часов сдвигается несильно; для дня рождения, предложения или свадьбы на постере разница часто незаметна. Узнали точное время позже — обновите данные и экспортируйте снова.",
    homeFaqQ6: "Приватны ли дата, место и моя подпись на постере?",
    homeFaqA6:
      "Проект хранится в связке с вашим аккаунтом; мы не публикуем ваши личные моменты и подписи в рекламе без согласия. Подробности о хранении и сроках — в политике конфиденциальности.",
    homeContactEyebrow: "Свяжитесь с нами",
    homeContactTitle: "Вопросы по звёздному постеру или сервису?",
    homeContactIntroEmphasis: "Напишите",
    homeContactIntroRest:
      ", если что-то неясно в редакторе, при экспорте PNG или PDF, по проекту или по самой карте неба — подскажем.",
    homeContactDetailsHeading: "Контакты:",
    homeLabelEmail: "Почта",
    homeContactEmailValue: "nikolaydemidovez@gmail.com",
    homeContactTelegramDisplay: "t.me/mappy_stars_official",
    homeContactHours:
      "Обычно отвечаем в течение 12 часов. Можно писать по любому вопросу или с предложениями и идеями — будем рады помочь.",
    homeContactSubmitSuccess: "Сообщение отправлено. Скоро ответим.",
    homeContactSubmitError:
      "Не удалось отправить сообщение. Попробуйте ещё раз или напишите на почту.",
    homeFormHeading: "Напишите нам",
    homeFormContactLabel: "Ваш контакт",
    homeFormMessageLabel: "Сообщение",
    homePlaceholderContact: "Как с вами связаться (почта, Telegram)",
    homePlaceholderMessage: "Ваше сообщение",
    homeFormMessageHint: "Не больше 3000 символов",
    homeFooterAbout: "О нас",
    homeFooterServices: "Услуги",
    homeFooterTherapists: "Специалисты",
    homeFooterResources: "Материалы",
    homeFooterContact: "Контакты",
    homeFooterTerms: "Условия использования",
    homeFooterPrivacy: "Политика конфиденциальности",
    homeFooterTelegram: "Telegram",
    homeCopyright: "© {{year}} Mappy Stars. Все права защищены.",
    homeFooterCtaTitle: "Создай свой постер со своей историей",
    homeAriaLoading: "Загрузка",
    homeAriaAccount: "Аккаунт",
  },
};
