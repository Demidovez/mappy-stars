"use client";

import { Loader2Icon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import {
  getChangelog,
  type ApiUser,
  type ChangelogRelease,
  type ChangelogResponse,
} from "@/shared/api";
import { localizedChangelogLines } from "@/shared/lib/changelog-localized";
import { useLocale } from "@/shared/lib/i18n";
import {
  readLastSeenAppVersion,
  writeLastSeenAppVersion,
} from "@/shared/lib/last-seen-app-version";
import { cn } from "@/shared/lib/utils";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  ScrollArea,
} from "@/shared/ui";

function pickLatestVersion(data: ChangelogResponse | null): string | null {
  const v = data?.releases[0]?.version;

  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function releaseAt(
  data: ChangelogResponse | null,
  index: number,
): ChangelogRelease | null {
  const list = data?.releases;

  if (!list || index < 0 || index >= list.length) {
    return null;
  }

  return list[index] ?? null;
}

export function InspectorChangelogFooter({
  saveFooterPending,
  user,
}: {
  saveFooterPending: boolean;
  user: ApiUser | null;
}) {
  const { t, locale } = useLocale();

  const [footerChangelog, setFooterChangelog] = useState<
    ChangelogResponse | null | undefined
  >(undefined);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [dialogData, setDialogData] = useState<ChangelogResponse | null>(null);
  const [dialogReleaseIndex, setDialogReleaseIndex] = useState(0);

  const loadDialogChangelog = useCallback(async () => {
    setDialogReleaseIndex(0);
    setDialogData(null);
    setDialogLoading(true);
    setDialogError(null);

    try {
      const data = await getChangelog();

      setDialogData(data);
    } catch {
      setDialogError(t("changelogLoadError"));
    } finally {
      setDialogLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let cancelled = false;

    void getChangelog()
      .then((data) => {
        if (cancelled) {
          return;
        }

        setFooterChangelog(data);

        const latest = pickLatestVersion(data);

        if (!latest) {
          return;
        }

        const prev = readLastSeenAppVersion();

        if (prev === null) {
          writeLastSeenAppVersion(latest);

          return;
        }

        if (prev !== latest) {
          setDialogOpen(true);
          void loadDialogChangelog();
        }
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setFooterChangelog(null);
      });

    return () => {
      cancelled = true;
    };
  }, [loadDialogChangelog]);

  const closeChangelogDialog = useCallback(() => {
    const latest =
      pickLatestVersion(dialogData) ??
      pickLatestVersion(footerChangelog === undefined ? null : footerChangelog);

    if (latest) {
      writeLastSeenAppVersion(latest);
    }

    setDialogOpen(false);
  }, [dialogData, footerChangelog]);

  const handleDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeChangelogDialog();
      }
    },
    [closeChangelogDialog],
  );

  const footerLatest = pickLatestVersion(
    footerChangelog === undefined ? null : footerChangelog,
  );

  const openChangelogFromClick = useCallback(() => {
    setDialogOpen(true);
    void loadDialogChangelog();
  }, [loadDialogChangelog]);

  const currentRelease = releaseAt(dialogData, dialogReleaseIndex);
  const releasesLength = dialogData?.releases?.length ?? 0;

  const hasOlderRelease =
    releasesLength > 0 && dialogReleaseIndex < releasesLength - 1;

  const hasNewerRelease = dialogReleaseIndex > 0;
  const fixesLines = localizedChangelogLines(currentRelease?.fixes, locale);

  const improvementsLines = localizedChangelogLines(
    currentRelease?.improvements,
    locale,
  );

  return (
    <>
      <footer
        className={cn(
          "shrink-0 border-t border-border px-4 pt-2.5 pb-2 text-xs text-muted-foreground",
        )}
      >
        <div className="relative h-6 w-full">
          <span
            className={cn(
              "absolute inset-0 flex items-center gap-2 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending
                ? "opacity-100"
                : "pointer-events-none opacity-0",
            )}
          >
            <span className="min-w-0 truncate">{t("statusSaving")}</span>
            <Loader2Icon
              className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden
            />
          </span>
          <span
            className={cn(
              "absolute inset-0 flex items-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending
                ? "pointer-events-none opacity-0"
                : "opacity-100",
            )}
          >
            <span className="flex min-w-0 max-w-full items-center gap-1.5">
              {footerChangelog === undefined ? (
                <span className="truncate text-muted-foreground" aria-hidden>
                  …
                </span>
              ) : (
                <>
                  {footerLatest ? (
                    <button
                      type="button"
                      onClick={openChangelogFromClick}
                      className={cn(
                        "min-w-0 truncate rounded-sm text-left text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      )}
                      aria-label={t("changelogOpenAria")}
                    >
                      {t("appVersionPrefix")} {footerLatest}
                    </button>
                  ) : null}
                  {user ? (
                    <Badge
                      variant="outline"
                      className="h-auto max-w-full truncate border-border/60 bg-transparent px-1.5 py-1 text-[10px] font-normal leading-none text-muted-foreground"
                    >
                      {t("plan")}: {user.subscriptionTier}
                    </Badge>
                  ) : null}
                </>
              )}
            </span>
          </span>
        </div>
      </footer>

      <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="gap-0 p-0 sm:max-w-lg">
          <div className="flex max-h-[min(92dvh,36rem)] flex-col gap-0">
            <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
              <DialogTitle>{t("changelogDialogTitle")}</DialogTitle>
              {currentRelease?.version ? (
                <p className="text-sm font-medium text-foreground">
                  {t("appVersionPrefix")} {currentRelease.version}
                </p>
              ) : null}
            </DialogHeader>

            <ScrollArea className="h-[min(50dvh,20rem)] px-6 py-4">
              {dialogLoading ? (
                <div className="flex items-center gap-2 py-6 text-muted-foreground">
                  <Loader2Icon
                    className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                  <span>{t("changelogLoading")}</span>
                </div>
              ) : dialogError ? (
                <p className="text-sm text-destructive">{dialogError}</p>
              ) : currentRelease ? (
                <div className="flex flex-col gap-5 pr-3">
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("changelogSectionFixes")}
                    </h3>
                    {fixesLines.length ? (
                      <ul className="list-inside list-disc space-y-1.5 text-sm text-foreground">
                        {fixesLines.map((line, i) => (
                          <li key={`f-${i}`}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t("changelogEmptySection")}
                      </p>
                    )}
                  </section>
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("changelogSectionImprovements")}
                    </h3>
                    {improvementsLines.length ? (
                      <ul className="list-inside list-disc space-y-1.5 text-sm text-foreground">
                        {improvementsLines.map((line, i) => (
                          <li key={`i-${i}`}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t("changelogEmptySection")}
                      </p>
                    )}
                  </section>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("changelogEmptySection")}
                </p>
              )}
            </ScrollArea>

            <div
              className={cn(
                "flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4",
              )}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasNewerRelease || dialogLoading}
                onClick={() => setDialogReleaseIndex((i) => Math.max(0, i - 1))}
              >
                {t("changelogLoadNewer")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasOlderRelease || dialogLoading}
                onClick={() => setDialogReleaseIndex((i) => i + 1)}
              >
                {t("changelogLoadPrevious")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
