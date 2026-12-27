import { importPage } from 'nextra/pages';
import { useMDXComponents as getMDXComponents } from '@/mdx-components';
import { Metadata } from 'next';
import fs from 'fs';
import path from 'path';
import { getCanonicalUrl } from '@/lib/get-canonical-url';
import { documentLocales, getDocumentLanguages } from '@/lib/document-alternates';
import { buildOgMetadata } from '@/lib/og-metadata';

export async function generateStaticParams() {
  const basePath = path.resolve('src', 'content'); // Content folder base path

  const paramsList: { lang: string; mdxPath: string[] }[] = [];

  // Function to find .mdx files in specific folders
  function findMdxFiles(dir: string): string[][] {
    const mdxFiles: string[][] = [];
    const files = fs.readdirSync(dir, { withFileTypes: true });

    for (const file of files) {
      const filePath = path.join(dir, file.name);

      if (file.isDirectory()) {
        // Recursively search subdirectories
        mdxFiles.push(...findMdxFiles(filePath));
      } else if (file.isFile() && file.name.endsWith('.mdx')) {
        // Collect only .mdx files
        const relativePath = path.relative(basePath, filePath);
        const pathSegments = relativePath
          .split(path.sep) // Split path
          .slice(1) // Remove locale path
          .map(
            (segment, index, arr) => (index === arr.length - 1 ? path.parse(segment).name : segment), // Remove .mdx from last element
          )
          .filter(segment => segment !== 'index');

        mdxFiles.push(pathSegments);
      }
    }

    return mdxFiles;
  }

  // Search mdx files by locale
  for (const locale of documentLocales) {
    const localeDir = path.join(basePath, locale);
    if (fs.existsSync(localeDir)) {
      const mdxFiles = findMdxFiles(localeDir);

      for (const pathSegments of mdxFiles) {
        // findMdxFiles already returns only existing .mdx files
        // No need to check fs.existsSync again
        paramsList.push({
          lang: locale,
          mdxPath: pathSegments || [], // Set mdx file path
        });
      }
    }
  }

  return paramsList;
}

export async function generateMetadata(props: {
  params: Promise<{ lang: string; mdxPath: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const mdxPath = params.mdxPath || [];
  const lang = params.lang || 'en';
  const { metadata } = await importPage(mdxPath, lang);

  // Generate canonical URL
  const canonicalUrl = await getCanonicalUrl(params);

  // 문서와 공유 미리보기에 같은 설명을 사용합니다.
  const ogMetadata = buildOgMetadata(metadata, mdxPath, lang);

  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      canonical: canonicalUrl,
      languages: await getDocumentLanguages(mdxPath, lang),
    },
    ...ogMetadata,
  };
}

const Wrapper = getMDXComponents().wrapper;

export default async function Page(props: {
  params: Promise<{ lang: string; mdxPath: string[] }>;
}) {
  const params = await props.params;
  const result = await importPage(params.mdxPath, params.lang || 'en');
  const { default: MDXContent, toc, metadata } = result;
  return (
    <Wrapper toc={toc} metadata={metadata}>
      <MDXContent {...props} params={params} />
    </Wrapper>
  );
}
