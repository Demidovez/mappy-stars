"use client";

import { Box, Input, Stack, Text, Textarea } from "@chakra-ui/react";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";

import { useLocale } from "@/lib/i18n/locale-context";
import { DateElement, DividerElement, EditorElement, EditorProject, StarMapElement, TextElement } from "@/types/editor";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElement: EditorElement | null;
  onProjectFieldChange: (
    field: "name" | "description" | "posterWidth" | "posterHeight" | "backgroundColor",
    value: string | number | null,
  ) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
}

export function InspectorPanel({
  project,
  selectedElement,
  onProjectFieldChange,
  onElementChange,
  onConfigChange,
}: InspectorPanelProps) {
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const isDark = resolvedTheme === "dark";
  const panelBg = isDark ? "gray.900" : "white";
  const panelBorder = isDark ? "gray.700" : "gray.200";
  const mutedText = isDark ? "gray.400" : "gray.500";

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
      <Text fontWeight="semibold">{t("inspector")}</Text>

      <Field label={t("projectName")}>
        <Input
          value={project.name}
          onChange={(event) => onProjectFieldChange("name", event.target.value)}
        />
      </Field>

      <Field label={t("projectDescription")}>
        <Textarea
          rows={3}
          value={project.description ?? ""}
          onChange={(event) => onProjectFieldChange("description", event.target.value)}
        />
      </Field>

      <Field label={t("canvasWidth")}>
        <Input
          type="number"
          value={project.posterWidth}
          onChange={(event) =>
            onProjectFieldChange("posterWidth", Number(event.target.value))
          }
        />
      </Field>

      <Field label={t("canvasHeight")}>
        <Input
          type="number"
          value={project.posterHeight}
          onChange={(event) =>
            onProjectFieldChange("posterHeight", Number(event.target.value))
          }
        />
      </Field>

      <Field label={t("backgroundColor")}>
        <Input
          type="color"
          value={project.backgroundColor}
          onChange={(event) =>
            onProjectFieldChange("backgroundColor", event.target.value)
          }
        />
      </Field>

      {!selectedElement ? (
        <Text color={mutedText}>{t("noSelection")}</Text>
      ) : (
        <Stack gap="4">
          <Text fontWeight="semibold">{selectedElement.name}</Text>

          <Field label={t("positionX")}>
            <Input
              type="number"
              value={selectedElement.x}
              onChange={(event) =>
                onElementChange(selectedElement.id, { x: Number(event.target.value) })
              }
            />
          </Field>

          <Field label={t("positionY")}>
            <Input
              type="number"
              value={selectedElement.y}
              onChange={(event) =>
                onElementChange(selectedElement.id, { y: Number(event.target.value) })
              }
            />
          </Field>

          <Field label={t("width")}>
            <Input
              type="number"
              value={selectedElement.width}
              onChange={(event) =>
                onElementChange(selectedElement.id, { width: Number(event.target.value) })
              }
            />
          </Field>

          <Field label={t("height")}>
            <Input
              type="number"
              value={selectedElement.height}
              onChange={(event) =>
                onElementChange(selectedElement.id, { height: Number(event.target.value) })
              }
            />
          </Field>

          <Field label={t("rotation")}>
            <Input
              type="number"
              value={selectedElement.rotation}
              onChange={(event) =>
                onElementChange(selectedElement.id, {
                  rotation: Number(event.target.value),
                })
              }
            />
          </Field>

          {selectedElement.type === "star-map" ? (
            <StarMapFields element={selectedElement} onConfigChange={onConfigChange} />
          ) : null}
          {selectedElement.type === "date" ? (
            <DateFields element={selectedElement} onConfigChange={onConfigChange} />
          ) : null}
          {selectedElement.type === "divider" ? (
            <DividerFields element={selectedElement} onConfigChange={onConfigChange} />
          ) : null}
          {selectedElement.type === "text" ? (
            <TextFields element={selectedElement} onConfigChange={onConfigChange} />
          ) : null}
        </Stack>
      )}
    </Stack>
  );
}

