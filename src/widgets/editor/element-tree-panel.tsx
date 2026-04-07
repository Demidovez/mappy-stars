"use client";

import { Badge, Box, Button, Flex, HStack, Stack, Text } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { useLocale } from "@/shared/lib/i18n";
import { EditorElement, ElementType } from "@/entities/project";

interface ElementTreePanelProps {
  elements: EditorElement[];
  selectedElementId: string | null;
  onSelect: (elementId: string) => void;
  onAdd: (elementType: ElementType) => void;
  onReorder: (elementId: string, direction: "up" | "down") => void;
  onRemove: (elementId: string) => void;
}

export function ElementTreePanel({
  elements,
  selectedElementId,
  onSelect,
  onAdd,
  onReorder,
  onRemove,
}: ElementTreePanelProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const panelBg = isDark ? "gray.900" : "white";
  const panelBorder = isDark ? "gray.700" : "gray.200";
  const mutedText = isDark ? "gray.400" : "gray.500";
  const selectedBg = isDark ? "blue.900" : "blue.50";

  return (
    <Stack
      gap="4"
      bg={panelBg}
      borderWidth="1px"
      borderColor={panelBorder}
      borderRadius="2xl"
      p="4"
      minH="100%"
    >
      <Box>
        <Text fontSize="sm" color={mutedText} mb="2">
          {t("layers")}
        </Text>
        <Flex wrap="wrap" gap="2">
          <Button size="sm" onClick={() => onAdd("star-map")}>
            {t("addStarMap")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAdd("date")}>
            {t("addDate")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAdd("divider")}>
            {t("addDivider")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAdd("text")}>
            {t("addText")}
          </Button>
        </Flex>
      </Box>

      <Stack gap="3">
        {elements.map((element) => (
          <Box
            key={element.id}
            borderWidth="1px"
            borderColor={panelBorder}
            borderRadius="xl"
            bg={selectedElementId === element.id ? selectedBg : panelBg}
            p="3"
            cursor="pointer"
            onClick={() => onSelect(element.id)}
          >
            <HStack justify="space-between" align="start">
              <Box>
                <Text fontWeight="semibold">{element.name}</Text>
                <Badge mt="1">{element.type}</Badge>
              </Box>
              <Stack gap="1">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={(event) => {
                    event.stopPropagation();
                    onReorder(element.id, "up");
                  }}
                >
                  {t("moveUp")}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={(event) => {
                    event.stopPropagation();
                    onReorder(element.id, "down");
                  }}
                >
                  {t("moveDown")}
                </Button>
                <Button
                  size="xs"
                  colorPalette="red"
                  variant="ghost"
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemove(element.id);
                  }}
                >
                  {t("delete")}
                </Button>
              </Stack>
            </HStack>
          </Box>
        ))}
      </Stack>
    </Stack>
  );
}
