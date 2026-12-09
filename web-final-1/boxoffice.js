async function loadBoxOffice() {
  const list = document.getElementById("boxoffice");

  document.getElementById("boxofficeDate").textContent =
    "집계 기준일: " +
    yesterday().replace(
      /(\d{4})(\d{2})(\d{2})/,
      "$1년 $2월 $3일"
    );

  setState(
    list,
    "loading",
    "어제 박스오피스 자료를 불러오고 있습니다."
  );

  try {
    const data = await fetchJSON(
      kobisUrl("boxoffice/searchDailyBoxOfficeList", {
        targetDt: yesterday()
      })
    );

    const movies =
      data.boxOfficeResult &&
      data.boxOfficeResult.dailyBoxOfficeList
        ? data.boxOfficeResult.dailyBoxOfficeList
        : [];

    if (movies.length === 0) {
      setState(list, "empty", "어제 박스오피스 자료가 없습니다.");
      return;
    }

    setState(
      list,
      "loading",
      "순위 정보를 정리하고 TMDB에서 포스터를 찾고 있습니다."
    );

    const enriched = [];

    for (const movie of movies) {
      const poster = await findTmdbPoster(movie);
      enriched.push({
        ...movie,
        posterPath: poster
      });
    }

    setState(list, "done", "");
    renderBoxOffice(enriched);
  } catch (err) {
    setState(
      list,
      "error",
      "박스오피스를 불러오지 못했습니다. " + err.message
    );
  }
}

async function findTmdbPoster(kobisMovie) {
  if (isSampleMode("tmdb")) {
    return null;
  }

  try {
    const year = String(kobisMovie.openDt || "").slice(0, 4);

    const params = {
      query: kobisMovie.movieNm,
      include_adult: false
    };

    if (/^\d{4}$/.test(year)) {
      params.year = year;
    }

    const data = await fetchJSON(
      tmdbUrl("search/movie", params)
    );

    const results = Array.isArray(data.results)
      ? data.results
      : [];

    const normalizedName = normalizeTitle(kobisMovie.movieNm);

    const exact = results.find(item =>
      normalizeTitle(item.title) === normalizedName &&
      item.poster_path
    );

    if (exact) {
      return exact.poster_path;
    }

    return null;
  } catch (err) {
    return null;
  }
}

function normalizeTitle(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, "");
}

function renderBoxOffice(movies) {
  const list = document.getElementById("boxoffice");

  list.innerHTML = movies.map(movie => {
    const title = escapeHTML(movie.movieNm || "제목 없음");

    const initial = escapeHTML(
      (movie.movieNm || "영화").slice(0, 1)
    );

    const poster = movie.posterPath
      ? `<img class="bo-poster-image" src="${posterUrl(movie.posterPath, "w185")}" alt="${title} 포스터" loading="lazy">`
      : `<div class="bo-poster-fallback"><span>${initial}</span><small>NO POSTER</small></div>`;

    return `
      <li class="bo-item">
        <span class="bo-rank">${escapeHTML(movie.rank)}</span>
        <div class="bo-poster">${poster}</div>
        <div class="bo-info">
          <h2>${title}</h2>
          <p>개봉일 ${escapeHTML(String(movie.openDt || "").trim() || "정보 없음")}</p>
          <p>누적 관객 ${formatNumber(movie.audiAcc)}명 · 어제 ${formatNumber(movie.audiCnt)}명</p>
          <p class="bo-change">순위 변동 ${changeText(movie)}</p>
        </div>
      </li>
    `;
  }).join("");
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("ko-KR");
}

function changeText(movie) {
  if (movie.rankOldAndNew === "NEW") {
    return "NEW 진입";
  }

  const amount = Number(movie.rankInten || 0);

  if (amount > 0) {
    return "▲ " + amount + "계단 상승";
  }

  if (amount < 0) {
    return "▼ " + Math.abs(amount) + "계단 하락";
  }

  return "변동 없음";
}

loadBoxOffice();