export type LinkValue = {
  label: string;
  href: string;
  newTab?: boolean;
  /** Resolved filename for an uploaded download link. */
  download?: string;
};

export type ImageValue = {
  /** Absolute URL, site-relative path (/images/...) or, later, an asset reference */
  src: string;
  alt: string;
};

type FieldBase = {
  label: string;
  help?: string;
  /** Whether AI content generation may write this field. Defaults to true for text-like fields. */
  ai?: boolean;
  /**
   * Inspector tab. "design" is for presentation choices that belong to the block (image side,
   * column count, alignment); "content" (default) is for what the section says and links to.
   */
  tab?: "content" | "design";
};

export type TextField = FieldBase & { kind: "text"; default: string; maxLength?: number };
export type TextareaField = FieldBase & { kind: "textarea"; default: string; maxLength?: number };
/** Text with bounded marks (bold, italic, accent, muted); see `richtext.ts`. */
export type RichTextField = FieldBase & {
  kind: "richText";
  default: string;
  maxLength?: number;
  /** Single line (headings) or multi-line */
  multiline?: boolean;
};
/** Legacy: a list stored as one comma-separated string. New blocks should use `list`. */
export type CommaListField = FieldBase & { kind: "commaList"; default: string };
export type ListField = FieldBase & { kind: "list"; default: string[]; min?: number; max?: number };
export type LinkField = FieldBase & { kind: "link"; default: LinkValue };
export type ImageField = FieldBase & { kind: "image"; default: ImageValue };
export type BooleanField = FieldBase & { kind: "boolean"; default: boolean };
export type NumberField = FieldBase & {
  kind: "number";
  default: number;
  min?: number;
  max?: number;
  step?: number;
};
export type SelectField = FieldBase & {
  kind: "select";
  default: string;
  options: readonly { value: string; label: string }[];
};
export type ColorField = FieldBase & { kind: "color"; default: string };

export type ScalarField =
  | TextField
  | TextareaField
  | RichTextField
  | CommaListField
  | ListField
  | LinkField
  | ImageField
  | BooleanField
  | NumberField
  | SelectField
  | ColorField;

export type RepeaterField<F extends Record<string, ScalarField> = Record<string, ScalarField>> =
  FieldBase & {
    kind: "repeater";
    fields: F;
    default: InferScalarContent<F>[];
    min?: number;
    max?: number;
    /** Key of the item field used as the item's title in the inspector */
    itemTitle?: keyof F & string;
  };

export type FieldDef = ScalarField | RepeaterField;
export type FieldMap = Record<string, FieldDef>;
export type FieldKind = FieldDef["kind"];

type ScalarValue<F extends ScalarField> = F extends { kind: "list" }
  ? string[]
  : F extends { kind: "link" }
    ? LinkValue
    : F extends { kind: "image" }
      ? ImageValue
      : F extends { kind: "boolean" }
        ? boolean
        : F extends { kind: "number" }
          ? number
          : string;

type InferScalarContent<F extends Record<string, ScalarField>> = {
  [K in keyof F]: ScalarValue<F[K]>;
};

type FieldValue<F extends FieldDef> =
  F extends RepeaterField<infer Inner>
    ? (InferScalarContent<Inner> & { _key?: string })[]
    : F extends ScalarField
      ? ScalarValue<F>
      : never;

/** The content object a block component receives, inferred from its field definitions. */
export type InferContent<M extends FieldMap> = { [K in keyof M]: FieldValue<M[K]> };

export const TEXT_KINDS: readonly FieldKind[] = [
  "text",
  "textarea",
  "richText",
  "commaList",
  "list",
];

/** Field helpers keep block definitions short and fully typed. */
export const field = {
  text: (label: string, value: string, extra: Partial<TextField> = {}): TextField => ({
    kind: "text",
    label,
    default: value,
    ...extra,
  }),
  textarea: (label: string, value: string, extra: Partial<TextareaField> = {}): TextareaField => ({
    kind: "textarea",
    label,
    default: value,
    ...extra,
  }),
  richText: (label: string, value: string, extra: Partial<RichTextField> = {}): RichTextField => ({
    kind: "richText",
    label,
    default: value,
    multiline: true,
    ...extra,
  }),
  commaList: (label: string, value: string): CommaListField => ({
    kind: "commaList",
    label,
    default: value,
  }),
  list: (label: string, value: string[], extra: Partial<ListField> = {}): ListField => ({
    kind: "list",
    label,
    default: value,
    ...extra,
  }),
  link: (label: string, value: LinkValue): LinkField => ({ kind: "link", label, default: value }),
  image: (label: string, value: ImageValue): ImageField => ({
    kind: "image",
    label,
    default: value,
  }),
  boolean: (label: string, value: boolean, extra: Partial<BooleanField> = {}): BooleanField => ({
    kind: "boolean",
    label,
    default: value,
    ...extra,
  }),
  number: (label: string, value: number, extra: Partial<NumberField> = {}): NumberField => ({
    kind: "number",
    label,
    default: value,
    ...extra,
  }),
  select: (
    label: string,
    value: string,
    options: readonly { value: string; label: string }[],
    extra: Partial<Omit<SelectField, "kind" | "default" | "options">> = {},
  ): SelectField => ({ kind: "select", label, default: value, options, ...extra }),
  color: (label: string, value: string): ColorField => ({ kind: "color", label, default: value }),
  repeater: <F extends Record<string, ScalarField>>(
    label: string,
    fields: F,
    value: InferScalarContent<F>[],
    extra: Partial<Omit<RepeaterField<F>, "kind" | "fields" | "default" | "label">> = {},
  ): RepeaterField<F> => ({ kind: "repeater", label, fields, default: value, ...extra }),
};
