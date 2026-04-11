import { ReactNode } from "react";

import { AuthProvider } from "@/entities/user/auth";
import { LocaleProvider } from "@/shared/lib/i18n";

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <LocaleProvider>
      <AuthProvider>{children}</AuthProvider>
    </LocaleProvider>
  );
}
