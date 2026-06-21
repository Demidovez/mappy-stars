import { afterEach, describe, expect, it } from "vitest";

import { getEditorAutosavePersistDelayMs } from "@/shared/lib/editor-autosave";

describe("getEditorAutosavePersistDelayMs", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns default 2000ms when env var is not set", () => {
    delete process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS;
    expect(getEditorAutosavePersistDelayMs()).toBe(2000);
  });

  it("returns parsed value from env var", () => {
    process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS = "5";
    expect(getEditorAutosavePersistDelayMs()).toBe(5000);
  });

  it("returns default for invalid values", () => {
    process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS = "invalid";
    expect(getEditorAutosavePersistDelayMs()).toBe(2000);
  });

  it("returns default for negative values", () => {
    process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS = "-1";
    expect(getEditorAutosavePersistDelayMs()).toBe(2000);
  });
});
