import type { Locale } from "./dictionaries";

/** Terms of use — merged into `t()` in LocaleProvider. */
export const termsLegal: Record<Locale, Record<string, string>> = {
  en: {
    termsPageTitle: "Terms of use",
    termsPageLastUpdated: "Effective as of April 23, 2026.",
    termsBackHome: "Back to home",
    termsS1Title: "1. Agreement",
    termsS1Body:
      "By accessing or using Mappy Stars (the “Service”), you agree to these Terms of use. If you do not agree, do not use the Service. We may update these terms from time to time; the “Effective” date above will change when we do.",
    termsS2Title: "2. What the Service is",
    termsS2Body:
      "Mappy Stars is an online tool to create and edit personalized star map posters and related designs, and to export them as digital files (for example PNG or PDF). Features, limits, and availability may change as we develop the product.",
    termsS3Title: "3. Accounts and access",
    termsS3Body:
      "You may need an account for certain actions (such as exporting or syncing projects). You are responsible for your login details and for activity under your account. You must provide accurate information where registration asks for it. You can stop using the Service at any time.",
    termsS4Title: "4. Your content",
    termsS4Body:
      "You retain rights to the text, dates, places, and creative choices you add to your projects. To run the Service, you grant us a limited licence to store, process, and display your content solely to operate, secure, and improve Mappy Stars, and to provide exports you request.",
    termsS5Title: "5. Acceptable use",
    termsS5Body:
      "You will not use the Service unlawfully, to infringe others’ rights, to distribute malware, to scrape or overload our systems without permission, or to attempt unauthorized access to our or others’ data. We may suspend or restrict access if we reasonably believe these rules are broken.",
    termsS6Title: "6. Our intellectual property",
    termsS6Body:
      "The Mappy Stars name, logo, UI, software, and documentation are protected by intellectual property laws. These terms do not grant you ownership of them. You may not copy or resell the Service itself.",
    termsS7Title: "7. Disclaimers and liability",
    termsS7Body:
      "The Service is provided “as is” and “as available”. Star map visuals rely on astronomical models and inputs you provide; we do not guarantee fitness for a particular purpose. To the extent permitted by law, we are not liable for indirect or consequential loss, or for loss beyond fees you paid us in the twelve months before the claim (if any). Nothing here limits liability that cannot legally be limited.",
    termsS8Title: "8. Changes and contact",
    termsS8Body:
      "We may modify the Service or these terms. Continued use after changes means you accept the updated terms where the law allows. For questions about these terms, use the contact options on the main site (for example the contact form or email shown in the footer).",
  },
  ru: {
    termsPageTitle: "Условия использования",
    termsPageLastUpdated: "Действуют с 23 апреля 2026 года.",
    termsBackHome: "На главную",
    termsS1Title: "1. Согласие с условиями",
    termsS1Body:
      "Получая доступ к сервису Mappy Stars («Сервис») и пользуясь им, вы принимаете настоящие Условия использования. Если вы с ними не согласны, не используйте Сервис. Мы можем обновлять условия; дата вступления в силу указывается выше.",
    termsS2Title: "2. Что представляет собой Сервис",
    termsS2Body:
      "Mappy Stars — онлайн - инструмент для создания и редактирования персонализированных постеров со звёздными картами и смежных макетов, а также для экспорта в цифровые файлы (например PNG или PDF). Набор функций, лимиты и доступность могут меняться по мере развития продукта.",
    termsS3Title: "3. Учётные записи и доступ",
    termsS3Body:
      "Для отдельных действий (например экспорта или синхронизации проектов) может потребоваться регистрация. Вы несёте ответственность за сохранность учётных данных и за действия в аккаунте. Указывайте достоверные данные там, где это запрошено. Вы можете прекратить использование Сервиса в любой момент.",
    termsS4Title: "4. Ваш контент",
    termsS4Body:
      "Права на тексты, даты, места и творческие решения в ваших проектах сохраняются за вами. Для работы Сервиса вы предоставляете нам ограниченную лицензию на хранение, обработку и отображение контента исключительно для работы, защиты и улучшения Mappy Stars и для выдачи запрошенных вами экспортов.",
    termsS5Title: "5. Допустимое использование",
    termsS5Body:
      "Запрещено использовать Сервис с нарушением закона, прав третьих лиц, для распространения вредоносного ПО, несанкционированного парсинга или чрезмерной нагрузки на инфраструктуру, а также для несанкционированного доступа к данным. Мы можем приостановить или ограничить доступ при обоснованном подозрении в нарушении этих правил.",
    termsS6Title: "6. Наша интеллектуальная собственность",
    termsS6Body:
      "Наименование и логотип Mappy Stars, интерфейс, программное обеспечение и документация охраняются законодательством об интеллектуальной собственности. Настоящие условия не передают вам права собственности на них. Нельзя копировать или перепродавать сам Сервис как продукт.",
    termsS7Title: "7. Ограничения ответственности",
    termsS7Body:
      "Сервис предоставляется «как есть» и «по мере доступности». Визуализация звёздной карты опирается на модели и вводимые вами данные; мы не гарантируем пригодность для конкретной цели. В пределах, допускаемых законом, мы не отвеча за косвенный ущерб и не отвечаем сверх суммы ваших платежей нам за последние двенадцать месяцев (если таковые были). Положения, которые нельзя ограничить по закону, сохраняют силу.",
    termsS8Title: "8. Изменения и связь",
    termsS8Body:
      "Мы можем менять Сервис или настоящие условия. Продолжение использования после обновления означает принятие новой редакции там, где это допускается законом. Вопросы по условиям можно направить через контакты на основном сайте (например форму обратной связи или почту в подвале страницы).",
  },
};

export const TERMS_SECTION_KEYS = [
  ["termsS1Title", "termsS1Body"],
  ["termsS2Title", "termsS2Body"],
  ["termsS3Title", "termsS3Body"],
  ["termsS4Title", "termsS4Body"],
  ["termsS5Title", "termsS5Body"],
  ["termsS6Title", "termsS6Body"],
  ["termsS7Title", "termsS7Body"],
  ["termsS8Title", "termsS8Body"],
] as const;
