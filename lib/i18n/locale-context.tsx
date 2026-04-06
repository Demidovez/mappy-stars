"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Locale = "en" | "ru";

const dictionaries: Record<Locale, Record<string, string>> = {
  en: {
    appTitle: "Mappy-Stars",
    heroTitle: "Build a memorable poster in your browser",
    heroSubtitle:
      "Create a star map gift with a layered editor, server-side export, and promo-based Pro access.",
    demoEditor: "Open demo editor",
    projects: "Projects",
    auth: "Sign in",
    signOut: "Sign out",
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
    createProject: "Create project",
    emptyProjects: "No projects yet. Create your first poster to start editing.",
    save: "Save",
    exportPng: "Export PNG",
    exportPdf: "Export PDF",
    editor: "Editor",
    demoMode: "Demo mode",
    projectName: "Project name",
    projectDescription: "Description",
    canvasWidth: "Poster width",
    canvasHeight: "Poster height",
    backgroundColor: "Background color",
    layers: "Layers",
    inspector: "Inspector",
    addStarMap: "Add star map",
    addDate: "Add date",
    addDivider: "Add divider",
    addText: "Add text",
    delete: "Delete",
    moveUp: "Move up",
    moveDown: "Move down",
    noSelection: "Select an element to edit its properties.",
    positionX: "Position X",
    positionY: "Position Y",
    width: "Width",
    height: "Height",
    rotation: "Rotation",
    shape: "Shape",
    circle: "Circle",
    square: "Square",
    starBackground: "Star map background",
    starColor: "Stars color",
    dateField: "Date",
    dateFormat: "Date format",
    textField: "Text",
    textColor: "Text color",
    fontFamily: "Font family",
    fontSize: "Font size",
    fontWeight: "Font weight",
    thickness: "Thickness",
    align: "Align",
    left: "Left",
    center: "Center",
    right: "Right",
    promoCode: "Promo code",
    activatePromo: "Activate VIP1",
    plan: "Plan",
    currentPlan: "Current plan",
    saveSuccess: "Project saved",
    exportSuccess: "Export is ready",
    openProjects: "Open dashboard",
    createFirstProject: "Create first project",
    deleteProject: "Delete project",
    proRequired: "Export requires Pro access. Activate VIP1 first.",
    lastSaved: "Last saved",
    statusUnsaved: "Unsaved changes",
    statusSynced: "Synced",
    demoNotice: "The demo editor runs without backend persistence.",
    authHint: "Sign in to save projects and export posters.",
  },
  ru: {
    appTitle: "Mappy-Stars",
    heroTitle: "Создавайте памятные постеры прямо в браузере",
    heroSubtitle:
      "Собирайте постер со звездной картой в редакторе со слоями и экспортируйте его на сервере.",
    demoEditor: "Открыть демо-редактор",
    projects: "Проекты",
    auth: "Войти",
    signOut: "Выйти",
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
    createProject: "Создать проект",
    emptyProjects: "Проектов пока нет. Создайте первый постер и начните редактирование.",
    save: "Сохранить",
    exportPng: "Экспорт PNG",
    exportPdf: "Экспорт PDF",
    editor: "Редактор",
    demoMode: "Демо-режим",
    projectName: "Название проекта",
    projectDescription: "Описание",
    canvasWidth: "Ширина постера",
    canvasHeight: "Высота постера",
    backgroundColor: "Цвет фона",
    layers: "Слои",
    inspector: "Инспектор",
    addStarMap: "Добавить карту звезд",
    addDate: "Добавить дату",
    addDivider: "Добавить разделитель",
    addText: "Добавить текст",
    delete: "Удалить",
    moveUp: "Выше",
    moveDown: "Ниже",
    noSelection: "Выберите элемент, чтобы изменить его свойства.",
    positionX: "Позиция X",
    positionY: "Позиция Y",
    width: "Ширина",
    height: "Высота",
    rotation: "Поворот",
    shape: "Форма",
    circle: "Круг",
    square: "Квадрат",
    starBackground: "Фон карты",
    starColor: "Цвет звезд",
    dateField: "Дата",
    dateFormat: "Формат даты",
    textField: "Текст",
    textColor: "Цвет текста",
    fontFamily: "Шрифт",
    fontSize: "Размер шрифта",
    fontWeight: "Толщина шрифта",
    thickness: "Толщина",
    align: "Выравнивание",
    left: "Слева",
    center: "По центру",
    right: "Справа",
    promoCode: "Промокод",
    activatePromo: "Активировать VIP1",
    plan: "Тариф",
    currentPlan: "Текущий тариф",
    saveSuccess: "Проект сохранен",
    exportSuccess: "Экспорт готов",
    openProjects: "Открыть проекты",
    createFirstProject: "Создать первый проект",
    deleteProject: "Удалить проект",
    proRequired: "Экспорт доступен только в Pro. Активируйте VIP1.",
    lastSaved: "Последнее сохранение",
    statusUnsaved: "Есть несохраненные изменения",
    statusSynced: "Синхронизировано",
    demoNotice: "Демо-редактор работает без сохранения на backend.",
    authHint: "Войдите, чтобы сохранять проекты и экспортировать постеры.",
  },
};

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const savedLocale = window.localStorage.getItem("mappy-stars-locale");
    if (savedLocale === "en" || savedLocale === "ru") {
      setLocaleState(savedLocale);
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => {
        window.localStorage.setItem("mappy-stars-locale", nextLocale);
        setLocaleState(nextLocale);
      },
      t: (key) => dictionaries[locale][key] ?? key,
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }

  return context;
}
