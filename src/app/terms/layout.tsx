import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of use — Mappy Stars",
  description:
    "Terms of use for the Mappy Stars online star map poster editor and related services.",
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
