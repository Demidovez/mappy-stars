"use client";

import {
  Box,
  Checkbox,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useTheme } from "@/shared/lib/theme";
import type { ReactNode } from "react";

import { useLocale } from "@/shared/lib/i18n";
import {
  DateElement,
  DividerElement,
  EditorElement,
  EditorProject,
  type StarMapConfig,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/lib/star-map-config";

interface InspectorPanelProps {
  project: EditorProject;
  selectedElement: EditorElement | null;
  onProjectFieldChange: (
    field:
      | "name"
      | "description"
      | "posterWidth"
      | "posterHeight"
      | "backgroundColor",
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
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
          onChange={(event) =>
            onProjectFieldChange("description", event.target.value)
          }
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
                onElementChange(selectedElement.id, {
                  x: Number(event.target.value),
                })
              }
            />
          </Field>

          <Field label={t("positionY")}>
            <Input
              type="number"
              value={selectedElement.y}
              onChange={(event) =>
                onElementChange(selectedElement.id, {
                  y: Number(event.target.value),
                })
              }
            />
          </Field>

          <Field label={t("width")}>
            <Input
              type="number"
              value={selectedElement.width}
              onChange={(event) =>
                onElementChange(selectedElement.id, {
                  width: Number(event.target.value),
                })
              }
            />
          </Field>

          <Field label={t("height")}>
            <Input
              type="number"
              value={selectedElement.height}
              onChange={(event) =>
                onElementChange(selectedElement.id, {
                  height: Number(event.target.value),
                })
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
            <StarMapFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          ) : null}
          {selectedElement.type === "date" ? (
            <DateFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          ) : null}
          {selectedElement.type === "divider" ? (
            <DividerFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          ) : null}
          {selectedElement.type === "text" ? (
            <TextFields
              element={selectedElement}
              onConfigChange={onConfigChange}
            />
          ) : null}
        </Stack>
      )}
    </Stack>
  );
}

function StarMapBoolCheckbox({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
}) {
  return (
    <Checkbox.Root
      checked={checked}
      onCheckedChange={(details) => onCheckedChange(details.checked === true)}
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control />
      <Checkbox.Label>{label}</Checkbox.Label>
    </Checkbox.Root>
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
  const c = normalizeStarMapConfig(element.config);

  return (
    <Stack gap="3">
      <Field label={t("dateField")}>
        <Input
          type="date"
          value={c.date}
          onChange={(event) =>
            onConfigChange(element.id, { date: event.target.value })
          }
        />
      </Field>

      <Field label={t("timeField")}>
        <Input
          type="time"
          step="1"
          value={c.time.slice(0, 8)}
          onChange={(event) =>
            onConfigChange(element.id, { time: event.target.value })
          }
        />
      </Field>

      <SimpleGrid columns={2} gap={2}>
        <Field label={t("latField")}>
          <Input
            type="number"
            step="0.0001"
            value={c.lat}
            onChange={(event) =>
              onConfigChange(element.id, { lat: Number(event.target.value) })
            }
          />
        </Field>
        <Field label={t("lonField")}>
          <Input
            type="number"
            step="0.0001"
            value={c.lon}
            onChange={(event) =>
              onConfigChange(element.id, { lon: Number(event.target.value) })
            }
          />
        </Field>
      </SimpleGrid>

      <SimpleGrid columns={2} gap={2}>
        <Field label={t("langField")}>
          <SelectField
            value={c.lang}
            onChange={(value) => onConfigChange(element.id, { lang: value })}
            options={[
              { value: "en", label: "English" },
              { value: "ru", label: "Русский" },
            ]}
          />
        </Field>
        <Field label={t("timezoneField")}>
          <Input
            type="number"
            value={c.timezone}
            onChange={(event) =>
              onConfigChange(element.id, {
                timezone: Number(event.target.value),
              })
            }
          />
        </Field>
      </SimpleGrid>

      <Field label={t("shape")}>
        <SelectField
          value={c.shape}
          onChange={(value) =>
            onConfigChange(element.id, {
              shape: value as StarMapConfig["shape"],
            })
          }
          options={[
            { value: "circle", label: t("circle") },
            { value: "rect", label: t("rect") },
          ]}
        />
      </Field>

      <Field label={t("starBackground")}>
        <Input
          type="color"
          value={c.backgroundColor}
          onChange={(event) =>
            onConfigChange(element.id, { backgroundColor: event.target.value })
          }
        />
      </Field>

      <Field label={t("starColor")}>
        <Input
          type="color"
          value={c.starColor}
          onChange={(event) =>
            onConfigChange(element.id, { starColor: event.target.value })
          }
        />
      </Field>

      <Stack gap="2" pt="2">
        <StarMapBoolCheckbox
          label={t("showStars")}
          checked={c.showStars}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showStars: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showStarNames")}
          checked={c.showStarNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showStarNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showPlanets")}
          checked={c.showPlanets}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showPlanets: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showPlanetNames")}
          checked={c.showPlanetNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showPlanetNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showMilkyWay")}
          checked={c.showMilkyWay}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showMilkyWay: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showGrid")}
          checked={c.showGrid}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showGrid: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationLines")}
          checked={c.showConstellationLines}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationLines: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationNames")}
          checked={c.showConstellationNames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationNames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showConstellationBoundaries")}
          checked={c.showConstellationBoundaries}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showConstellationBoundaries: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showDSOs")}
          checked={c.showDSOs}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showDSOs: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showDSONames")}
          checked={c.showDSONames}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showDSONames: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showEquatorialLine")}
          checked={c.showEquatorialLine}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showEquatorialLine: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showGalacticPlane")}
          checked={c.showGalacticPlane}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showGalacticPlane: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showEclipticLine")}
          checked={c.showEclipticLine}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showEclipticLine: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("showSupergalacticPlane")}
          checked={c.showSupergalacticPlane}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { showSupergalacticPlane: next })
          }
        />
        <StarMapBoolCheckbox
          label={t("useSpectralColors")}
          checked={c.useSpectralColors}
          onCheckedChange={(next) =>
            onConfigChange(element.id, { useSpectralColors: next })
          }
        />
      </Stack>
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
            onConfigChange(element.id, {
              fontWeight: Number(event.target.value),
            })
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
            onConfigChange(element.id, {
              thickness: Number(event.target.value),
            })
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

function Field({ label, children }: { label: string; children: ReactNode }) {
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
