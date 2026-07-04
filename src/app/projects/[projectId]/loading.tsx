import { EditorSkeleton } from "@/widgets/editor/EditorSkeleton";

/** Route-level Suspense fallback shown while the editor segment loads (M5). */
export default function ProjectEditorLoading() {
  return <EditorSkeleton />;
}
