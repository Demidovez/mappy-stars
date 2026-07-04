import { beforeEach, describe, expect, it, vi } from "vitest";

import { submitContact } from "@/server/modules/contact/contact-service";

const sendContactForm = vi.fn((..._args: unknown[]) => Promise.resolve());

vi.mock("@/server/modules/notifications/notifications-service", () => ({
  sendContactForm: (...args: unknown[]) => sendContactForm(...args),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("submitContact honeypot", () => {
  it("drops the submission when the honeypot field is filled (bot)", async () => {
    await submitContact({ company: "Acme Corp", contact: "a@b.co", message: "hello" });

    expect(sendContactForm).not.toHaveBeenCalled();
  });

  it("forwards a legitimate submission without the honeypot field attached", async () => {
    await submitContact({ company: "", contact: "a@b.co", message: "hello", origin: "home" });

    expect(sendContactForm).toHaveBeenCalledTimes(1);
    expect(sendContactForm).toHaveBeenCalledWith({ contact: "a@b.co", message: "hello", origin: "home" });
  });

  it("forwards when the honeypot field is absent entirely", async () => {
    await submitContact({ contact: "a@b.co", message: "hello" });

    expect(sendContactForm).toHaveBeenCalledTimes(1);
  });

  it("treats a whitespace-only honeypot value as empty and still forwards", async () => {
    await submitContact({ company: "   ", contact: "a@b.co", message: "hello" });

    expect(sendContactForm).toHaveBeenCalledTimes(1);
  });
});
