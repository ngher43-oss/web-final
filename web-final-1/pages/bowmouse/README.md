# 무비앤북 - 도서 검색 페이지

영화와 관련된 도서를 검색하고 도서 정보를 확인할 수 있는 플러스원 페이지입니다.

## 제작자
- GitHub: bowmouse

## 사용 API

| 항목 | 내용 |
|---|---|
| API 이름 | Kakao 도서 검색 API |
| 제공 업체 | Kakao Developers |
| 대표 요청 주소 | https://dapi.kakao.com/v3/search/book |
| API 키 이름 | KAKAO_REST_API_KEY |
| 발급 사이트 | https://developers.kakao.com/ |

## 사용 방법
1. 페이지에서 검색어를 입력합니다.
2. Kakao 도서 검색 API를 통해 검색 결과를 가져옵니다.
3. 검색된 도서 정보를 화면에 표시합니다.

## 병합 후 설정
이 페이지를 프로젝트에 추가한 경우 config.js의 PAGES 설정에 해당 페이지를 등록해야 합니다.

## 출처
- Kakao Developers: https://developers.kakao.com/
- Kakao 도서 검색 API 문서: https://developers.kakao.com/docs/latest/ko/daum-search/dev-guide#search-book