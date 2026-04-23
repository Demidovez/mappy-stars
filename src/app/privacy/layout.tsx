import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy — Mappy Stars",
  description:
    "Privacy policy for the Mappy Stars online star map poster editor and related services.",
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
