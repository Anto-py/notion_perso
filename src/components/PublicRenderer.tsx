// Vue publique d'une page, d'une base ou d'une entrée (BRAINSTORMING §7) :
// lecture seule, sans sidebar, en-tête au nom du site et pied de page signé.
// Le rendu du contenu vit dans ReadOnlyPage.tsx, partagé avec l'écran de
// sauvegarde, qui lui donne seulement une autre source de données.
import type { Metadata } from "next";
import { cache } from "react";
import { AUTHOR_NAME, SITE_URL } from "@/lib/branding";
import { safeHref } from "@/lib/blocks";
import { linksForValues, listEntries } from "@/lib/databases";
import { faviconHref } from "@/lib/icons";
import { fillRollups, fillTwins } from "@/lib/relation_query";
import { getPage } from "@/lib/pages";
import { indexableUnder, pageDescription, publicationOf, publicHref } from "@/lib/publication";
import { listChildren, resolvePublication, type Publication } from "@/lib/publication_query";
import { getSetting } from "@/lib/settings";
import { ReadOnlyPage, type ReadOnlyReach } from "./ReadOnlyPage";

export type PublicParams = Promise<{ publicId: string; pageId?: string }>;

// generateMetadata et la page lisent la même publication : une seule requête.
const resolve = cache(resolvePublication);

// Réglable sans toucher au code : Réglages › Vue publique d'abord, puis le
// nom d'auteur. Lus au rendu, jamais au build : ce composant est toujours rendu
// à la demande (il lit la base). cache() : métadonnées et page lisent le même
// réglage, une seule requête.
// Partagé avec la vitrine (/veille).
export const siteName = cache(async (): Promise<string> => {
  return (await getSetting("public.site_name")) ?? AUTHOR_NAME;
});

async function linkedinUrl(): Promise<string | null> {
  const stored = await getSetting("public.linkedin_url");
  if (stored) return stored;
  const href = safeHref(process.env.LINKEDIN_URL ?? "");
  return href && href.startsWith("https://") ? href : null;
}

export async function publicMetadata(params: PublicParams): Promise<Metadata> {
  const { publicId, pageId } = await params;
  const found = await resolve(publicId, pageId);
  if (!found) return { title: `Contenu indisponible · ${await siteName()}`, robots: { index: false } };
  // Hors des moteurs tant que la case du panneau « Partager » n'est pas cochée.
  const indexable = indexableUnder(found.graph, found.root.id, found.page.id);
  const description = indexable ? pageDescription(found.page.bodyText) : null;
  return {
    title: `${found.page.title || "Sans titre"} · ${await siteName()}`,
    ...(indexable ? {} : { robots: { index: false } }),
    ...(description ? { description } : {}),
    icons: { icon: faviconHref(found.page.icon, found.page.type) },
  };
}

export async function PublicPage({ params }: { params: PublicParams }) {
  const { publicId, pageId } = await params;
  const [found, site] = await Promise.all([resolve(publicId, pageId), siteName()]);
  return (
    <div className="public">
      <header className="public-header">
        {found ? (
          <a href={SITE_URL} className="public-site" target="_blank" rel="noopener noreferrer">
            {site}
          </a>
        ) : (
          <span className="public-site">{site}</span>
        )}
      </header>
      <main className="public-main">
        {found ? <PublicContent publicId={publicId} found={found} /> : <p className="public-gone">Ce contenu n&apos;est plus disponible.</p>}
      </main>
      <PublicFooter />
    </div>
  );
}

async function PublicContent({ publicId, found }: { publicId: string; found: Publication }) {
  const { root, page, chain, graph, reach } = found;
  // Une sous-page ou une entrée exclue du partage n'est ni listée ni montrée
  // dans un tableau.
  const children = page.type === "page" ? (await listChildren(page.id)).filter((child) => reach.has(child.id)) : [];
  const readable: ReadOnlyReach = {
    node: (id) => {
      const node = reach.has(id) ? graph.get(id) : undefined;
      return node ? { id: node.id, type: node.type, title: node.title, icon: node.icon } : null;
    },
    hidden: (id) => graph.has(id) && !reach.has(id),
    elsewhere: (id) => {
      const own = publicationOf(graph, id);
      return own ? publicHref(own.publicId, own.rootId, id) : null;
    },
  };
  return (
    <ReadOnlyPage
      page={page}
      crumbs={chain.map(({ id, title, icon, type }) => ({ id, title, icon, type }))}
      subpages={children}
      href={(id) => publicHref(publicId, root.id, id)}
      reach={readable}
      source={{
        getPage,
        listEntries: async (dbId) => (await listEntries(dbId)).filter((entry) => reach.has(entry.id)),
        links: linksForValues,
        computedValues: async (properties, entry) => (await fillRollups(properties, await fillTwins(properties, [entry])))[0],
      }}
    />
  );
}

// Pied signé, repris par la vitrine (/veille).
export async function PublicFooter() {
  const linkedin = await linkedinUrl();
  return (
    <footer className="public-footer">
      <span className="public-ornament" aria-hidden="true">
        ❧
      </span>
      <p>
        Made by{" "}
        <a href={SITE_URL} target="_blank" rel="noopener noreferrer">
          {AUTHOR_NAME}
        </a>
        {linkedin ? (
          <>
            {" · "}
            <a href={linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          </>
        ) : null}{" "}
        avec l&apos;aide essentielle d&apos;un ou plusieurs LLM
      </p>
    </footer>
  );
}
