import { afterEach, describe, expect, it } from "vitest";

import { shouldPreventDialogOutsideDismiss } from "@/shared/ui/dialog-outside-interaction";

function createDialogPortal(contentState: "closed" | "open" = "open") {
  const portal = document.createElement("div");

  portal.setAttribute("data-slot", "dialog-portal");

  const overlay = document.createElement("div");

  overlay.setAttribute("data-slot", "dialog-overlay");

  const content = document.createElement("div");

  content.setAttribute("data-slot", "dialog-content");
  content.setAttribute("data-state", contentState);

  const button = document.createElement("button");

  button.type = "button";
  button.textContent = "Cancel";

  content.append(button);
  portal.append(overlay, content);
  document.body.append(portal);

  return { portal, overlay, content, button };
}

describe("shouldPreventDialogOutsideDismiss", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("prevents dismiss when the click is inside another open dialog", () => {
    const parent = createDialogPortal();
    const child = createDialogPortal();
    const event = new PointerEvent("pointerdown", { bubbles: true });

    Object.defineProperty(event, "target", { value: child.button });

    expect(shouldPreventDialogOutsideDismiss(event, parent.content)).toBe(true);
  });

  it("prevents dismiss when Radix outside events omit currentTarget", () => {
    const parent = createDialogPortal();
    const child = createDialogPortal();

    const event = new CustomEvent("dismissableLayer.pointerDownOutside", {
      cancelable: true,
      detail: { originalEvent: new PointerEvent("pointerdown") },
    });

    Object.defineProperty(event, "target", { value: child.button });
    Object.defineProperty(event, "currentTarget", { value: child.button });

    expect(shouldPreventDialogOutsideDismiss(event, parent.content)).toBe(true);
    expect(shouldPreventDialogOutsideDismiss(event, null)).toBe(true);
  });

  it("prevents dismiss when the click is on another dialog overlay", () => {
    const parent = createDialogPortal();
    const child = createDialogPortal();
    const event = new PointerEvent("pointerdown", { bubbles: true });

    Object.defineProperty(event, "target", { value: child.overlay });
    Object.defineProperty(event, "currentTarget", { value: parent.content });

    expect(shouldPreventDialogOutsideDismiss(event, parent.content)).toBe(true);
  });

  it("allows dismiss when the click is on the current dialog overlay", () => {
    const dialog = createDialogPortal();
    const event = new PointerEvent("pointerdown", { bubbles: true });

    Object.defineProperty(event, "target", { value: dialog.overlay });
    Object.defineProperty(event, "currentTarget", { value: dialog.content });

    expect(shouldPreventDialogOutsideDismiss(event, dialog.content)).toBe(false);
  });

  it("prevents escape on a parent dialog while a child dialog is open", () => {
    const parent = createDialogPortal();

    createDialogPortal();

    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });

    Object.defineProperty(event, "currentTarget", { value: parent.content });

    expect(shouldPreventDialogOutsideDismiss(event, parent.content)).toBe(true);
  });

  it("allows escape on the topmost dialog", () => {
    createDialogPortal();

    const child = createDialogPortal();
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });

    Object.defineProperty(event, "currentTarget", { value: child.content });

    expect(shouldPreventDialogOutsideDismiss(event, child.content)).toBe(false);
  });
});