function StarMapFields({
  element,
  onConfigChange,
}: {
  element: StarMapElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <Stack gap="3">
      <Field label={t("dateField")}>
        <Input
          type="date"
          value={element.config.date}
          onChange={(event) =>
            onConfigChange(element.id, { date: event.target.value })
          }
        />
      </Field>

      <Field label={t("shape")}>
        <SelectField
          value={element.config.shape}
          onChange={(value) => onConfigChange(element.id, { shape: value })}
          options={[
            { value: "circle", label: t("circle") },
            { value: "square", label: t("square") },
          ]}
        />
      </Field>

      <Field label={t("starBackground")}>
        <Input
          type="color"
          value={element.config.backgroundColor}
          onChange={(event) =>
            onConfigChange(element.id, { backgroundColor: event.target.value })
          }
        />
      </Field>

      <Field label={t("starColor")}>
        <Input
          type="color"
          value={element.config.starsColor}
          onChange={(event) =>
            onConfigChange(element.id, { starsColor: event.target.value })
          }
        />
      </Field>
    </Stack>
  );
}

function DateFields({
  element,
  onConfigChange,
}: {
  element: DateElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <Stack gap="3">
      <Field label={t("dateField")}>
        <Input
          type="date"
          value={element.config.date}
          onChange={(event) =>
            onConfigChange(element.id, { date: event.target.value })
          }
        />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectField
          value={element.config.format}
          onChange={(value) => onConfigChange(element.id, { format: value })}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <Input
          type="color"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontFamily")}>
        <Input
          value={element.config.fontFamily}
          onChange={(event) =>
            onConfigChange(element.id, { fontFamily: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontSize")}>
        <Input
          type="number"
          value={element.config.fontSize}
          onChange={(event) =>
            onConfigChange(element.id, { fontSize: Number(event.target.value) })
          }
        />
      </Field>

      <Field label={t("fontWeight")}>
        <Input
          type="number"
          value={element.config.fontWeight}
          onChange={(event) =>
            onConfigChange(element.id, { fontWeight: Number(event.target.value) })
          }
        />
      </Field>
    </Stack>
  );
}

function DividerFields({
  element,
  onConfigChange,
}: {
  element: DividerElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <Stack gap="3">
      <Field label={t("textColor")}>
        <Input
          type="color"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("thickness")}>
        <Input
          type="number"
          value={element.config.thickness}
          onChange={(event) =>
            onConfigChange(element.id, { thickness: Number(event.target.value) })
          }
        />
      </Field>
    </Stack>
  );
}

function TextFields({
  element,
  onConfigChange,
}: {
  element: TextElement;
  onConfigChange: InspectorPanelProps["onConfigChange"];
}) {
  const { t } = useLocale();

  return (
    <Stack gap="3">
      <Field label={t("textField")}>
        <Textarea
          rows={4}
          value={element.config.text}
          onChange={(event) =>
            onConfigChange(element.id, { text: event.target.value })
          }
        />
      </Field>

      <Field label={t("textColor")}>
        <Input
          type="color"
          value={element.config.color}
          onChange={(event) =>
            onConfigChange(element.id, { color: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontFamily")}>
        <Input
          value={element.config.fontFamily}
          onChange={(event) =>
            onConfigChange(element.id, { fontFamily: event.target.value })
          }
        />
      </Field>

      <Field label={t("fontSize")}>
        <Input
          type="number"
          value={element.config.fontSize}
          onChange={(event) =>
            onConfigChange(element.id, { fontSize: Number(event.target.value) })
          }
        />
      </Field>

      <Field label={t("align")}>
        <SelectField
          value={element.config.align}
          onChange={(value) => onConfigChange(element.id, { align: value })}
          options={[
            { value: "left", label: t("left") },
            { value: "center", label: t("center") },
            { value: "right", label: t("right") },
          ]}
        />
      </Field>
    </Stack>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Stack gap="1">
      <Text fontSize="sm" color="gray.500">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      style={{
        width: "100%",
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        background: "transparent",
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
