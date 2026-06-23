"use client";

import { Images, LayoutGrid, LogIn, PencilLine } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/entities/user";
import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { useLocale } from "@/shared/lib/i18n";
import { readLastEditorProjectId } from "@/shared/lib/last-editor-project-id";
import { clearProjectsBackToEditorProjectId, markProjectsBackToEditor } from "@/shared/lib/projects-back-to-editor";
import { useSyncProjectsBackToEditorNavigation } from "@/shared/lib/projects-back-to-editor.hooks";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button, LocaleSwitcher, ThemeToggle, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";
import { useAuthModal } from "@/widgets/auth-modal";
import { HeaderAccountMenu } from "@/widgets/header/HeaderAccountMenu";

import { WorkspaceRailLogo } from "./WorkspaceRailLogo";

const RAIL_TOOLTIP_DELAY_MS = 1000;

export const AppSideRail = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout, isLoading: authLoading } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { t, locale, setLocale } = useLocale();

  useSyncProjectsBackToEditorNavigation();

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
      setLastEditorProjectIdFromStorage(readLastEditorProjectId());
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

  const handleHomeNavClick = useCallback(() => {
    clearProjectsBackToEditorProjectId();
  }, []);

  const handleProjectsNavClick = useCallback(() => {
    if (editorProjectIdFromPath) {
      markProjectsBackToEditor(editorProjectIdFromPath);
      router.push("/projects");

      return;
    }

    if (projectsActive) {
      clearProjectsBackToEditorProjectId();

      return;
    }

    clearProjectsBackToEditorProjectId();
    router.push("/projects");
  }, [editorProjectIdFromPath, projectsActive, router]);

  const railIconGlyphClass = "size-5 shrink-0";
  const railIconButtonBase = "size-8 shrink-0 p-0 text-muted-foreground hover:text-foreground";
  const navIconClass = cn(railIconButtonBase, "rounded-md");
  const railFooterIconClass = cn(railIconButtonBase, "rounded-md");
  const homeLogoButtonClass = cn(railIconButtonBase, "rounded-full p-0 hover:opacity-90");

  return (
    <aside
      aria-label={t("workspaceRailAriaLabel")}
      className={cn("flex w-[52px] shrink-0 flex-col bg-card text-card-foreground")}
    >
      <div className="flex flex-col items-center gap-1.5 px-1 pt-2">
        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button asChild className={homeLogoButtonClass} size="icon" type="button" variant="ghost">
              <Link
                aria-label={t("workspaceRailHomeAriaLabel")}
                data-umami-event="nav_home"
                href="/"
                onClick={handleHomeNavClick}
              >
                <WorkspaceRailLogo />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{t("workspaceRailHomeTooltip")}</TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button
              aria-current={projectsActive ? "page" : undefined}
              aria-label={t("workspaceRailProjectsAriaLabel")}
              className={cn(navIconClass, projectsActive && "bg-muted text-foreground")}
              data-umami-event="nav_projects"
              onClick={handleProjectsNavClick}
              size="icon"
              type="button"
              variant="ghost"
            >
              <LayoutGrid aria-hidden className={railIconGlyphClass} />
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
                  <PencilLine aria-hidden className={railIconGlyphClass} />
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
                  <PencilLine aria-hidden className={railIconGlyphClass} />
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
                className={railFooterIconClass}
                onClick={handleOpenGallery}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Images aria-hidden className={railIconGlyphClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("workspaceRailGalleryTooltip")}</TooltipContent>
          </Tooltip>
        ) : null}

        <UserImageGalleryDialog onOpenChange={setGalleryOpen} open={Boolean(session?.user) && galleryOpen} />

        <LocaleSwitcher
          currentLocale={locale}
          iconClassName={railIconGlyphClass}
          menuAlign="start"
          menuSide="right"
          onLocaleChange={setLocale}
          triggerAriaLabel={t("localeSwitcherAriaLabel")}
        />

        <ThemeToggle
          className={railFooterIconClass}
          iconClassName={railIconGlyphClass}
          switchToDarkThemeLabel={t("switchToDarkTheme")}
          switchToLightThemeLabel={t("switchToLightTheme")}
          variant="ghost"
        />

        {authLoading ? (
          <div className="size-9 shrink-0 rounded-full bg-muted/40" />
        ) : session?.user ? (
          <HeaderAccountMenu onLogout={logout} placement="workspace-rail" user={session.user} />
        ) : (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                aria-label={t("auth")}
                className={cn(railFooterIconClass, "size-9 rounded-full")}
                data-umami-event="auth_cta_click"
                data-umami-event-placement="workspace"
                onClick={handleOpenAuth}
                size="icon"
                type="button"
                variant="ghost"
              >
                <LogIn aria-hidden className={railIconGlyphClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{t("authHint")}</TooltipContent>
          </Tooltip>
        )}
      </div>
    </aside>
  );
};
