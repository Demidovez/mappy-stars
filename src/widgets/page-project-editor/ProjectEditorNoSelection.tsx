import { DocumentTitle } from "@/shared/ui/DocumentTitle";

export const ProjectEditorNoSelection = () => {
  return (
    <>
      <DocumentTitle title="Nothing is selected" />
      <div className="flex h-full min-h-0 flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">Nothing is selected</p>
      </div>
    </>
  );
};
