import fs from 'node:fs';
import { parseFrontmatter } from './doc-search/frontmatter';
import { resolveMdxFilePath } from './extract-description';
import { getCanonicalUrl } from './get-canonical-url';

export const documentLocales = ['en', 'ja', 'ko'];

function isNoIndex(robots: unknown) {
  if (typeof robots === 'string') return /\b(?:noindex|none)\b/i.test(robots);
  return robots && typeof robots === 'object' && 'index' in robots && robots.index === false;
}

export async function getDocumentLanguages(mdxPath: string[], lang: string) {
  if (mdxPath[0] === 'unreleased' || mdxPath.includes('index')) return undefined;

  // 번역본은 동일한 상대 경로와 Confluence 원본을 사용합니다. 홈 등은 원본 URL이 없습니다.
  const pages = new Map<string, unknown>();
  for (const locale of documentLocales) {
    const file = resolveMdxFilePath(mdxPath, locale);
    if (!file) continue;
    const { data, content } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    if (!content.trim() || data.draft || data.published === false || isNoIndex(data.robots)) continue;
    pages.set(locale, data.confluenceUrl);
  }
  if (!pages.has(lang)) return undefined;

  const languages: Record<string, string> = {};
  for (const [locale, source] of pages) {
    if (source === pages.get(lang)) {
      languages[locale] = await getCanonicalUrl({ lang: locale, mdxPath });
    }
  }
  return Object.keys(languages).length > 1 ? languages : undefined;
}
