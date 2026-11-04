"use client";

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronRight, Type, Palette, PanelsTopLeft, Settings2 } from "lucide-react";
import styles from "./ui.module.css";
import { usePresence } from "./usePresence";

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "ghost" | "danger" | "warning";
  size?: "default" | "small";
  icon?: boolean;
  active?: boolean;
};

export function Button({
  variant = "default",
  size = "default",
  icon,
  active,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        variant === "primary" && styles.primary,
        variant === "ghost" && styles.ghost,
        variant === "danger" && cx(styles.ghost, styles.danger),
        variant === "warning" && cx(styles.ghost, styles.warning),
        size === "small" && styles.small,
        icon && styles.icon,
        active && styles.active,
        className,
      )}
      {...rest}
    />
  );
}

export function ResetButton(props: Omit<ButtonProps, "variant">) {
  return <Button size="small" {...props} variant="warning" />;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { value: T; label: ReactNode; title?: string }[];
  onChange: (value: T) => void;
  label?: string;
}) {
  const index = options.findIndex((o) => o.value === value);
  return (
    <div
      className={styles.segmented}
      role="radiogroup"
      aria-label={label}
      style={{ "--count": options.length, "--index": index } as CSSProperties}
    >
      {index !== -1 && <span className={styles.segmentIndicator} aria-hidden="true" />}
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title}
          className={cx(styles.segment, o.value === value && styles.segmentActive)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(styles.input, props.className)} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(styles.textarea, props.className)} />;
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx(styles.toggle, checked && styles.toggleOn)}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Field({
  label,
  htmlFor,
  help,
  aside,
  children,
}: {
  label: string;
  htmlFor?: string;
  help?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <div className={styles.fieldLabel}>
        <label htmlFor={htmlFor}>{label}</label>
        {aside}
      </div>
      {children}
      {help && <span className={styles.fieldHelp}>{help}</span>}
    </div>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <span className={styles.fieldLabel}>{label}</span>
      {children}
    </div>
  );
}

export function Group({
  title,
  aside,
  collapsible,
  defaultOpen = true,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  /** The title toggles the body; for long lists of optional settings */
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const shown = !collapsible || open;
  const Icon = /font|typography|text/i.test(title ?? "")
    ? Type
    : /colour|color|background/i.test(title ?? "")
      ? Palette
      : /layout|spacing|width/i.test(title ?? "")
        ? PanelsTopLeft
        : Settings2;
  return (
    <section className={styles.group} data-collapsed={!shown || undefined}>
      {title && (
        <div className={styles.groupHeader}>
          {collapsible ? (
            <button
              type="button"
              className={styles.groupToggle}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <ChevronRight size={12} aria-hidden="true" data-open={open || undefined} />
              <h3 className={styles.groupTitle}>
                <Icon size={14} aria-hidden="true" />
                {title}
              </h3>
            </button>
          ) : (
            <h3 className={styles.groupTitle}>
              <Icon size={14} aria-hidden="true" />
              {title}
            </h3>
          )}
          {aside}
        </div>
      )}
      {shown && children}
    </section>
  );
}

/**
 * A bounded number: slider plus a typed value. Out-of-range input is clamped, so every value
 * that reaches a command is inside the property's declared bounds.
 */
export function Slider({
  value,
  min,
  max,
  step = 1,
  unit,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  label: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const commit = (raw: string) => {
    setDraft(null);
    const n = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(n) && clamp(n) !== value) onChange(clamp(n));
  };
  return (
    <div className={styles.slider}>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--fill": `${((value - min) / (max - min || 1)) * 100}%` } as CSSProperties}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
      <label className={styles.sliderValue} data-editor-field>
        <input
          aria-label={`${label} value`}
          inputMode="decimal"
          value={draft ?? String(value)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
            if (e.key === "Escape") setDraft(null);
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const delta = (e.key === "ArrowUp" ? step : -step) * (e.shiftKey ? 10 : 1);
              setDraft(null);
              onChange(clamp(value + delta));
            }
          }}
        />
        {unit && <span>{unit}</span>}
      </label>
    </div>
  );
}

export type MenuItem = {
  label: string;
  hint?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect?: () => void;
  children?: MenuItem[];
  separator?: boolean;
};

