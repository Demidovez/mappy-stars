"use client";

import { Images, LayoutGrid, LogIn, PencilLine } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/entities/user";
import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  LocaleSwitcher,
  ThemeToggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  UserAccountMenu,
} from "@/shared/ui";

const RAIL_TOOLTIP_DELAY_MS = 1000;

function readStoredLastProjectId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(LAST_EDITOR_PROJECT_ID_KEY);
    const id = typeof raw === "string" ? raw.trim() : "";

    return id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

export function AppSideRail() {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const { session, logout, isLoading: authLoading } = useAuth();
  const { t, locale, setLocale } = useLocale();

  const homeLogoSrc =
    resolvedTheme === "light" ? "/logo-light.svg" : "/logo.svg";

  const editorProjectIdFromPath = useMemo(() => {
    if (!pathname?.startsWith("/projects/")) {
      return null;
    }

    const rest = pathname.slice("/projects/".length);
    const segment = rest.split("/")[0] ?? "";

    return segment.length > 0 && segment !== "projects" ? segment : null;
  }, [pathname]);

  /** Session storage is unavailable on the server; reading it on first paint causes SSR/client markup mismatch. */
  const [lastEditorProjectIdFromStorage, setLastEditorProjectIdFromStorage] =
    useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setLastEditorProjectIdFromStorage(readStoredLastProjectId());
    });
  }, []);

  const editorHref = useMemo(() => {
    if (editorProjectIdFromPath) {
      return `/projects/${editorProjectIdFromPath}`;
    }

    return lastEditorProjectIdFromStorage
      ? `/projects/${lastEditorProjectIdFromStorage}`
      : null;
  }, [editorProjectIdFromPath, lastEditorProjectIdFromStorage]);

  const projectsActive = pathname === "/projects";
  const editorActive = Boolean(editorProjectIdFromPath);

  const [galleryOpen, setGalleryOpen] = useState(false);

  const railIconButtonBase =
    "size-8 shrink-0 p-0 text-muted-foreground hover:text-foreground";

  const navIconClass = cn(railIconButtonBase, "rounded-md");

  const homeLogoButtonClass = cn(
    railIconButtonBase,
    "overflow-hidden rounded-full border border-zinc-800 bg-black hover:bg-zinc-950 dark:border-zinc-300/70 dark:bg-white dark:hover:bg-zinc-100",
  );

  return (
    <aside
      className={cn(
        "flex w-[52px] shrink-0 flex-col border-r border-border bg-card text-card-foreground",
      )}
      aria-label={t("workspaceRailAriaLabel")}
    >
      <div className="flex flex-col items-center gap-1.5 px-1 pt-2">
        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={homeLogoButtonClass}
              asChild
            >
              <Link href="/" aria-label={t("workspaceRailHomeAriaLabel")}>
                <Image
                  src={homeLogoSrc}
                  alt=""
                  width={32}
                  height={32}
                  unoptimized
                  className="size-5 shrink-0 object-contain"
                  aria-hidden
                />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {t("workspaceRailHomeTooltip")}
          </TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                navIconClass,
                projectsActive && "bg-muted text-foreground",
              )}
              asChild
            >
              <Link
                href="/projects"
                aria-label={t("workspaceRailProjectsAriaLabel")}
                aria-current={projectsActive ? "page" : undefined}
              >
                <LayoutGrid className="size-4 shrink-0" aria-hidden />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{t("projects")}</TooltipContent>
        </Tooltip>

        {editorHref ? (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  navIconClass,
                  editorActive && "bg-muted text-foreground",
                )}
                asChild
              >
                <Link
                  href={editorHref}
                  aria-label={t("workspaceRailEditorAriaLabel")}
                  aria-current={editorActive ? "page" : undefined}
                >
                  <PencilLine className="size-4 shrink-0" aria-hidden />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("editor")}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(navIconClass, "pointer-events-none opacity-40")}
                  disabled
                  aria-label={t("workspaceRailEditorDisabledAriaLabel")}
                >
                  <PencilLine className="size-4 shrink-0" aria-hidden />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent side="right">
              {t("workspaceRailEditorDisabledTooltip")}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="min-h-0 flex-1" />

      <div className="flex flex-col items-center gap-2 px-1 py-2">
        {session?.user ? (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8 shrink-0 p-0"
                onClick={() => setGalleryOpen(true)}
                aria-label={t("workspaceRailGalleryAriaLabel")}
              >
                <Images className="size-3.5 shrink-0" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {t("workspaceRailGalleryTooltip")}
            </TooltipContent>
          </Tooltip>
        ) : null}

        <UserImageGalleryDialog
          open={Boolean(session?.user) && galleryOpen}
          onOpenChange={setGalleryOpen}
        />

        <LocaleSwitcher
          currentLocale={locale}
          onLocaleChange={setLocale}
          triggerAriaLabel={t("localeSwitcherAriaLabel")}
          menuSide="right"
          menuAlign="start"
        />

        <ThemeToggle
          switchToLightThemeLabel={t("switchToLightTheme")}
          switchToDarkThemeLabel={t("switchToDarkTheme")}
        />

        {authLoading ? (
          <div className="size-9 shrink-0 rounded-full border border-border bg-muted/40" />
        ) : session?.user ? (
          <UserAccountMenu
            user={session.user}
            onLogout={logout}
            menuSide="right"
            menuAlign="start"
          />
        ) : (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="size-9 shrink-0 rounded-full border border-border"
                asChild
              >
                <Link href="/auth" aria-label={t("auth")}>
                  <LogIn className="size-4 shrink-0" aria-hidden />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("authHint")}</TooltipContent>
          </Tooltip>
        )}
      </div>
    </aside>
  );
}
