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

  it("prevents dismiss when a modal overlay intercepts a click inside the dialog bounds", () => {
    const dialog = createDialogPortal();
    const interceptedLayer = document.createElement("div");

    document.body.append(interceptedLayer);

    dialog.content.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    const originalEvent = new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: 250,
      clientY: 250,
    });

    Object.defineProperty(originalEvent, "target", { value: interceptedLayer });

    const event = new CustomEvent("dismissableLayer.pointerDownOutside", {
      cancelable: true,
      detail: { originalEvent },
    });

    Object.defineProperty(event, "target", { value: interceptedLayer });

    expect(shouldPreventDialogOutsideDismiss(event, dialog.content)).toBe(true);
  });

  it("allows dismiss when pointer coordinates are on the exclusive right or bottom edge", () => {
    const dialog = createDialogPortal();
    const interceptedLayer = document.createElement("div");

    document.body.append(interceptedLayer);

    dialog.content.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    const onRightEdge = new CustomEvent("dismissableLayer.pointerDownOutside", {
      cancelable: true,
      detail: {
        originalEvent: new PointerEvent("pointerdown", {
          bubbles: true,
          clientX: 500,
          clientY: 250,
        }),
      },
    });

    Object.defineProperty(onRightEdge, "target", { value: interceptedLayer });

    const onBottomEdge = new CustomEvent("dismissableLayer.pointerDownOutside", {
      cancelable: true,
      detail: {
        originalEvent: new PointerEvent("pointerdown", {
          bubbles: true,
          clientX: 250,
          clientY: 500,
        }),
      },
    });

    Object.defineProperty(onBottomEdge, "target", { value: interceptedLayer });

    expect(shouldPreventDialogOutsideDismiss(onRightEdge, dialog.content)).toBe(false);
    expect(shouldPreventDialogOutsideDismiss(onBottomEdge, dialog.content)).toBe(false);
  });

  it("allows dismiss when a click lands on the overlay outside the dialog bounds", () => {
    const dialog = createDialogPortal();

    dialog.content.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    const event = new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: 50,
      clientY: 50,
    });

    Object.defineProperty(event, "target", { value: dialog.overlay });
    Object.defineProperty(event, "currentTarget", { value: dialog.content });

    expect(shouldPreventDialogOutsideDismiss(event, dialog.content)).toBe(false);
  });

  it("prevents dismiss when an open radix menu content is still mounted", () => {
    const dialog = createDialogPortal();
    const menu = document.createElement("div");

    menu.setAttribute("data-radix-menu-content", "");
    menu.setAttribute("data-state", "open");
    document.body.append(menu);

    const event = new PointerEvent("pointerdown", { bubbles: true });

    Object.defineProperty(event, "target", { value: dialog.overlay });

    expect(shouldPreventDialogOutsideDismiss(event, dialog.content)).toBe(true);
  });
});
