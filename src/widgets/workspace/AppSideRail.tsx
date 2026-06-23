"use client";

import { Images, LayoutGrid, LogIn, PencilLine } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/entities/user";
import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { LAST_EDITOR_PROJECT_ID_KEY } from "@/shared/lib/last-editor-project-id";
import { trackUmamiEvent } from "@/shared/lib/umami";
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
import { useAuthModal } from "@/widgets/auth-modal";

const RAIL_TOOLTIP_DELAY_MS = 1000;

function readStoredLastProjectId(): null | string {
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

export const AppSideRail = () => {
  const pathname = usePathname();
  const { session, logout, isLoading: authLoading } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { t, locale, setLocale } = useLocale();

  const editorProjectIdFromPath = useMemo(() => {
    if (!pathname.startsWith("/projects/")) {
      return null;
    }

    const rest = pathname.slice("/projects/".length);
    const segment = rest.split("/")[0] ?? "";

    return segment.length > 0 && segment !== "projects" ? segment : null;
  }, [pathname]);

  /** Session storage is unavailable on the server; reading it on first paint causes SSR/client markup mismatch. */
  const [lastEditorProjectIdFromStorage, setLastEditorProjectIdFromStorage] = useState<null | string>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setLastEditorProjectIdFromStorage(readStoredLastProjectId());
    });
  }, []);

  const editorHref = useMemo(() => {
    if (editorProjectIdFromPath) {
      return `/projects/${editorProjectIdFromPath}`;
    }

    return lastEditorProjectIdFromStorage ? `/projects/${lastEditorProjectIdFromStorage}` : null;
  }, [editorProjectIdFromPath, lastEditorProjectIdFromStorage]);

  const projectsActive = pathname === "/projects";
  const editorActive = Boolean(editorProjectIdFromPath);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const handleOpenGallery = useCallback(() => {
    trackUmamiEvent("gallery_open", { source: "side_rail" });
    setGalleryOpen(true);
  }, []);

  const handleOpenAuth = useCallback(() => {
    openAuthModal();
  }, [openAuthModal]);

  const railIconButtonBase = "size-8 shrink-0 p-0 text-muted-foreground hover:text-foreground";
  const navIconClass = cn(railIconButtonBase, "rounded-md");

  const homeLogoButtonClass = cn(
    railIconButtonBase,
    "overflow-hidden rounded-full border border-zinc-800 bg-black hover:bg-zinc-950 dark:border-zinc-300/70 dark:bg-white dark:hover:bg-zinc-100",
  );

  return (
    <aside
      aria-label={t("workspaceRailAriaLabel")}
      className={cn("flex w-[52px] shrink-0 flex-col border-r border-border bg-card text-card-foreground")}
    >
      <div className="flex flex-col items-center gap-1.5 px-1 pt-2">
        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button asChild className={homeLogoButtonClass} size="icon" type="button" variant="ghost">
              <Link aria-label={t("workspaceRailHomeAriaLabel")} data-umami-event="nav_home" href="/">
                <Image
                  alt=""
                  aria-hidden
                  className="size-5 shrink-0 object-contain dark:hidden"
                  height={32}
                  priority
                  src="/logo-light.svg"
                  unoptimized
                  width={32}
                />
                <Image
                  alt=""
                  aria-hidden
                  className="hidden size-5 shrink-0 object-contain dark:block"
                  height={32}
                  priority
                  src="/logo.svg"
                  unoptimized
                  width={32}
                />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{t("workspaceRailHomeTooltip")}</TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button
              asChild
              className={cn(navIconClass, projectsActive && "bg-muted text-foreground")}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Link
                aria-current={projectsActive ? "page" : undefined}
                aria-label={t("workspaceRailProjectsAriaLabel")}
                data-umami-event="nav_projects"
                href="/projects"
              >
                <LayoutGrid aria-hidden className="size-4 shrink-0" />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{t("projects")}</TooltipContent>
        </Tooltip>

        {editorHref ? (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                asChild
                className={cn(navIconClass, editorActive && "bg-muted text-foreground")}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Link
                  aria-current={editorActive ? "page" : undefined}
                  aria-label={t("workspaceRailEditorAriaLabel")}
                  data-umami-event="nav_editor"
                  href={editorHref}
                >
                  <PencilLine aria-hidden className="size-4 shrink-0" />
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
                  aria-label={t("workspaceRailEditorDisabledAriaLabel")}
                  className={cn(navIconClass, "pointer-events-none opacity-40")}
                  disabled
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <PencilLine aria-hidden className="size-4 shrink-0" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent side="right">{t("workspaceRailEditorDisabledTooltip")}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="min-h-0 flex-1" />

      <div className="flex flex-col items-center gap-2 px-1 py-2">
        {session?.user ? (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                aria-label={t("workspaceRailGalleryAriaLabel")}
                className="size-8 shrink-0 p-0"
                onClick={handleOpenGallery}
                size="icon"
                type="button"
                variant="outline"
              >
                <Images aria-hidden className="size-3.5 shrink-0" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("workspaceRailGalleryTooltip")}</TooltipContent>
          </Tooltip>
        ) : null}

        <UserImageGalleryDialog onOpenChange={setGalleryOpen} open={Boolean(session?.user) && galleryOpen} />

        <LocaleSwitcher
          currentLocale={locale}
          menuAlign="start"
          menuSide="right"
          onLocaleChange={setLocale}
          triggerAriaLabel={t("localeSwitcherAriaLabel")}
        />

        <ThemeToggle
          switchToDarkThemeLabel={t("switchToDarkTheme")}
          switchToLightThemeLabel={t("switchToLightTheme")}
        />

        {authLoading ? (
          <div className="size-9 shrink-0 rounded-full border border-border bg-muted/40" />
        ) : session?.user ? (
          <UserAccountMenu menuAlign="start" menuSide="right" onLogout={logout} user={session.user} />
        ) : (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                aria-label={t("auth")}
                className="size-9 shrink-0 rounded-full border border-border"
                data-umami-event="auth_cta_click"
                data-umami-event-placement="workspace"
                onClick={handleOpenAuth}
                size="icon"
                type="button"
                variant="secondary"
              >
                <LogIn aria-hidden className="size-4 shrink-0" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("authHint")}</TooltipContent>
          </Tooltip>
        )}
      </div>
    </aside>
  );
};
