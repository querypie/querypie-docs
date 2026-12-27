import fs from 'fs';
import path from 'path';

/**
 * MDX 파일의 경로를 resolve 합니다.
 * mdxPath + '.mdx' 파일이 없으면 index.mdx를 시도합니다.
 */
export function resolveMdxFilePath(mdxPath: string[], lang: string): string | null {
  if ([lang, ...mdxPath].some(segment => !segment || segment === '.' || segment === '..' || /[/\\]/.test(segment))) {
    return null;
  }
  const basePath = path.resolve('src', 'content');
  const filePath = path.join(basePath, lang, ...mdxPath) + '.mdx';

  if (fs.existsSync(filePath)) {
    return filePath;
  }

  const indexPath = path.join(basePath, lang, ...mdxPath, 'index.mdx');
  if (fs.existsSync(indexPath)) {
    return indexPath;
  }

  return null;
}

/**
 * MDX 파일의 frontmatter에서 title을 추출합니다.
 */
export function extractTitleFromMdx(mdxPath: string[], lang: string): string | null {
  const filePath = resolveMdxFilePath(mdxPath, lang);
  if (!filePath) return null;

  const content = fs.readFileSync(filePath, 'utf-8');
  const frontmatterMatch = content.match(/^---\s*\n([\s\S]*?)\n---/m);
  if (!frontmatterMatch) return null;

  const titleMatch = frontmatterMatch[1].match(/^title:\s*['"](.+?)['"]\s*$/m);
  return titleMatch ? titleMatch[1] : null;
}

/**
 * MDX 파일 본문에서 description을 추출합니다.
 *
 * 추출 규칙:
 * 1. Frontmatter 제거
 * 2. Import 문 제거
 * 3. 모든 heading 제거 (#, ##, ### 등)
 * 4. JSX/HTML 태그 제거
 * 5. 첫 번째 의미있는 텍스트 추출 (maxLength 이내)
 */
export function extractDescriptionFromMdx(
  mdxPath: string[],
  lang: string,
  maxLength: number = 300
): string | null {
  const filePath = resolveMdxFilePath(mdxPath, lang);
  if (!filePath) return null;

  const content = fs.readFileSync(filePath, 'utf-8');

  // 1. Frontmatter 제거
  let text = content.replace(/^---[\s\S]*?---\n*/m, '');

  // 2. Import 문 제거 (멀티라인 포함)
  // Multi-line: import { ... } from '...'
  text = text.replace(/^import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]*['"];?\s*/gm, '');
  // Single-line: import ... from '...' or import '...'
  text = text.replace(/^import\s+.*$/gm, '');

  // 코드, 표, 구분선은 제외하고 Callout 안의 안내 문장은 유지합니다.
  text = text.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, '');
  text = text.replace(/^[ \t]*(?:\|.*|[-_*]{3,}[ \t]*)$/gm, '');
  text = text.replace(/<\/?Callout\b[^>]*>/g, '');

  // 3. 모든 heading 제거 (#, ##, ### 등)
  text = text.replace(/^#{1,6}\s+.+$/gm, '');

  // 4. JSX/HTML 태그 제거 (멀티라인 포함)
  // Self-closing 태그
  text = text.replace(/<[^>]+\/>/g, '');
  // 블록 태그 (figure, table 등)
  text = text.replace(/<(\w+)[^>]*>[\s\S]*?<\/\1>/g, '');
  // 남은 태그
  text = text.replace(/<[^>]+>/g, '');

  // 5. Markdown 이미지 제거
  text = text.replace(/!\[[^\]]*\]\([^)]+\)/g, '');

  // 6. Markdown 링크는 텍스트만 유지
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // 7. 목록의 * 기호를 강조 마커보다 먼저 제거합니다.
  text = text.replace(/^[ \t]*[-*]\s+/gm, '');
  text = text.replace(/^[ \t]*\d+\.\s+/gm, '');

  // 8. Bold, Italic, Code 마커 제거하되 텍스트는 유지
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/\*([^*]+)\*/g, '$1');
  text = text.replace(/`([^`]+)`/g, '$1');
  text = text.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

  // 9. 여러 줄바꿈을 하나로, 공백 정리
  text = text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();

  if (text.length <= maxLength) return text;

  // 문장이 길면 단어 중간에서 끊지 않고, 공백이 없는 언어는 글자 수로 제한합니다.
  const excerpt = Array.from(text).slice(0, maxLength - 1).join('');
  const sentenceEnd = Math.max(excerpt.lastIndexOf('. '), excerpt.lastIndexOf('。'));
  if (sentenceEnd >= maxLength / 2) return excerpt.slice(0, sentenceEnd + 1);
  const space = excerpt.lastIndexOf(' ');
  return (space > maxLength * 0.8 ? excerpt.slice(0, space) : excerpt) + '…';
}
