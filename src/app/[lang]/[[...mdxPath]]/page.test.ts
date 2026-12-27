import fs, { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseFrontmatter } from '@/lib/doc-search/frontmatter';
import { generateMetadata } from './page';

// Nextra loads MDX through a Next.js bundler alias. Use the same files in Vitest.
vi.mock('nextra/pages', () => ({
  importPage: async (segments: string[], lang: string) => {
    const file = `src/content/${lang}/${segments.join('/') || 'index'}.mdx`;
    return { metadata: parseFrontmatter(readFileSync(file, 'utf8')).data };
  },
}));
vi.mock('@/mdx-components', () => ({ useMDXComponents: () => ({}) }));

function metadata(lang: string, path = '') {
  return generateMetadata({ params: Promise.resolve({ lang, mdxPath: path ? path.split('/') : [] }) });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('MDX descriptions', () => {
  it.each([
    ['en', 'access permissions'],
    ['ko', '접근 권한'],
    ['ja', 'アクセス権限'],
  ])('uses %s prose for the page and both sharing previews', async (lang, phrase) => {
    const page = await metadata(lang, 'user-manual');
    expect(page.description).toContain(phrase);
    expect(page.description!.length).toBeLessThanOrEqual(160);
    expect(page.openGraph?.description).toBe(page.description);
    expect(page.twitter?.description).toBe(page.description);
  });

  it('preserves an authored description', async () => {
    expect((await metadata('en', 'api-reference')).description).toBe('QueryPie ACP API Reference Documentation');
  });

  it('uses useful overview copy rather than introductory boilerplate', async () => {
    expect((await metadata('ko', 'overview')).description).toContain('Kubernetes');
  });

  it.each(['en', 'ko', 'ja'])('keeps %s callout text without leaking markup', async lang => {
    const page = await metadata(lang, 'user-manual/multi-agent/multi-agent-linux-installation-and-usage-guide');
    expect(page.description).toContain('FreeDesktop');
    expect(page.description).not.toMatch(/[|<*]|&gt;/);
  });

  it('distinguishes documents with the same opening text', async () => {
    const base = 'administrator-manual/audit/general-logs/reverse-tunnels';
    const first = await metadata('en', `${base}/communicating-with-db-through-reverse-tunnel`);
    const second = await metadata('en', `${base}/communicating-with-servers-through-reverse-tunnel`);
    expect(first.description).not.toEqual(second.description);
  });
});

describe('MDX hreflang', () => {
  it.each(['', 'overview', 'installation/querypie-acp-community-edition'])(
    'links canonical peers for /%s',
    async path => {
      vi.stubEnv('VERCEL_ENV', 'production');
      const prefix = 'https://docs.querypie.com';
      const suffix = path ? `/${path}` : '';
      const languages = { en: `${prefix}/en${suffix}`, ja: `${prefix}/ja${suffix}`, ko: `${prefix}/ko${suffix}` };
      for (const [lang, canonical] of Object.entries(languages)) {
        expect((await metadata(lang, path)).alternates).toEqual({ canonical, languages });
      }
    },
  );

  it('omits only the missing translation from both remaining pages', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const exists = fs.existsSync;
    vi.spyOn(fs, 'existsSync').mockImplementation(file => !String(file).endsWith('/ja/overview.mdx') && exists(file));
    for (const lang of ['en', 'ko']) {
      expect((await metadata(lang, 'overview')).alternates?.languages).toEqual({
        en: 'https://docs.querypie.com/en/overview',
        ko: 'https://docs.querypie.com/ko/overview',
      });
    }
  });

  it.each([
    'draft: true',
    'published: false',
    'robots: { index: false }',
    'robots: noindex, follow',
    'confluenceUrl: other',
  ])('does not link a non-equivalent peer with %s', async field => {
    const read = fs.readFileSync;
    vi.spyOn(fs, 'readFileSync').mockImplementation((file, opts) => {
      const original = read(file, opts);
      if (!String(file).endsWith('/ja/overview.mdx')) return original;
      return String(original).replace(/^confluenceUrl:.*$/m, line =>
        field.startsWith('confluenceUrl:') ? field : `${line}\n${field}`,
      );
    });
    const { alternates } = await metadata('en', 'overview');
    expect(Object.keys(alternates?.languages ?? {})).toEqual(['en', 'ko']);
  });

  it('does not advertise an untranslated page or the draft area', async () => {
    const exists = fs.existsSync;
    vi.spyOn(fs, 'existsSync').mockImplementation(
      file => !/\/(en|ja)\/overview\.mdx$/.test(String(file)) && exists(file),
    );
    expect((await metadata('ko', 'overview')).alternates?.languages).toBeUndefined();
    expect((await metadata('ja', 'unreleased')).alternates?.languages).toBeUndefined();
  });
});
