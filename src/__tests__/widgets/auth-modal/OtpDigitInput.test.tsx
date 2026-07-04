import { fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { OtpDigitInput } from "@/widgets/auth-modal/OtpDigitInput";

/** Controlled wrapper so change events feed back into `value`, like the real form. */
const Harness = ({
  initialValue = "",
  onComplete,
}: {
  initialValue?: string;
  onComplete?: (value: string) => void;
}) => {
  const [value, setValue] = useState(initialValue);

  return <OtpDigitInput ariaLabel="Code" onChange={setValue} onComplete={onComplete} value={value} />;
};

type GetByRole = ReturnType<typeof render>["getByRole"];

/** Fetches box N (1-based) by its accessible name, avoiding possibly-undefined array indexing. */
function box(getByRole: GetByRole, n: number): HTMLInputElement {
  return getByRole("textbox", { name: `Code ${n}` }) as HTMLInputElement;
}

function boxValues(getByRole: GetByRole): string[] {
  return Array.from({ length: 6 }, (_, i) => box(getByRole, i + 1).value);
}

describe("OtpDigitInput", () => {
  it("distributes a full code pasted/autofilled into the first box across all boxes", () => {
    const onComplete = vi.fn();
    const { getByRole } = render(<Harness onComplete={onComplete} />);

    // OS one-time-code autofill delivers the whole code to box 0 as one change event.
    fireEvent.change(box(getByRole, 1), { target: { value: "123456" } });

    expect(boxValues(getByRole)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(onComplete).toHaveBeenCalledWith("123456");
  });

  it("writes a digit typed into a non-adjacent box into the next empty box (no gap/desync)", () => {
    const { getByRole } = render(<Harness initialValue="12" />);

    // Only two digits are filled; typing into box 5 must land in box 3 (the first empty),
    // never leaving a gap that would show the digit in one box while focus sits elsewhere.
    fireEvent.change(box(getByRole, 5), { target: { value: "7" } });

    expect(boxValues(getByRole)).toEqual(["1", "2", "7", "", "", ""]);
  });

  it("redirects focus to the first empty box when a later box is focused", () => {
    const { getByRole } = render(<Harness initialValue="12" />);

    fireEvent.focus(box(getByRole, 5));

    expect(document.activeElement).toBe(box(getByRole, 3));
  });

  it("fills sequentially and completes as the user types one digit per box", () => {
    const onComplete = vi.fn();
    const { getByRole } = render(<Harness onComplete={onComplete} />);

    ["1", "2", "3", "4", "5", "6"].forEach((digit, index) => {
      fireEvent.change(box(getByRole, index + 1), { target: { value: digit } });
    });

    expect(boxValues(getByRole)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(onComplete).toHaveBeenLastCalledWith("123456");
  });

  it("still supports pasting the full code", () => {
    const onComplete = vi.fn();
    const { getByRole } = render(<Harness onComplete={onComplete} />);

    fireEvent.paste(box(getByRole, 1), { clipboardData: { getData: () => "654321" } });

    expect(boxValues(getByRole)).toEqual(["6", "5", "4", "3", "2", "1"]);
    expect(onComplete).toHaveBeenCalledWith("654321");
  });

  it("clears the current digit on backspace", () => {
    const { getByRole } = render(<Harness initialValue="123" />);

    fireEvent.keyDown(box(getByRole, 3), { key: "Backspace" });

    expect(boxValues(getByRole)).toEqual(["1", "2", "", "", "", ""]);
  });
});
