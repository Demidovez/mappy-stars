"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/ui/button";
import { Input } from "@/shared/ui/shadcn/ui/input";

import {
  createProject,
  deleteProject,
  listProjects,
} from "@/shared/api";
import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { ProjectSummary } from "@/entities/project";
import { LocaleSwitcher, ThemeToggle } from "@/shared/ui";

export default function ProjectsPage() {
  const router = useRouter();
  const { session, isAuthenticated, isLoading, redeemPromoCode, logout, refreshProfile } =
    useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [promoCode, setPromoCode] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!session) {
        return;
      }

      try {
        setProjects(await listProjects(session.accessToken));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load projects");
      }
    };

    void load();
  }, [session]);

  const handleCreateProject = async () => {
    if (!session) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      const project = await createProject(session.accessToken, {
        name: "My poster",
      });
      router.push(`/projects/${project.id}`);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to create project");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!session) {
      return;
    }

    setIsBusy(true);

    try {
      await deleteProject(session.accessToken, projectId);
      setProjects((currentProjects) =>
        currentProjects.filter((project) => project.id !== projectId),
      );
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete project");
    } finally {
      setIsBusy(false);
    }
  };

  const handleActivatePromo = async () => {
    if (!promoCode.trim()) return;
    
    setError(null);
    setStatus(null);
    setIsBusy(true);

    try {
      await redeemPromoCode(promoCode.trim());
      await refreshProfile();
      setStatus("VIP1 activated");
      setPromoCode("");
    } catch (promoError) {
      setError(promoError instanceof Error ? promoError.message : "Promo activation failed");
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg font-medium animate-pulse">{t("loading")}</p>
      </div>
    );
  }

  if (!isAuthenticated || !session) {
    return (
      <div className={cn(
        "min-h-screen transition-colors duration-200",
        isDark ? "bg-slate-950 text-slate-50" : "bg-slate-50 text-slate-950"
      )}>
        <div className="max-w-xl mx-auto px-4 py-10">
          <div className="flex flex-col gap-6">
            <h1 className="text-3xl font-bold tracking-tight">{t("projects")}</h1>
            <p className="text-slate-500 dark:text-slate-400">{t("authHint")}</p>
            <div className="flex items-center gap-2">
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-200",
      isDark ? "bg-slate-950 text-slate-50" : "bg-slate-50 text-slate-950"
    )}>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col gap-6">
          <header className="flex justify-between items-center flex-wrap gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-3xl font-bold tracking-tight">{t("projects")}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t("currentPlan")}: {session.user.subscriptionTier}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Input
                  placeholder={t("promoCode")}
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="max-w-[150px] h-9"
                />
                <Button variant={"outline"} size={"sm"} onClick={handleActivatePromo} disabled={isBusy}>
                  {isBusy ? "..." : t("activatePromo")}
                </Button>
              </div>
              <Button onClick={handleCreateProject} disabled={isBusy}>
                {isBusy ? "..." : t("createProject")}
              </Button>
              <LocaleSwitcher />
              <ThemeToggle />
              <Button variant={"ghost"} onClick={logout}>
                {t("signOut")}
              </Button>
            </div>
          </header>

          {status && <p className="text-sm text-green-600 dark:text-green-400 font-medium">{status}</p>}
          {error && <p className="text-sm text-red-600 dark:text-red-400 font-medium">{error}</p>}

          {projects.length === 0 ? (
            <div className={cn(
              "border rounded-2xl p-8 transition-colors",
              isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm"
            )}>
              <div className="flex flex-col gap-4">
                <p className="text-slate-500 dark:text-slate-400">{t("emptyProjects")}</p>
                <Button className="w-fit" onClick={handleCreateProject}>
                  {t("createFirstProject")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={cn(
                    "border rounded-2xl p-5 transition-colors",
                    isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm"
                  )}
                >
                  <div className="flex justify-between items-start flex-wrap gap-4">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-bold tracking-tight">{project.name}</h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {project.description ?? `${project.posterWidth}x${project.posterHeight}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button onClick={() => router.push(`/projects/${project.id}`)}>
                        {t("editor")}
                      </Button>
                      <Button
                        variant={"ghost"}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                        onClick={() => handleDeleteProject(project.id)}
                      >
                        {t("deleteProject")}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
