## Why

문서 홈의 제품 링크가 이전 주소를 거치고 설치 안내는 문서의 언어를 잃을 수 있습니다. 검색 결과에서는 문서별 내용과 대응하는 번역본을 구분하기 어렵습니다.

## What Changes

- 언어별 홈은 해당 언어의 ACP 기능 섹션과 Community Edition 설치 문서를 직접 연결합니다.
- MDX의 명시적 설명을 우선하고 없으면 해당 문서에서 설명을 추출합니다. 공개된 번역본끼리만 각자의 canonical URL을 연결합니다.
- 운영 환경에서 `/_next/static/`의 렌더링 자산만 기존 차단 대상에서 제외합니다.

## Capabilities

### Modified Capabilities

`platform-docs-site-routing`의 메타데이터와 크롤링 범위를 보완합니다. 기존 canonical 및 리디렉션 규칙은 유지합니다.

#### Scenario: 번역이 일부만 있는 문서

- GIVEN 같은 문서의 한국어와 영어 MDX만 공개되어 있습니다.
- WHEN 각 페이지의 메타데이터를 생성합니다.
- THEN 양쪽 모두 자기 자신과 상대 언어만 `hreflang`으로 연결해야 합니다(SHALL).
- AND 번역이 없거나 공개 전인 문서에 다른 언어의 대체 URL을 추정해서는 안 됩니다(SHALL NOT).

## Impact

`src/content/{en,ja,ko}`의 홈·Overview·동일한 도입부가 있는 Databricks 예제, `src/app/[lang]/[[...mdxPath]]`, `src/lib`의 MDX 처리 및 `src/app/robots.txt`에 적용합니다. 제품 정책과 비운영 환경의 크롤링 차단은 변경하지 않습니다.
