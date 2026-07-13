import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DateFieldsMulti } from "@/widgets/editor/inspector/fields/DateFieldsMulti";

describe("DateFieldsMulti", () => {
  it("renders nothing for an empty element selection", () => {
    const { container } = render(<DateFieldsMulti elements={[]} onConfigChange={vi.fn()} starMapElements={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
