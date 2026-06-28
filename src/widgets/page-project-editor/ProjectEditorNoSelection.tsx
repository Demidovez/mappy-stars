import { useLocale } from "@/shared/lib/i18n";
import { DocumentTitle } from "@/shared/ui/DocumentTitle";

export const ProjectEditorNoSelection = () => {
  const { t } = useLocale();

  return (
    <>
      <DocumentTitle title={t("noSelection")} />
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("noSelection")}</p>
      </div>
    </>
  );
};
