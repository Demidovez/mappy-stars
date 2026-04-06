"use client";

import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import {
  createProject,
  deleteProject,
  listProjects,
} from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { useLocale } from "@/lib/i18n/locale-context";
import { ProjectSummary } from "@/types/editor";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function ProjectsPage() {
  const router = useRouter();
  const { session, isAuthenticated, isLoading, redeemPromoCode, logout, refreshProfile } =
    useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!session) {
        return;
      }

      try {
        setProjects(await listProjects(session.accessToken));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load projects");
      }
    };

    void load();
  }, [session]);

  const handleCreateProject = async () => {
    if (!session) {
      return;
    }

    setIsBusy(true);
    setError(null);

    try {
      const project = await createProject(session.accessToken, {
        name: "My poster",
      });
      router.push(`/projects/${project.id}`);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Failed to create project");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!session) {
      return;
    }

    setIsBusy(true);

    try {
      await deleteProject(session.accessToken, projectId);
      setProjects((currentProjects) =>
        currentProjects.filter((project) => project.id !== projectId),
      );
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete project");
    } finally {
      setIsBusy(false);
    }
  };

  const handleActivatePromo = async () => {
    setError(null);
    setStatus(null);

    try {
      await redeemPromoCode("VIP1");
      await refreshProfile();
      setStatus("VIP1 activated");
    } catch (promoError) {
      setError(promoError instanceof Error ? promoError.message : "Promo activation failed");
    }
  };

  if (isLoading) {
    return <Box p="8">{t("loading")}</Box>;
  }

  if (!isAuthenticated || !session) {
    return (
      <Box minH="100vh" bg={isDark ? "gray.950" : "gray.50"}>
        <Container maxW="xl" py="10">
          <Stack gap="4">
            <Heading>{t("projects")}</Heading>
            <Text>{t("authHint")}</Text>
            <HStack>
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
              <Button variant="outline" onClick={() => router.push("/projects/demo")}>
                {t("demoEditor")}
              </Button>
            </HStack>
          </Stack>
        </Container>
      </Box>
    );
  }

  return (
    <Box minH="100vh" bg={isDark ? "gray.950" : "gray.50"}>
      <Container maxW="6xl" py="8">
        <Stack gap="6">
          <HStack justify="space-between" align="center" wrap="wrap">
            <Stack gap="1">
              <Heading>{t("projects")}</Heading>
              <Text color="gray.500">
                {t("currentPlan")}: {session.user.subscriptionTier}
              </Text>
            </Stack>

            <HStack gap="2" wrap="wrap">
              <Button variant="outline" onClick={handleActivatePromo}>
                {t("activatePromo")}
              </Button>
              <Button onClick={handleCreateProject} loading={isBusy}>
                {t("createProject")}
              </Button>
              <LocaleSwitcher />
              <ThemeToggle />
              <Button variant="ghost" onClick={logout}>
                {t("signOut")}
              </Button>
            </HStack>
          </HStack>

          {status ? <Text color="green.500">{status}</Text> : null}
          {error ? <Text color="red.400">{error}</Text> : null}

          {projects.length === 0 ? (
            <Box
              borderWidth="1px"
              borderColor={isDark ? "gray.700" : "gray.200"}
              borderRadius="2xl"
              bg={isDark ? "gray.900" : "white"}
              p="8"
            >
              <Stack gap="4">
                <Text>{t("emptyProjects")}</Text>
                <Button alignSelf="start" onClick={handleCreateProject}>
                  {t("createFirstProject")}
                </Button>
              </Stack>
            </Box>
          ) : (
            <Stack gap="4">
              {projects.map((project) => (
                <Box
                  key={project.id}
                  borderWidth="1px"
                  borderColor={isDark ? "gray.700" : "gray.200"}
                  borderRadius="2xl"
                  bg={isDark ? "gray.900" : "white"}
                  p="5"
                >
                  <HStack justify="space-between" align="start" wrap="wrap">
                    <Stack gap="1">
                      <Heading size="md">{project.name}</Heading>
                      <Text color="gray.500">
                        {project.description ?? `${project.posterWidth}x${project.posterHeight}`}
                      </Text>
                    </Stack>

                    <HStack gap="2">
                      <Button onClick={() => router.push(`/projects/${project.id}`)}>
                        {t("editor")}
                      </Button>
                      <Button
                        variant="outline"
                        colorPalette="red"
                        onClick={() => handleDeleteProject(project.id)}
                      >
                        {t("deleteProject")}
                      </Button>
                    </HStack>
                  </HStack>
                </Box>
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
