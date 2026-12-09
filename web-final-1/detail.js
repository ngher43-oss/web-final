async function loadDetail() {
  const detail = document.getElementById("detail");
  const id = getParam("id");

  if (!id || !/^\d+$/.test(id)) {
    setState(
      detail,
      "error",
      "영화 번호가 올바르지 않습니다. 영화 보드에서 작품을 선택해 주세요."
    );
    return;
  }

  setState(
    detail,
    "loading",
    "영화 상세 정보를 불러오고 있습니다."
  );

  try {
    const data = await fetchJSON(
      tmdbUrl("movie/" + id, {})
    );

    const movie = toMovie(data);
    const title = escapeHTML(movie.title || "제목 없음");

    const poster = movie.poster
      ? `<img class="detail-poster" src="${posterUrl(movie.poster, "w500")}" alt="${title} 포스터">`
      : `<div class="detail-poster poster-fallback"><span>${escapeHTML((movie.title || "영화").slice(0, 1))}</span></div>`;

    const genres =
      Array.isArray(data.genres) && data.genres.length
        ? data.genres.map(item => escapeHTML(item.name)).join(" · ")
        : "장르 정보 없음";

    const runtime = data.runtime
      ? Number(data.runtime) + "분"
      : "상영시간 정보 없음";

    const countries =
      Array.isArray(data.production_countries) &&
      data.production_countries.length
        ? data.production_countries
            .map(item => escapeHTML(item.name))
            .join(", ")
        : "제작 국가 정보 없음";

    const releaseDate = movie.date || "개봉일 미정";

    const rating = Number(movie.rating) > 0
      ? Number(movie.rating).toFixed(1) + " / 10"
      : "평점 없음";

    const tagline = data.tagline
      ? `<p class="detail-tagline">“${escapeHTML(data.tagline)}”</p>`
      : "";

    const overview = movie.overview
      ? escapeHTML(movie.overview)
      : "등록된 줄거리 정보가 없습니다.";

    const homepage =
      data.homepage && /^https:\/\//i.test(data.homepage)
        ? `<a class="homepage-link" href="${escapeHTML(data.homepage)}" target="_blank" rel="noopener noreferrer">공식 홈페이지 열기 ↗</a>`
        : "";

    document.title = title + " | 무비앤북";

    setState(detail, "done", "");

    detail.innerHTML = `
      <div class="detail-poster-wrap">
        ${poster}
      </div>

      <div class="detail-info">
        <p class="detail-kicker">MOVIE INFORMATION</p>
        <h1>${title}</h1>

        ${tagline}

        <div class="detail-rating">
          ★ ${escapeHTML(rating)}
        </div>

        <p class="detail-overview">${overview}</p>

        <dl class="detail-facts">
          <div>
            <dt>개봉일</dt>
            <dd>${escapeHTML(releaseDate)}</dd>
          </div>

          <div>
            <dt>장르</dt>
            <dd>${genres}</dd>
          </div>

          <div>
            <dt>상영시간</dt>
            <dd>${escapeHTML(runtime)}</dd>
          </div>

          <div>
            <dt>제작 국가</dt>
            <dd>${countries}</dd>
          </div>

          <div>
            <dt>관람 투표 수</dt>
            <dd>${Number(data.vote_count || 0).toLocaleString("ko-KR")}회</dd>
          </div>
        </dl>

        ${homepage}
      </div>
    `;
  } catch (err) {
    setState(
      detail,
      "error",
      "상세 정보를 불러오지 못했습니다. " + err.message
    );
  }
}

loadDetail();