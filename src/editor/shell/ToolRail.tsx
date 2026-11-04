"use client";

import {
  CircleHelp,
  CreditCard,
  Files,
  Layers,
  Library,
  LogOut,
  Palette,
  Plus,
  Settings,
  UserRound,
} from "lucide-react";
import { useEditorStore, type LeftTab } from "../store/editorStore";
import { Button, Menu } from "../ui/controls";
import styles from "./shell.module.css";

const TOOLS = [
  { value: "pages", label: "Site", icon: Files },
  { value: "layers", label: "Layers", icon: Layers },
  { value: "styles", label: "Styles", icon: Palette },
  { value: "add", label: "Insert", icon: Plus },
  { value: "media", label: "Library", icon: Library },
] as const;

export function ToolRail() {
  const selected = useEditorStore((s) => s.leftTab);
  const collapsed = useEditorStore((s) => s.leftCollapsed);
  const { setLeftTab, setView, setWorkspaceDialog } = useEditorStore.getState();
  const open = (value: LeftTab) => {
    useEditorStore.setState({ leftCollapsed: value === selected ? !collapsed : false });
    setLeftTab(value);
    setView("canvas");
  };
  return (
    <nav className={styles.toolRail} aria-label="Workspace tools">
      <div className={styles.railTools}>
        {TOOLS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className={styles.railButton}
            aria-label={label}
            title={label}
            aria-pressed={selected === value && !collapsed}
            onClick={() => open(value)}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className={styles.railAccount}>
        <Menu
          placement="top"
          align="left"
          trigger={({ open, toggle }) => (
            <Button
              icon
              className={styles.avatar}
              aria-label="Account"
              title="Account"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
            >
              <UserRound size={18} aria-hidden="true" />
            </Button>
          )}
          items={[
            {
              label: "Profile details",
              icon: <UserRound size={15} />,
              hint: "Local workspace",
              onSelect: () => setWorkspaceDialog("account"),
            },
            {
              label: "Upgrade plan",
              icon: <CreditCard size={15} />,
              hint: "Coming later",
              onSelect: () => setWorkspaceDialog("upgrade"),
            },
            {
              label: "Manage account",
              icon: <Settings size={15} />,
              hint: "Coming later",
              onSelect: () => setWorkspaceDialog("manage"),
            },
            {
              label: "Help",
              icon: <CircleHelp size={15} />,
              onSelect: () => setWorkspaceDialog("help"),
            },
            {
              label: "Log out",
              icon: <LogOut size={15} />,
              hint: "No account signed in",
              disabled: true,
              onSelect: () => {},
            },
          ]}
        />
      </div>
    </nav>
  );
}
