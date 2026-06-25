const PORTALED_OVERLAY_SELECTOR = [
  "[data-slot=select-content]",
  "[data-slot=dropdown-menu-content]",
  "[data-slot=context-menu-content]",
  "[data-slot=popover-content]",
  "[data-radix-menu-content]",
].join(", ");

const OPEN_PORTALED_OVERLAY_SELECTOR = [
  '[data-slot=select-content][data-state="open"]',
  '[data-slot=dropdown-menu-content][data-state="open"]',
  '[data-slot=context-menu-content][data-state="open"]',
  '[data-slot=popover-content][data-state="open"]',
  '[data-radix-menu-content][data-state="open"]',
].join(", ");

const DIALOG_CONTENT_SELECTOR = "[data-slot=dialog-content]";
const DIALOG_OVERLAY_SELECTOR = "[data-slot=dialog-overlay]";
const DIALOG_PORTAL_SELECTOR = "[data-slot=dialog-portal]";
const OPEN_DIALOG_CONTENT_SELECTOR = `${DIALOG_CONTENT_SELECTOR}[data-state="open"]`;

export function isPortaledOverlayTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(PORTALED_OVERLAY_SELECTOR));
}

export function hasOpenPortaledOverlay(): boolean {
  return Boolean(document.querySelector(OPEN_PORTALED_OVERLAY_SELECTOR));
}

function isOtherDialogTarget(target: EventTarget | null, currentContent?: Element | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  const clickedContent = target.closest(DIALOG_CONTENT_SELECTOR);

  if (clickedContent) {
    if (!currentContent) {
      return clickedContent.getAttribute("data-state") === "open";
    }

    return clickedContent !== currentContent;
  }

  if (!currentContent) {
    return false;
  }

  const clickedOverlay = target.closest(DIALOG_OVERLAY_SELECTOR);

  if (clickedOverlay) {
    const clickedPortal = clickedOverlay.closest(DIALOG_PORTAL_SELECTOR);
    const currentPortal = currentContent.closest(DIALOG_PORTAL_SELECTOR);

    if (clickedPortal && clickedPortal !== currentPortal) {
      return true;
    }
  }

  return false;
}

function hasOpenDialogAbove(currentContent?: Element | null): boolean {
  if (!currentContent) {
    return false;
  }

  const openContents = Array.from(document.querySelectorAll(OPEN_DIALOG_CONTENT_SELECTOR));
  const currentIndex = openContents.indexOf(currentContent);

  return currentIndex !== -1 && currentIndex < openContents.length - 1;
}

function getEventTarget(event: Event): EventTarget | null {
  if (event instanceof CustomEvent && "detail" in event) {
    const originalEvent = (event.detail as { originalEvent?: Event }).originalEvent;

    if (originalEvent?.target) {
      return originalEvent.target;
    }
  }

  return event.target;
}

function getPointerLikeEvent(event: Event): MouseEvent | null | PointerEvent {
  if (event instanceof PointerEvent || event instanceof MouseEvent) {
    return event;
  }

  if (event instanceof CustomEvent && "detail" in event) {
    const originalEvent = (event.detail as { originalEvent?: Event }).originalEvent;

    if (originalEvent instanceof PointerEvent || originalEvent instanceof MouseEvent) {
      return originalEvent;
    }
  }

  return null;
}

function isPointerInsideElementBounds(pointerEvent: MouseEvent | PointerEvent, element: Element): boolean {
  const rect = element.getBoundingClientRect();
  const { clientX, clientY } = pointerEvent;

  return clientX >= rect.left && clientX < rect.right && clientY >= rect.top && clientY < rect.bottom;
}

function isPointerInsideCurrentDialogContent(event: Event, currentContent?: Element | null): boolean {
  if (!currentContent) {
    return false;
  }

  const target = getEventTarget(event);

  if (target instanceof Element) {
    if (currentContent.contains(target)) {
      return false;
    }

    const clickedOverlay = target.closest(DIALOG_OVERLAY_SELECTOR);

    if (clickedOverlay) {
      const clickedPortal = clickedOverlay.closest(DIALOG_PORTAL_SELECTOR);
      const currentPortal = currentContent.closest(DIALOG_PORTAL_SELECTOR);

      if (clickedPortal === currentPortal) {
        return false;
      }
    }
  }

  const pointerEvent = getPointerLikeEvent(event);

  if (!pointerEvent) {
    return false;
  }

  return isPointerInsideElementBounds(pointerEvent, currentContent);
}

export function shouldPreventDialogOutsideDismiss(event: Event, currentContent?: Element | null): boolean {
  const target = getEventTarget(event);

  if (isPortaledOverlayTarget(target) || hasOpenPortaledOverlay() || isOtherDialogTarget(target, currentContent)) {
    return true;
  }

  return hasOpenDialogAbove(currentContent) || isPointerInsideCurrentDialogContent(event, currentContent);
}
