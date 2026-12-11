# 나만의 음악 여행
- 한 줄 소개 : 대한민국 인기 음악을 발견하고 나만의 플레이리스트를 만드는 웹사이트
- 만든 사람 : ngher43-oss

## 메뉴
| 메뉴 | 기능 |
|---|---|
| 보드 | 사이트 소개와 음악 여행 시작점 |
| 박스오피스 | Apple Music 대한민국 인기곡 차트와 노래 저장 |
| 내플러스원 | 곡/가수 검색, 미리듣기, 브라우저에 플레이리스트 저장 |
| 동료페이지 | 친구 웹사이트 주소 5개를 등록하고 방문 |

## 쓰는 API
| API 이름 | 제공기관 | 대표 요청 주소 | 키 이름 | 발급처와 승인 시간 |
|---|---|---|---|---|
| Apple Music RSS Feed | Apple | `https://rss.applemarketingtools.com/api/v2/kr/music/most-played/25/songs.json` | 불필요 | 키 발급 불필요 |
| iTunes Search API | Apple | `https://itunes.apple.com/search?term=검색어&country=US&media=music&entity=song&limit=20` | 불필요 | 키 발급 불필요 |

## 가져가는 법
1. `pages/ngher43-oss/` 폴더를 프로젝트의 `pages/` 안에 둡니다.
2. `index.html`을 열거나 Pages 사이트의 `pages/ngher43-oss/` 주소로 방문합니다.
3. 이 사이트는 Apple API를 사용하며 별도 API 키가 필요하지 않습니다.

## 출처
- 차트: Apple Music RSS Feed. 음악 순위 및 링크는 Apple이 제공합니다.
- 곡 검색과 미리듣기: Apple iTunes Search API. 미리듣기 및 외부 링크는 Apple 제공 데이터를 사용합니다.
- 앨범 커버: Apple API 응답의 artwork 이미지 주소를 사용합니다.
- 즐겨찾기 및 친구 링크는 브라우저의 `localStorage`에만 저장됩니다.
