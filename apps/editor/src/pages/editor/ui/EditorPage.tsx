import { EditorProject } from "@/entities/project";
import { EditorShell } from "@/widgets/editor";

interface EditorPageProps {
  initialProject: EditorProject;
}

export function EditorPage({ initialProject }: EditorPageProps) {
  return <EditorShell initialProject={initialProject} />;
}
