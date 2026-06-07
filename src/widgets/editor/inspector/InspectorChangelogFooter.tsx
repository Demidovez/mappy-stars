"use client";

import { Loader2Icon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { type ApiUser, type ChangelogResponse, getChangelog } from "@/shared/api";
import { localizedChangelogLines } from "@/shared/lib/changelog-localized";
import { useLocale } from "@/shared/lib/i18n";
import { readLastSeenAppVersion, writeLastSeenAppVersion } from "@/shared/lib/last-seen-app-version";
import { cn } from "@/shared/lib/utils";
import { Badge, Button, Dialog, DialogContent, DialogHeader, DialogTitle, ScrollArea } from "@/shared/ui";

import { pickLatestVersion, releaseAt } from "./utils/changelog";

type InspectorChangelogFooterProps = {
  saveFooterPending: boolean;
  user: ApiUser | null;
};

/** On first load, surfaces the changelog dialog when the latest version differs from the last seen one. */
function applyLoadedFooterChangelog(data: ChangelogResponse, openDialog: () => void): void {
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
    openDialog();
  }
}

const ChangelogSection = ({
  emptyLabel,
  keyPrefix,
  lines,
  title,
}: {
  emptyLabel: string;
  keyPrefix: string;
  lines: string[];
  title: string;
}) => (
  <section className="space-y-2">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
    {lines.length ? (
      <ul className="list-inside list-disc space-y-1.5 text-sm text-foreground">
        {lines.map((line) => (
          <li key={`${keyPrefix}-${line}`}>{line}</li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">{emptyLabel}</p>
    )}
  </section>
);

const ChangelogDialogScrollBody = ({
  dialogError,
  dialogLoading,
  fixesLines,
  hasRelease,
  improvementsLines,
  t,
}: {
  dialogError: null | string;
  dialogLoading: boolean;
  fixesLines: string[];
  hasRelease: boolean;
  improvementsLines: string[];
  t: (key: string) => string;
}) => {
  if (dialogLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-muted-foreground">
        <Loader2Icon aria-hidden className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
        <span>{t("changelogLoading")}</span>
      </div>
    );
  }

  if (dialogError) {
    return <p className="text-sm text-destructive">{dialogError}</p>;
  }

  if (!hasRelease) {
    return <p className="text-sm text-muted-foreground">{t("changelogEmptySection")}</p>;
  }

  return (
    <div className="flex flex-col gap-5 pr-3">
      <ChangelogSection
        emptyLabel={t("changelogEmptySection")}
        keyPrefix="f"
        lines={fixesLines}
        title={t("changelogSectionFixes")}
      />
      <ChangelogSection
        emptyLabel={t("changelogEmptySection")}
        keyPrefix="i"
        lines={improvementsLines}
        title={t("changelogSectionImprovements")}
      />
    </div>
  );
};

export const InspectorChangelogFooter = ({ saveFooterPending, user }: InspectorChangelogFooterProps) => {
  const { t, locale } = useLocale();
  const [footerChangelog, setFooterChangelog] = useState<ChangelogResponse | null | undefined>(undefined);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState<null | string>(null);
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
        applyLoadedFooterChangelog(data, () => {
          setDialogOpen(true);
          void loadDialogChangelog();
        });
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
      pickLatestVersion(dialogData) ?? pickLatestVersion(footerChangelog === undefined ? null : footerChangelog);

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

  const footerLatest = pickLatestVersion(footerChangelog === undefined ? null : footerChangelog);

  const openChangelogFromClick = useCallback(() => {
    setDialogOpen(true);
    void loadDialogChangelog();
  }, [loadDialogChangelog]);

  const handleNavigateNewer = useCallback(() => {
    setDialogReleaseIndex((i) => Math.max(0, i - 1));
  }, []);

  const handleNavigateOlder = useCallback(() => {
    setDialogReleaseIndex((i) => i + 1);
  }, []);

  const currentRelease = releaseAt(dialogData, dialogReleaseIndex);
  const releasesLength = dialogData?.releases.length ?? 0;
  const hasOlderRelease = releasesLength > 0 && dialogReleaseIndex < releasesLength - 1;
  const hasNewerRelease = dialogReleaseIndex > 0;
  const fixesLines = localizedChangelogLines(currentRelease?.fixes, locale);
  const improvementsLines = localizedChangelogLines(currentRelease?.improvements, locale);

  return (
    <>
      <footer className={cn("shrink-0 border-t border-border px-4 pt-2.5 pb-2 text-xs text-muted-foreground")}>
        <div className="relative h-6 w-full">
          <span
            className={cn(
              "absolute inset-0 flex items-center gap-2 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <span className="min-w-0 truncate">{t("statusSaving")}</span>
            <Loader2Icon
              aria-hidden
              className="size-3.5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
            />
          </span>
          <span
            className={cn(
              "absolute inset-0 flex items-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none",
              saveFooterPending ? "pointer-events-none opacity-0" : "opacity-100",
            )}
          >
            <span className="flex min-w-0 max-w-full items-center gap-1.5">
              {footerChangelog === undefined ? (
                <span aria-hidden className="truncate text-muted-foreground">
                  …
                </span>
              ) : (
                <>
                  {footerLatest ? (
                    <button
                      aria-label={t("changelogOpenAria")}
                      className={cn(
                        "min-w-0 truncate rounded-sm text-left text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      )}
                      onClick={openChangelogFromClick}
                      type="button"
                    >
                      {t("appVersionPrefix")} {footerLatest}
                    </button>
                  ) : null}
                  {user ? (
                    <Badge
                      className="h-auto max-w-full truncate border-border/60 bg-transparent px-1.5 py-1 text-[10px] font-normal leading-none text-muted-foreground"
                      variant="outline"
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

      <Dialog onOpenChange={handleDialogOpenChange} open={dialogOpen}>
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
              <ChangelogDialogScrollBody
                dialogError={dialogError}
                dialogLoading={dialogLoading}
                fixesLines={fixesLines}
                hasRelease={Boolean(currentRelease)}
                improvementsLines={improvementsLines}
                t={t}
              />
            </ScrollArea>

            <div
              className={cn(
                "flex shrink-0 flex-row flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4",
              )}
            >
              <Button
                disabled={!hasNewerRelease || dialogLoading}
                onClick={handleNavigateNewer}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("changelogLoadNewer")}
              </Button>
              <Button
                disabled={!hasOlderRelease || dialogLoading}
                onClick={handleNavigateOlder}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("changelogLoadPrevious")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
