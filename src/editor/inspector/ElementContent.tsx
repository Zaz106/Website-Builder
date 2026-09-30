import { resolveContent, type AnyBlockDefinition, type FieldDef } from "@/core/blocks";
import { elementField } from "@/core/blocks/elements";
import type { SectionInstance } from "@/core/project";
import type { SlotDef } from "@/core/theme";
import { dispatch } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { Group } from "../ui/controls";
import { Select } from "../ui/Select";
import { FieldControl } from "./FieldControl";

export function ElementContent({
  section,
  definition,
  slot,
}: {
  section: SectionInstance;
  definition: AnyBlockDefinition;
  slot: SlotDef;
}) {
  const selection = useEditorStore((s) => s.selection);
  const itemKey = selection?.kind === "section" ? selection.itemKey : undefined;
  const values = resolveContent(definition, section.props);
  const paths = (slot.fields ?? []).filter((path) => path !== slot.visibility);
  const repeated = paths.find((path) => path.includes("."))?.split(".")[0];
  const items = repeated ? (values[repeated] as Record<string, unknown>[]) : [];
  const item = items.find((value) => value._key === itemKey);
  const choose = (key: string) => {
    if (selection?.kind === "section")
      useEditorStore.getState().select({ ...selection, itemKey: key });
  };
  return (
    <Group title="Content">
      {repeated && (
        <Select
          aria-label="Item to edit"
          value={itemKey ?? ""}
          onChange={choose}
          options={[
            { value: "", label: "Choose an item" },
            ...items.map((value, i) => ({
              value: String(value._key),
              label: String(value.title ?? value.name ?? `Item ${i + 1}`),
            })),
          ]}
        />
      )}
      {!paths.length && (
        <p>This element has no editable content. Select its block to edit other fields.</p>
      )}
      {paths.map((path) => {
        const [key, child] = path.split(".");
        const field = elementField(definition, path) as FieldDef;
        if (child && !item) return null;
        return (
          <FieldControl
            key={`${section.id}:${path}:${itemKey ?? ""}`}
            field={field}
            value={child ? item![child] : values[key]}
            onChange={(value, before = []) => {
              const next = child
                ? items.map((current) =>
                    current._key === itemKey ? { ...current, [child]: value } : current,
                  )
                : value;
              dispatch(
                [
                  ...before,
                  { type: "section.updateProps", sectionId: section.id, props: { [key]: next } },
                ],
                { coalesceKey: `${section.id}:${path}:${itemKey ?? ""}` },
              );
            }}
          />
        );
      })}
    </Group>
  );
}
