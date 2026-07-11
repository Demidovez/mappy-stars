import { afterEach, describe, expect, it, vi } from "vitest";

import { registerEditorNavigationSave, saveEditorBeforeNavigation } from "@/shared/lib/editor-navigation-save";

describe("editor navigation save", () => {
  afterEach(() => {
    registerEditorNavigationSave(async () => {})();
  });

  it("waits for the active editor save before navigation", async () => {
    let resolveSave: (() => void) | undefined;

    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );

    registerEditorNavigationSave(save);

    const navigationSave = saveEditorBeforeNavigation();

    expect(save).toHaveBeenCalledOnce();

    resolveSave?.();
    await expect(navigationSave).resolves.toBeUndefined();
  });

  it("does nothing after the editor unregisters", async () => {
    const save = vi.fn(async () => {});
    const unregister = registerEditorNavigationSave(save);

    unregister();
    await saveEditorBeforeNavigation();

    expect(save).not.toHaveBeenCalled();
  });
});