/** A button that opens a small dropdown menu; closes on outside click or Escape. */
export function Menu({
  trigger,
  items,
  placement = "bottom",
  align = "right",
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  items: MenuItem[];
  placement?: "bottom" | "top" | "right";
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [submenu, setSubmenu] = useState<string | null>(null);
  const presence = usePresence(open);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open)
      ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (submenu) {
          setSubmenu(null);
          ref.current
            ?.querySelector<HTMLButtonElement>(`[data-submenu-trigger="${CSS.escape(submenu)}"]`)
            ?.focus();
          return;
        }
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>(":scope > button")?.focus();
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, submenu]);

  return (
    <div
      className={styles.menuWrap}
      ref={ref}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" && submenu) {
          e.preventDefault();
          setSubmenu(null);
          ref.current
            ?.querySelector<HTMLButtonElement>(`[data-submenu-trigger="${CSS.escape(submenu)}"]`)
            ?.focus();
          return;
        }
        if (e.key === "ArrowRight" && (e.target as HTMLElement).dataset.submenuTrigger) {
          e.preventDefault();
          setSubmenu((e.target as HTMLElement).dataset.submenuTrigger!);
          requestAnimationFrame(() =>
            ref.current
              ?.querySelector<HTMLButtonElement>('[data-submenu] [role="menuitem"]:not(:disabled)')
              ?.focus(),
          );
          return;
        }
        if (!open || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const buttons = [
          ...((e.target as HTMLElement)
            .closest('[role="menu"]')
            ?.querySelectorAll<HTMLButtonElement>(
              ':scope > [role="menuitem"]:not(:disabled), :scope > [data-menu-row] > [role="menuitem"]:not(:disabled)',
            ) ?? []),
        ];
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? buttons.length - 1
              : (index + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next]?.focus();
      }}
    >
      {trigger({
        open,
        toggle: () => {
          setSubmenu(null);
          setOpen((o) => !o);
        },
      })}
      {presence.mounted && (
        <div
          className={styles.menu}
          role="menu"
          data-placement={placement}
          data-align={align}
          data-closing={presence.closing || undefined}
        >
          {items.map((item) =>
            item.separator ? (
              <div key={item.label} role="separator" className={styles.menuSeparator} />
            ) : (
              <div
                key={item.label}
                data-menu-row=""
                style={{ position: "relative" }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch")
                    setSubmenu(item.children && !item.disabled ? item.label : null);
                }}
              >
                <button
                  type="button"
                  role="menuitem"
                  className={styles.menuItem}
                  disabled={item.disabled}
                  data-submenu-trigger={item.children ? item.label : undefined}
                  aria-haspopup={item.children ? "menu" : undefined}
                  aria-expanded={item.children ? submenu === item.label : undefined}
                  onClick={() => {
                    if (item.children) {
                      setSubmenu(item.label);
                      requestAnimationFrame(() =>
                        ref.current
                          ?.querySelector<HTMLButtonElement>(
                            '[data-submenu] [role="menuitem"]:not(:disabled)',
                          )
                          ?.focus(),
                      );
                      return;
                    }
                    setOpen(false);
                    ref.current?.querySelector<HTMLButtonElement>(":scope > button")?.focus();
                    item.onSelect?.();
                  }}
                >
                  <span className={styles.menuItemLabel}>
                    {item.icon}
                    {item.label}
                  </span>
                  {item.hint && <span className={styles.menuItemHint}>{item.hint}</span>}
                  {item.children && (
                    <span className={styles.menuArrow} aria-hidden="true">
                      ›
                    </span>
                  )}
                </button>
                {item.children && submenu === item.label && (
                  <div
                    role="menu"
                    aria-label={item.label}
                    data-submenu=""
                    className={styles.submenu}
                  >
                    {item.children.map((child) =>
                      child.separator ? (
                        <div key={child.label} role="separator" className={styles.menuSeparator} />
                      ) : (
                        <button
                          key={child.label}
                          type="button"
                          role="menuitem"
                          className={styles.menuItem}
                          disabled={child.disabled}
                          onClick={() => {
                            setOpen(false);
                            setSubmenu(null);
                            ref.current
                              ?.querySelector<HTMLButtonElement>(":scope > button")
                              ?.focus();
                            child.onSelect?.();
                          }}
                        >
                          <span className={styles.menuItemLabel}>
                            {child.icon}
                            {child.label}
                          </span>
                          {child.hint && <span className={styles.menuItemHint}>{child.hint}</span>}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
