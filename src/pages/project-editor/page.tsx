"use client";

import { Box, Center, Spinner, Stack, Text } from "@chakra-ui/react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { EditorShell } from "@/widgets/editor";
import { getEditorState } from "@/shared/api";
import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";
import { EditorProject } from "@/entities/project";

export default function ProjectEditorPage() {
  const router = useRouter();
  const params = useParams<{ projectId: string }>();
  const { session, isLoading } = useAuth();
  const { t } = useLocale();
  const [project, setProject] = useState<EditorProject | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const projectId = params.projectId;

      if (!session) {
        return;
      }

      try {
        setProject(await getEditorState(session.accessToken, projectId));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Failed to load project");
      }
    };

    if (!isLoading) {
      void load();
    }
  }, [isLoading, params.projectId, session]);

  if (isLoading) {
    return (
      <Center minH="100vh">
        <Spinner />
      </Center>
    );
  }

  if (!session) {
    return (
      <Center minH="100vh">
        <Stack gap="4" align="center">
          <Text>{t("authHint")}</Text>
          <Text cursor="pointer" onClick={() => router.push("/auth")}>
            {t("auth")}
          </Text>
        </Stack>
      </Center>
    );
  }

  if (error) {
    return (
      <Center minH="100vh">
        <Text color="red.400">{error}</Text>
      </Center>
    );
  }

  if (!project) {
    return (
      <Center minH="100vh">
        <Spinner />
      </Center>
    );
  }

  return (
    <Box>
      <EditorShell initialProject={project} />
    </Box>
  );
}
