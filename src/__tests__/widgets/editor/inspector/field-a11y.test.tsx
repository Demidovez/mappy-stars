import { render } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { Slider } from "@/shared/ui/shadcn/slider";
import { SliderField } from "@/shared/ui/SliderField";
import { Field } from "@/widgets/editor/inspector/ui/Field";

// Radix Slider measures its thumb via ResizeObserver, which jsdom doesn't provide.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

describe("Field label association (WCAG 1.3.1 / 4.1.2)", () => {
  it("links its label to the control via aria-labelledby", () => {
    const { getByTestId, container } = render(
      <Field label="Corner roundness">
        <input data-testid="control" />
      </Field>,
    );

    const control = getByTestId("control");
    const labelledBy = control.getAttribute("aria-labelledby");

    expect(labelledBy).toBeTruthy();

    const label = container.querySelector(`#${CSS.escape(labelledBy ?? "")}`);

    expect(label?.textContent).toBe("Corner roundness");
  });

  it("does not override a control that already has its own accessible name", () => {
    const { getByTestId } = render(
      <Field label="Color">
        <input aria-label="Color hex" data-testid="control" />
      </Field>,
    );

    const control = getByTestId("control");

    expect(control.getAttribute("aria-labelledby")).toBeNull();
    expect(control.getAttribute("aria-label")).toBe("Color hex");
  });
});

describe("Slider label association", () => {
  it("applies aria-labelledby to the slider thumb", () => {
    const { container } = render(<Slider aria-labelledby="my-label" value={[50]} />);
    const thumb = container.querySelector('[data-slot="slider-thumb"]');

    expect(thumb?.getAttribute("aria-labelledby")).toBe("my-label");
  });

  it("SliderField wires its visible label to the thumb", () => {
    const { container } = render(<SliderField label="Opacity" max={100} min={0} value={[40]} />);
    const thumb = container.querySelector('[data-slot="slider-thumb"]');
    const labelledBy = thumb?.getAttribute("aria-labelledby");

    expect(labelledBy).toBeTruthy();

    const label = container.querySelector(`#${CSS.escape(labelledBy ?? "")}`);

    expect(label?.textContent).toBe("Opacity");
  });
});
