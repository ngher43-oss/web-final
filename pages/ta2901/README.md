# Mood Movie Finder
- 한 줄 소개 : 오늘의 기분(여러 개 선택 가능)을 고르면 TMDB에서 어울리는 장르의 인기 영화를 찾고, 영화마다 OMDb로 IMDb, 로튼 토마토, 메타크리틱 평점을 함께 보여 줍니다. 검색창에 어떤 언어로든 입력하면 영어로 번역해 영화 제목, 줄거리, 장르, 키워드와 비교해 가장 잘 맞는 영화를 보여 줍니다. 영화 카드를 누르면 감독, 출연진, 전체 줄거리, 수상 내역, 예고편 링크 등 자세한 정보를 볼 수 있습니다(볼 영화를 고르기 어려운 사람에게).
- 만든 사람 : ta2901

## 쓰는 API
| API 이름 | 제공기관 | 대표 요청 주소(키 자리는 KEY) | 키 이름 | 발급처와 승인 시간 |
|---|---|---|---|---|
| OMDb API | OMDb(Brian Fritz) | https://www.omdbapi.com/?apikey=KEY&t=Inception&y=2010&type=movie , https://www.omdbapi.com/?apikey=KEY&i=tt1375666&plot=full | OMDB_KEY | https://www.omdbapi.com/apikey.aspx (FREE, 하루 1,000회), 이메일 인증 즉시 |
| MyMemory Translation API(키 없음) | Translated srl | https://api.mymemory.translated.net/get?q=무서운%20영화&langpair=autodetect\|en | (없음) | 키 없이 사용, 무료 하루 5,000자 |
| TMDB API | The Movie Database | https://api.themoviedb.org/3/discover/movie?api_key=KEY&with_genres=35\|10751&sort_by=popularity.desc , https://api.themoviedb.org/3/movie/27205?api_key=KEY&append_to_response=credits,videos | TMDB_KEY | https://www.themoviedb.org/settings/api , 신청 즉시 |

## 가져가는 법(받는 사람이 할 일)
1. 이 PR의 Files changed를 확인하고 리뷰 코멘트를 남긴 뒤 Merge합니다.
2. 내 config.js의 PAGES에 한 줄을 더합니다:<br>{ id: "ta2901", name: "Mood Movie Finder" },
3. 키는 이 폴더의 keys.js(만든 사람의 키)에 있어 따로 할 일이 없습니다.

## 출처
- OMDb API(https://www.omdbapi.com), 데이터 라이선스 CC BY-NC 4.0, 비상업적 교육용으로 사용
- 검색어 번역: MyMemory Translation API(https://mymemory.translated.net), 키 없이 무료 사용
- 평점 출처: IMDb, Rotten Tomatoes, Metacritic(OMDb 응답의 Ratings)
- 영화 목록과 포스터: TMDB(https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
