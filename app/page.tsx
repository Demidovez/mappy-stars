"use client";

import { Box, Button, Container, Flex, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useAuth } from "@/lib/auth/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, logout, session } = useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Box minH="100vh" bg={isDark ? "gray.950" : "gray.50"}>
      <Container maxW="7xl" py="8">
        <Flex justify="space-between" align="center" mb="16" wrap="wrap" gap="4">
          <Heading size="lg">{t("appTitle")}</Heading>
          <HStack gap="2">
            <LocaleSwitcher />
            <ThemeToggle />
            {isAuthenticated ? (
              <Button variant="outline" onClick={logout}>
                {t("signOut")}
              </Button>
            ) : (
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
            )}
          </HStack>
        </Flex>

        <Stack gap="8" maxW="4xl">
          <Stack gap="4">
            <Heading size="2xl">{t("heroTitle")}</Heading>
            <Text fontSize="lg" color="gray.500">
              {t("heroSubtitle")}
            </Text>
          </Stack>

          <HStack gap="3" wrap="wrap">
            <Button size="lg" onClick={() => router.push("/projects/demo")}>
              {t("demoEditor")}
            </Button>
            <Button size="lg" variant="outline" onClick={() => router.push("/projects")}>
              {t("openProjects")}
            </Button>
          </HStack>

          <Box
            borderWidth="1px"
            borderColor={isDark ? "gray.700" : "gray.200"}
            borderRadius="2xl"
            p={{ base: "6", lg: "8" }}
            bg={isDark ? "gray.900" : "white"}
          >
            <Stack gap="4">
              <Text>
                `frontend` gives the user a layered editor, `backend` stores projects and exports them,
                and `star-map-service` keeps poster generation on the server.
              </Text>
              <Text>
                {session
                  ? `${t("currentPlan")}: ${session.user.subscriptionTier}`
                  : t("authHint")}
              </Text>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
