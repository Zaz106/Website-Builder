"use client";
import { useState } from "react";
import { useProject } from "../store/projectStore";
import { ProjectName } from "./Header";
import { PageSettings } from "../inspector/PageSettings";
import { Button } from "../ui/controls";
import styles from "./shell.module.css";

const categories = [
  "General",
  "Domains",
  "Redirects",
  "Forms",
  "CMS",
  "Discoverability",
  "Analytics",
  "Ownership & Access",
  "Hosting & Billing",
];
export function SettingsWorkspace() {
  const project = useProject();
  const [category, setCategory] = useState("General");
  return (
    <div className={styles.workspaceContent}>
      <div>
        <h1>Site settings</h1>
        <nav aria-label="Settings categories">
          {categories.map((name) => (
            <Button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>
              {name}
            </Button>
          ))}
        </nav>
        <h2>{category}</h2>
        {category === "General" ? (
          <>
            <label>
              Project name
              <ProjectName name={project.name} />
            </label>
            <h3>Pages</h3>
            {project.pages.map((page) => (
              <details key={page.id}>
                <summary>{page.name}</summary>
                <PageSettings page={page} />
              </details>
            ))}
          </>
        ) : category === "Discoverability" ? (
          <>
            <p>
              Edit each page’s title and description. Production URL, sitemap and social metadata
              are not available yet.
            </p>
            {project.pages.map((page) => (
              <details key={page.id}>
                <summary>{page.name}</summary>
                <PageSettings page={page} />
              </details>
            ))}
          </>
        ) : (
          <p>
            {category} is not connected in this local workspace. No service settings have been
            applied.
          </p>
        )}
      </div>
    </div>
  );
}
