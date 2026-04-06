"use client";

import {
  Box,
  Button,
  Container,
  Heading,
  Input,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTheme } from "next-themes";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useAuth } from "@/lib/auth/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage() {
  const router = useRouter();
  const { register, login, isAuthenticated } = useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    setError(null);
    const normalizedEmail = email.trim();
    const normalizedDisplayName = displayName.trim();

    if (!normalizedEmail) {
      setError(t("authEmailRequired"));
      return;
    }

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setError(t("authEmailInvalid"));
      return;
    }

    if (!password) {
      setError(t("authPasswordRequired"));
      return;
    }

    if (password.length < 8) {
      setError(t("authPasswordTooShort"));
      return;
    }

    setIsLoading(true);

    try {
      if (mode === "login") {
        await login({ email: normalizedEmail, password });
      } else {
        await register({
          email: normalizedEmail,
          password,
          displayName: normalizedDisplayName || undefined,
        });
      }

      router.push("/projects");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Auth failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box minH="100vh" bg={isDark ? "gray.950" : "gray.50"}>
      <Container maxW="lg" py="10">
        <Stack gap="6">
          <Stack direction="row" justify="space-between" align="center">
            <Heading>{t("auth")}</Heading>
            <Stack direction="row">
              <LocaleSwitcher />
              <ThemeToggle />
            </Stack>
          </Stack>

          <Box
            borderWidth="1px"
            borderColor={isDark ? "gray.700" : "gray.200"}
            borderRadius="2xl"
            bg={isDark ? "gray.900" : "white"}
            p="6"
          >
            <Stack gap="4">
              {isAuthenticated ? (
                <Text>{t("openProjects")}</Text>
              ) : null}

              <Stack direction="row" gap="3">
                <Button
                  variant={mode === "login" ? "solid" : "outline"}
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                >
                  {t("login")}
                </Button>
                <Button
                  variant={mode === "register" ? "solid" : "outline"}
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                >
                  {t("register")}
                </Button>
              </Stack>

              {mode === "register" ? (
                <Input
                  autoComplete="name"
                  placeholder={t("displayName")}
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    setError(null);
                  }}
                />
              ) : null}

              <Input
                type="email"
                autoComplete="email"
                placeholder={t("email")}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
              />
              <Input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={8}
                placeholder={t("password")}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
              />

              {error ? (
                <Text color="red.400" whiteSpace="pre-wrap">
                  {error}
                </Text>
              ) : null}

              <Button onClick={submit} loading={isLoading}>
                {mode === "login" ? t("login") : t("register")}
              </Button>

              <Button variant="ghost" onClick={() => router.push("/projects/demo")}>
                {t("demoEditor")}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
