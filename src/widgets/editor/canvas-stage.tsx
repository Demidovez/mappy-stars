"use client";

import { Box, Flex, Text } from "@chakra-ui/react";
import { useMemo, useRef, useState, useEffect, type PointerEvent as ReactPointerEvent } from "react";
import { useTheme } from "next-themes";

import { useLocale } from "@/shared/lib/i18n";
import { DateElement, DividerElement, EditorElement, EditorProject, StarMapElement, TextElement } from "@/entities/project";

interface DragState {
  elementId: string;
  offsetX: number;
  offsetY: number;
}

interface CanvasStageProps {
  project: EditorProject;
  selectedElementId: string | null;
  onSelect: (elementId: string) => void;
  onMove: (elementId: string, x: number, y: number) => void;
}

export function CanvasStage({
  project,
  selectedElementId,
  onSelect,
  onMove,
}: CanvasStageProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const panelBg = isDark ? "gray.900" : "white";
  const panelBorder = isDark ? "gray.700" : "gray.200";
  const canvasFrame = isDark ? "gray.950" : "gray.100";

  const sortedElements = useMemo(
    () => [...project.elements].sort((left, right) => left.layerOrder - right.layerOrder),
    [project.elements],
  );

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState || !stageRef.current) {
      return;
    }

    const rect = stageRef.current.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left - dragState.offsetX, 0, project.posterWidth);
    const y = clamp(event.clientY - rect.top - dragState.offsetY, 0, project.posterHeight);

    onMove(dragState.elementId, x, y);
  };

  return (
    <Flex
      direction="column"
      gap="4"
      bg={panelBg}
      borderWidth="1px"
      borderColor={panelBorder}
      borderRadius="2xl"
      p="4"
      minH="100%"
    >
      <Text fontWeight="semibold">{t("editor")}</Text>
      <Flex
        bg={canvasFrame}
        borderRadius="xl"
        p={{ base: "3", lg: "6" }}
        justify="center"
        overflow="auto"
      >
        <Box
          ref={stageRef}
          position="relative"
          width={`${project.posterWidth}px`}
          height={`${project.posterHeight}px`}
          bg={project.backgroundColor}
          borderRadius="xl"
          boxShadow="lg"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragState(null)}
          onPointerLeave={() => setDragState(null)}
          onClick={() => onSelect(project.elements[0]?.id ?? "")}
        >
          {sortedElements.map((element) => {
            const isSelected = element.id === selectedElementId;

            return (
              <Box
                key={element.id}
                position="absolute"
                left={`${element.x}px`}
                top={`${element.y}px`}
                width={`${element.width}px`}
                height={`${element.height}px`}
                transform={`rotate(${element.rotation}deg)`}
                transformOrigin="center"
                borderWidth={isSelected ? "2px" : "1px"}
                borderColor={isSelected ? "blue.400" : "transparent"}
                borderRadius="lg"
                overflow="hidden"
                cursor={element.locked ? "default" : "move"}
                onPointerDown={(event) => {
                  if (element.locked || !stageRef.current) {
                    return;
                  }

                  event.stopPropagation();
                  const rect = stageRef.current.getBoundingClientRect();
                  setDragState({
                    elementId: element.id,
                    offsetX: event.clientX - rect.left - element.x,
                    offsetY: event.clientY - rect.top - element.y,
                  });
                  onSelect(element.id);
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(element.id);
                }}
              >
                {renderElementPreview(element)}
              </Box>
            );
          })}
        </Box>
      </Flex>
    </Flex>
  );
}

function renderElementPreview(element: EditorElement) {
  switch (element.type) {
    case "star-map":
      return <StarMapPreview element={element} />;
    case "date":
      return <DatePreview element={element} />;
    case "divider":
      return <DividerPreview element={element} />;
    case "text":
    default:
      return <TextPreview element={element} />;
  }
}

function StarMapPreview({ element }: { element: StarMapElement }) {
  const gradient =
    "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.35) 1px, transparent 2px), radial-gradient(circle at 70% 40%, rgba(255,255,255,0.6) 1px, transparent 2px), radial-gradient(circle at 30% 70%, rgba(255,255,255,0.5) 1px, transparent 2px), radial-gradient(circle at 85% 80%, rgba(255,255,255,0.45) 1px, transparent 2px)";

  return (
    <Box
      width="100%"
      height="100%"
      bg={element.config.backgroundColor}
      borderRadius="full"
      borderWidth="1px"
      borderColor="whiteAlpha.300"
      backgroundImage={gradient}
      position="relative"
    >
      <Box
        position="absolute"
        inset="12%"
        borderWidth="1px"
        borderColor="whiteAlpha.300"
        borderRadius="full"
      />
    </Box>
  );
}

function DatePreview({ element }: { element: DateElement }) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle:
      element.config.format === "numeric"
        ? undefined
        : element.config.format === "short"
          ? undefined
          : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  return (
    <Flex
      width="100%"
      height="100%"
      align="center"
      justify="center"
      color={element.config.color}
      fontFamily={element.config.fontFamily}
      fontSize={`${element.config.fontSize}px`}
      fontWeight={element.config.fontWeight}
      textAlign="center"
    >
      {formattedDate}
    </Flex>
  );
}

function DividerPreview({ element }: { element: DividerElement }) {
  return (
    <Flex align="center" width="100%" height="100%">
      <Box
        width="100%"
        height={`${element.config.thickness}px`}
        bg={element.config.color}
        borderRadius="full"
      />
    </Flex>
  );
}

function TextPreview({ element }: { element: TextElement }) {
  return (
    <Flex
      width="100%"
      height="100%"
      align="start"
      justify={element.config.align === "left" ? "start" : element.config.align === "right" ? "end" : "center"}
      color={element.config.color}
      fontFamily={element.config.fontFamily}
      fontSize={`${element.config.fontSize}px`}
      textAlign={element.config.align}
      whiteSpace="pre-wrap"
      p="2"
    >
      {element.config.text}
    </Flex>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
