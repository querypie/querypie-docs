import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe.each([
  ['en', 'https://www.querypie.com/en/acp'],
  ['ko', 'https://www.querypie.com/ko/acp'],
  ['ja', 'https://querypie.ai/acp'],
])('/%s', (lang, product) => {
  const home = readFileSync(`src/content/${lang}/index.mdx`, 'utf8');

  it('links each product card directly to its localized section', () => {
    for (const id of ['dac', 'sac', 'kac', 'wac']) {
      const card = home.split('<DescriptionCards.Card').find(part => part.includes(`title="${id.toUpperCase()} (`));
      expect(card).toContain(`href="${product}#${id}"`);
    }
  });

  it('keeps the installation guide in the current language without cookies', () => {
    const guide = `/${lang}/installation/querypie-acp-community-edition`;
    expect(home).toContain(`](${guide})`);
    expect(existsSync(`src/content${guide}.mdx`)).toBe(true);
  });
});
