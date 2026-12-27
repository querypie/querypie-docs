## 1. 구현 및 검증

- [x] 세 언어 홈의 기능 링크 12개와 설치 경로를 수정하고 실제 MDX를 검사합니다.
- [x] 문서별 설명, 자기 참조 및 상호 번역 링크, 미번역·미공개 예외를 `generateMetadata`에서 검증합니다.
- [x] 운영 환경의 정적 자산 예외와 나머지 경로의 기존 차단을 `robots.txt` 응답에서 검증합니다.
- [x] `npm run test:run -- --maxWorkers=1 src scripts` 및 `git diff --cached --check`로 구현과 계약을 대조합니다.

## 2. 배포 후 확인

- [ ] 제품 사이트와 문서 사이트 배포 후 세 언어에서 각 제품 링크를 클릭해 해당 제목이 보이는지 확인합니다. Search Console 실시간 URL 검사로 렌더링 자산을 확인합니다.
- [ ] 검증과 승인 후 `platform-docs-site-routing`에 반영하고 변경 기록을 보관합니다.
