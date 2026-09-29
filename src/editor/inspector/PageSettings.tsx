"use client";

import type { PageDocument } from "@/core/project";
import { dispatch } from "../store/projectStore";
import { Field, Group, TextArea, TextInput } from "../ui/controls";
import { useDraft } from "../ui/useDraft";
import styles from "./inspector.module.css";

export function PageSettings({ page }: { page: PageDocument }) {
  const isHome = page.slug === "";
  const [slug, setSlug] = useDraft(page.slug);

  return (
    <div className={styles.inspector}>
      <div className={`${styles.header} ${styles.inspectorHeader}`}>
        <span className={styles.title}>{page.name}</span>
        <span className={styles.subtle}>Page settings</span>
      </div>
      <div className={styles.body}>
        <Group title="Page">
          <Field label="Name">
            <TextInput
              value={page.name}
              onChange={(e) =>
                e.target.value.trim() &&
                dispatch(
                  { type: "page.update", pageId: page.id, name: e.target.value },
                  { coalesceKey: `${page.id}:name` },
                )
              }
            />
          </Field>
          <Field
            label="Address"
            help={
              isHome ? "The home page always lives at /" : "Lowercase letters, numbers and dashes"
            }
          >
            <div className={styles.slug}>
              <span>/</span>
              <TextInput
                value={isHome ? "" : slug}
                disabled={isHome}
                placeholder={isHome ? "home" : ""}
                onChange={(e) => setSlug(e.target.value)}
                onBlur={() =>
                  slug !== page.slug &&
                  !dispatch({ type: "page.update", pageId: page.id, slug }) &&
                  setSlug(page.slug)
                }
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
            </div>
          </Field>
        </Group>
        <Group title="Search engines">
          <Field label="Title" help="Shown in the browser tab and search results">
            <TextInput
              value={page.seo.title}
              onChange={(e) =>
                dispatch(
                  { type: "page.update", pageId: page.id, seo: { title: e.target.value } },
                  { coalesceKey: `${page.id}:seo-title` },
                )
              }
            />
          </Field>
          <Field label="Description" help="One or two sentences, about 155 characters">
            <TextArea
              value={page.seo.description}
              onChange={(e) =>
                dispatch(
                  { type: "page.update", pageId: page.id, seo: { description: e.target.value } },
                  { coalesceKey: `${page.id}:seo-description` },
                )
              }
            />
          </Field>
        </Group>
      </div>
    </div>
  );
}
