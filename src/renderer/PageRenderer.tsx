import { pageLinkResolver, type BlockRegistry, type LinkResolver } from "@/core/blocks";
import type { Asset, PageDocument, SharedSection } from "@/core/project/types";
import type { SiteTheme } from "@/core/theme";
import { SectionRenderer } from "./SectionRenderer";
import { SiteRoot } from "./SiteRoot";

type Props = {
  page: PageDocument;
  theme: SiteTheme;
  registry: BlockRegistry;
  assets?: Record<string, Asset>;
  shared?: Record<string, SharedSection>;
  /** All pages of the site, so `page:<id>` links resolve to paths */
  pages?: readonly PageDocument[];
  /** Preview states the editor forces, per section id */
  states?: Record<string, Record<string, string>>;
  links?: LinkResolver;
};

/** Renders one page of a project. Used unchanged by the editor canvas, preview and exports. */
export function PageRenderer({
  page,
  theme,
  registry,
  assets,
  shared,
  pages,
  states,
  links: suppliedLinks,
}: Props) {
  const links = suppliedLinks ?? (pages ? pageLinkResolver(pages, page.id) : undefined);
  return (
    <SiteRoot theme={theme}>
      {page.sections
        .filter((section) => !section.hidden)
        .map((section) => (
          <SectionRenderer
            key={section.id}
            section={section}
            theme={theme}
            registry={registry}
            assets={assets}
            shared={shared}
            links={links}
            state={states?.[section.id]}
          />
        ))}
    </SiteRoot>
  );
}
