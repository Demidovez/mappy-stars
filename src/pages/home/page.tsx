"use client";

import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { LocaleSwitcher, ThemeToggle } from "@/shared/ui";
import { useAuth } from "@/entities/user";
import { useLocale } from "@/shared/lib/i18n";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, logout, session } = useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true; // Default to dark on server
  const pageBg = isDark ? "gray.950" : "gray.50";
  const sectionBg = isDark ? "gray.900" : "white";
  const previewBg = isDark ? "gray.950" : "gray.100";
  const borderColor = isDark ? "whiteAlpha.200" : "gray.200";
  const mutedText = isDark ? "gray.400" : "gray.600";
  const subtleBg = isDark ? "whiteAlpha.100" : "gray.100";
  const accentGradient = isDark
    ? "linear(to-br, blue.900, purple.900)"
    : "linear(to-br, blue.50, purple.100)";
  const previewStars = [
    { top: "14%", left: "24%", size: "8px", opacity: 0.85 },
    { top: "24%", left: "68%", size: "10px", opacity: 0.95 },
    { top: "35%", left: "42%", size: "6px", opacity: 0.8 },
    { top: "48%", left: "77%", size: "7px", opacity: 0.7 },
    { top: "63%", left: "28%", size: "9px", opacity: 0.9 },
    { top: "74%", left: "59%", size: "6px", opacity: 0.8 },
    { top: "58%", left: "50%", size: "11px", opacity: 1 },
  ];
  const features = [
    {
      title: t("landingFeatureEditorTitle"),
      description: t("landingFeatureEditorDesc"),
    },
    {
      title: t("landingFeatureStarMapTitle"),
      description: t("landingFeatureStarMapDesc"),
    },
    {
      title: t("landingFeatureExportTitle"),
      description: t("landingFeatureExportDesc"),
    },
    {
      title: t("landingFeatureExperienceTitle"),
      description: t("landingFeatureExperienceDesc"),
    },
  ];
  const steps = [
    {
      title: t("landingStep1Title"),
      description: t("landingStep1Desc"),
    },
    {
      title: t("landingStep2Title"),
      description: t("landingStep2Desc"),
    },
    {
      title: t("landingStep3Title"),
      description: t("landingStep3Desc"),
    },
  ];
  const architecture = [
    {
      title: t("landingArchitectureFrontendTitle"),
      description: t("landingArchitectureFrontendDesc"),
    },
    {
      title: t("landingArchitectureBackendTitle"),
      description: t("landingArchitectureBackendDesc"),
    },
    {
      title: t("landingArchitectureStarMapTitle"),
      description: t("landingArchitectureStarMapDesc"),
    },
    {
      title: t("landingArchitectureConfigTitle"),
      description: t("landingArchitectureConfigDesc"),
    },
  ];

  const handlePrimaryAction = () => {
    router.push(isAuthenticated ? "/projects" : "/auth");
  };

  const handleSecondaryAction = () => {
    document.getElementById("landing-features")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <Box minH="100vh" bg={pageBg}>
      <Container maxW="7xl" py={{ base: "6", lg: "8" }}>
        <Flex justify="space-between" align="center" mb={{ base: "10", lg: "14" }} wrap="wrap" gap="4">
          <Heading size="lg">{t("appTitle")}</Heading>
          <HStack gap="2">
            <LocaleSwitcher />
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <Button onClick={() => router.push("/projects")}>{t("openProjects")}</Button>
                <Button variant="outline" onClick={logout}>
                  {t("signOut")}
                </Button>
              </>
            ) : (
              <Button onClick={() => router.push("/auth")}>{t("auth")}</Button>
            )}
          </HStack>
        </Flex>

        <Stack gap={{ base: "12", lg: "20" }}>
          <Flex
            direction={{ base: "column", xl: "row" }}
            gap={{ base: "8", xl: "10" }}
            align="stretch"
          >
            <Stack flex="1" gap="6" justify="center">
              <Badge
                alignSelf="start"
                px="3"
                py="1"
                borderRadius="full"
                colorPalette="purple"
                variant="subtle"
              >
                {t("landingHeroEyebrow")}
              </Badge>

              <Stack gap="4">
                <Heading
                  fontSize={{ base: "4xl", md: "5xl", xl: "6xl" }}
                  lineHeight={{ base: "1.1", xl: "1.05" }}
                  maxW="4xl"
                >
                  {t("heroTitle")}
                </Heading>
                <Text fontSize={{ base: "lg", md: "xl" }} color={mutedText} maxW="3xl">
                  {t("heroSubtitle")}
                </Text>
              </Stack>

              <Flex wrap="wrap" gap="3">
                <Button size="lg" onClick={handlePrimaryAction}>
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                <Button size="lg" variant="outline" onClick={handleSecondaryAction}>
                  {t("landingSecondaryCta")}
                </Button>
              </Flex>

              <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                <LandingInfoCard
                  title={t("landingFeatureEditorTitle")}
                  description={t("landingFeatureEditorDesc")}
                  bg={sectionBg}
                  borderColor={borderColor}
                  mutedText={mutedText}
                />
                <LandingInfoCard
                  title={session ? `${t("currentPlan")}: ${session.user.subscriptionTier}` : t("landingFeatureExportTitle")}
                  description={session ? t("landingFeatureExperienceDesc") : t("authHint")}
                  bg={sectionBg}
                  borderColor={borderColor}
                  mutedText={mutedText}
                />
              </SimpleGrid>
            </Stack>

            <Box
              flex="1"
              bg={sectionBg}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="3xl"
              p={{ base: "5", md: "6" }}
              boxShadow={isDark ? "none" : "xl"}
            >
              <Stack gap="5" h="100%">
                <HStack justify="space-between" align="center" wrap="wrap">
                  <Badge px="3" py="1" borderRadius="full" colorPalette="purple" variant="subtle">
                    {t("landingHeroCardBadge")}
                  </Badge>
                  <Text fontSize="sm" color={mutedText}>
                    {session ? `${t("currentPlan")}: ${session.user.subscriptionTier}` : t("landingHeroEyebrow")}
                  </Text>
                </HStack>

                <Box
                  flex="1"
                  bgGradient={accentGradient}
                  borderRadius="2xl"
                  borderWidth="1px"
                  borderColor={borderColor}
                  p={{ base: "5", md: "8" }}
                >
                  <Stack align="center" gap="5">
                    <Box
                      position="relative"
                      width={{ base: "220px", md: "280px" }}
                      height={{ base: "220px", md: "280px" }}
                      borderRadius="full"
                      bg={previewBg}
                      borderWidth="1px"
                      borderColor={borderColor}
                      overflow="hidden"
                    >
                      {previewStars.map((star) => (
                        <Box
                          key={`${star.top}-${star.left}`}
                          position="absolute"
                          top={star.top}
                          left={star.left}
                          width={star.size}
                          height={star.size}
                          borderRadius="full"
                          bg="white"
                          opacity={star.opacity}
                        />
                      ))}
                      <Box
                        position="absolute"
                        inset="12%"
                        borderWidth="1px"
                        borderColor={isDark ? "whiteAlpha.300" : "gray.400"}
                        borderRadius="full"
                      />
                    </Box>

                    <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="semibold">
                      {t("landingHeroCardDate")}
                    </Text>

                    <Box width="44" height="1px" bg={isDark ? "whiteAlpha.300" : "gray.400"} />

                    <Text textAlign="center" color={mutedText} maxW="sm">
                      {t("landingHeroCardText")}
                    </Text>
                  </Stack>
                </Box>

                <Text color={mutedText}>{t("landingHeroCardTitle")}</Text>
              </Stack>
            </Box>
          </Flex>

          <Stack id="landing-features" gap="6">
            <Stack gap="3" maxW="3xl">
              <Heading size="xl">{t("landingFeaturesTitle")}</Heading>
              <Text color={mutedText} fontSize="lg">
                {t("landingFeaturesSubtitle")}
              </Text>
            </Stack>

            <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="5">
              {features.map((feature) => (
                <LandingInfoCard
                  key={feature.title}
                  title={feature.title}
                  description={feature.description}
                  bg={sectionBg}
                  borderColor={borderColor}
                  mutedText={mutedText}
                />
              ))}
            </SimpleGrid>
          </Stack>

          <Stack gap="6">
            <Stack gap="3" maxW="3xl">
              <Heading size="xl">{t("landingStepsTitle")}</Heading>
              <Text color={mutedText} fontSize="lg">
                {t("landingStepsSubtitle")}
              </Text>
            </Stack>

            <SimpleGrid columns={{ base: 1, md: 3 }} gap="5">
              {steps.map((step) => (
                <LandingInfoCard
                  key={step.title}
                  title={step.title}
                  description={step.description}
                  bg={sectionBg}
                  borderColor={borderColor}
                  mutedText={mutedText}
                />
              ))}
            </SimpleGrid>
          </Stack>

          <Stack gap="6">
            <Stack gap="3" maxW="3xl">
              <Heading size="xl">{t("landingArchitectureTitle")}</Heading>
              <Text color={mutedText} fontSize="lg">
                {t("landingArchitectureSubtitle")}
              </Text>
            </Stack>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap="5">
              {architecture.map((item) => (
                <LandingInfoCard
                  key={item.title}
                  title={item.title}
                  description={item.description}
                  bg={sectionBg}
                  borderColor={borderColor}
                  mutedText={mutedText}
                />
              ))}
            </SimpleGrid>
          </Stack>

          <Box
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="3xl"
            bg={sectionBg}
            p={{ base: "6", lg: "8" }}
            boxShadow={isDark ? "none" : "xl"}
          >
            <Stack gap="5" maxW="3xl">
              <Heading size="xl">{t("landingFooterTitle")}</Heading>
              <Text color={mutedText} fontSize="lg">
                {t("landingFooterSubtitle")}
              </Text>

              <Flex wrap="wrap" gap="3">
                <Button size="lg" onClick={handlePrimaryAction}>
                  {isAuthenticated ? t("openProjects") : t("landingPrimaryCta")}
                </Button>
                {!isAuthenticated ? (
                  <Button size="lg" variant="outline" onClick={() => router.push("/auth")}>
                    {t("auth")}
                  </Button>
                ) : null}
              </Flex>

              <Box
                borderWidth="1px"
                borderColor={borderColor}
                borderRadius="2xl"
                p="4"
                bg={subtleBg}
              >
                <Text color={mutedText}>
                  {session ? `${t("currentPlan")}: ${session.user.subscriptionTier}` : t("authHint")}
                </Text>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

function LandingInfoCard({
  title,
  description,
  bg,
  borderColor,
  mutedText,
}: {
  title: string;
  description: string;
  bg: string;
  borderColor: string;
  mutedText: string;
}) {
  return (
    <Box
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="2xl"
      bg={bg}
      p="5"
      h="100%"
    >
      <Stack gap="3">
        <Text fontWeight="semibold" fontSize="lg">
          {title}
        </Text>
        <Text color={mutedText}>{description}</Text>
      </Stack>
    </Box>
  );
}
