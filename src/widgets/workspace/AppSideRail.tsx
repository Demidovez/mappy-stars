"use client";

import { Images, LayoutGrid, LogIn } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ComponentProps, type MouseEvent, type ReactNode, useCallback, useMemo, useRef, useState } from "react";

import { useAuth } from "@/entities/user";
import { UserImageGalleryDialog } from "@/features/user-image-gallery";
import { saveEditorBeforeNavigation } from "@/shared/lib/editor-navigation-save";
import { clearProjectsBackToEditorProjectId, markProjectsBackToEditor } from "@/shared/lib/projects-back-to-editor";
import { useSyncProjectsBackToEditorNavigation } from "@/shared/lib/projects-back-to-editor.hooks";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button, Skeleton, ThemeToggle, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";
import { ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { useAuthModal } from "@/widgets/auth-modal";
import { useEditorLayoutMode } from "@/widgets/editor/hooks/useEditorLayoutMode";
import { HeaderAccountMenu } from "@/widgets/header/HeaderAccountMenu";

import { WorkspaceRailLogo } from "./WorkspaceRailLogo";

const RAIL_TOOLTIP_DELAY_MS = 1000;

type RailNavButtonProps = {
  ariaLabel: string;
  children: ReactNode;
  showIconOnly: boolean;
  tooltip: string;
} & Omit<ComponentProps<typeof Button>, "aria-label" | "children">;

const RailNavButton = ({ ariaLabel, children, showIconOnly, tooltip, ...buttonProps }: RailNavButtonProps) => {
  const button = (
    <Button aria-label={ariaLabel} type="button" variant="ghost" {...buttonProps}>
      {children}
    </Button>
  );

  if (!showIconOnly) {
    return button;
  }

  return (
    <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">{tooltip}</TooltipContent>
    </Tooltip>
  );
};

export const AppSideRail = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout, isLoading: authLoading, authHint, isAuthHintReady } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { isMobile } = useEditorLayoutMode();

  useSyncProjectsBackToEditorNavigation();

  const editorProjectIdFromPath = useMemo(() => {
    if (!pathname.startsWith("/projects/")) {
      return null;
    }

    const rest = pathname.slice("/projects/".length);
    const segment = rest.split("/")[0] ?? "";

    return segment.length > 0 && segment !== "projects" ? segment : null;
  }, [pathname]);

  const projectsActive = pathname === "/projects";
  const [galleryOpen, setGalleryOpen] = useState(false);
  const expectsAuthenticatedUser = authHint === "authenticated";
  const galleryDisabled = authLoading || !session?.user;
  const showAccountSkeleton = !isAuthHintReady || (authLoading && expectsAuthenticatedUser);
  const navigationPendingRef = useRef(false);

  const handleOpenGallery = useCallback(() => {
    trackUmamiEvent("gallery_open", { source: "side_rail" });
    setGalleryOpen(true);
  }, []);

  const handleOpenAuth = useCallback(() => {
    openAuthModal();
  }, [openAuthModal]);

  const handleHomeNavClick = useCallback(
    async (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }

      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) {
        return;
      }

      if (navigationPendingRef.current) {
        return;
      }

      event.preventDefault();
      navigationPendingRef.current = true;

      try {
        await saveEditorBeforeNavigation();
        clearProjectsBackToEditorProjectId();
        router.push("/");
      } catch {
        // The editor save surfaces its own retry toast; keep the current page open.
      } finally {
        navigationPendingRef.current = false;
      }
    },
    [router],
  );

  const handleProjectsNavClick = useCallback(async () => {
    if (navigationPendingRef.current) {
      return;
    }

    if (projectsActive) {
      return;
    }

    navigationPendingRef.current = true;

    try {
      await saveEditorBeforeNavigation();

      if (editorProjectIdFromPath) {
        markProjectsBackToEditor(editorProjectIdFromPath);
      } else {
        clearProjectsBackToEditorProjectId();
      }

      router.push("/projects");
    } catch {
      // The editor save surfaces its own retry toast; keep the current page open.
    } finally {
      navigationPendingRef.current = false;
    }
  }, [editorProjectIdFromPath, projectsActive, router]);

  const railIconGlyphClass = "size-5 shrink-0";
  const railIconButtonBase = "size-8 shrink-0 p-0 text-muted-foreground hover:text-foreground";
  const railFooterIconClass = cn(railIconButtonBase, "rounded-md", ICON_BUTTON_HOVER_CLASS);
  const homeLogoButtonClass = cn(railIconButtonBase, "rounded-full p-0 hover:opacity-90");
  const isMobileEditorRoute = isMobile && /^\/projects\/[^/]+$/.test(pathname);

  if (isMobileEditorRoute) {
    return null;
  }

  const railNavItemClass = cn(
    "h-auto min-h-0 w-full flex-col gap-0.5 rounded-md border-transparent bg-transparent py-1 px-0 text-muted-foreground shadow-none hover:text-foreground active:translate-y-0",
    ICON_BUTTON_HOVER_CLASS,
  );

  const railNavLabelClass = "text-[9px] font-medium leading-none";

  return (
    <aside
      aria-label="Workspace navigation"
      className={cn("flex w-[55px] shrink-0 flex-col bg-card text-card-foreground")}
    >
      <div className="flex flex-col items-center gap-2.5 px-1 pt-2">
        <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
          <TooltipTrigger asChild>
            <Button asChild className={homeLogoButtonClass} size="icon" type="button" variant="ghost">
              <Link
                aria-label="Home and marketing site"
                data-umami-event="nav_home"
                href="/"
                onClick={handleHomeNavClick}
              >
                <WorkspaceRailLogo />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Home</TooltipContent>
        </Tooltip>

        <RailNavButton
          aria-current={projectsActive ? "page" : undefined}
          ariaLabel="Projects list"
          className={cn(railNavItemClass, projectsActive && "bg-muted text-foreground")}
          data-umami-event="nav_projects"
          onClick={handleProjectsNavClick}
          showIconOnly={false}
          tooltip="Projects"
        >
          <LayoutGrid aria-hidden className={railIconGlyphClass} />
          <span className={railNavLabelClass}>Projects</span>
        </RailNavButton>

        <RailNavButton
          ariaLabel="Image gallery"
          className={railNavItemClass}
          disabled={galleryDisabled}
          onClick={handleOpenGallery}
          showIconOnly={false}
          tooltip="My images"
        >
          <Images aria-hidden className={railIconGlyphClass} />
          <span className={railNavLabelClass}>Images</span>
        </RailNavButton>

        <UserImageGalleryDialog onOpenChange={setGalleryOpen} open={Boolean(session?.user) && galleryOpen} />
      </div>

      <div className="min-h-0 flex-1" />

      <div className="flex flex-col items-center gap-2 px-1 py-2">
        <ThemeToggle
          className={railFooterIconClass}
          iconClassName={railIconGlyphClass}
          switchToDarkThemeLabel="Dark"
          switchToLightThemeLabel="Light"
          variant="ghost"
        />

        {showAccountSkeleton ? (
          <Skeleton aria-hidden className="size-9 shrink-0 rounded-full" />
        ) : session?.user ? (
          <HeaderAccountMenu onLogout={logout} placement="workspace-rail" user={session.user} />
        ) : (
          <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
            <TooltipTrigger asChild>
              <Button
                aria-label="Sign in"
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
            <TooltipContent side="right">Sign in to access your projects</TooltipContent>
          </Tooltip>
        )}
      </div>
    </aside>
  );
};
