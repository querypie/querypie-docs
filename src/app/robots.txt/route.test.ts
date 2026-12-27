import { afterEach, expect, it, vi } from 'vitest';
import { GET } from './route';

vi.mock('@/lib/get-base-url', () => ({ getBaseUrl: async () => 'https://docs.querypie.com' }));
afterEach(() => vi.unstubAllEnvs());

it('makes only public static assets an exception to the production Next.js restriction', async () => {
  vi.stubEnv('VERCEL_TARGET_ENV', 'production');
  const rules = await (await GET()).text();
  expect(rules.match(/^(?:Allow|Disallow): .+$/gm)).toEqual([
    'Allow: /',
    'Allow: /_next/static/',
    'Disallow: /_next/',
    'Disallow: /api/',
  ]);
  expect(rules).toContain('Sitemap: https://docs.querypie.com/sitemap.xml');
});

it('continues to block all crawling outside production', async () => {
  vi.stubEnv('VERCEL_TARGET_ENV', 'preview');
  expect((await (await GET()).text()).trim()).toBe('User-agent: *\nDisallow: /');
});
