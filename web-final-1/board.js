let currentMovies = [];
let currentQuery = "";

const boardElement = document.getElementById("board");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("q");
const sortSelect = document.getElementById("sort");
const likedOnlyCheck = document.getElementById("likedOnly");
const countElement = document.getElementById("count");
const likeCountElement = document.getElementById("likeCount");

async function loadNowPlaying() {
  currentQuery = "";
  searchInput.value = "";
  setState(boardElement, "loading", "현재 상영 중인 영화를 불러오고 있습니다.");

  try {
    const data = await fetchJSON(
      tmdbUrl("movie/now_playing", {
        region: "KR",
        page: 1
      })
    );

    currentMovies = (data.results || []).map(toMovie);
    renderBoard();
  } catch (err) {
    setState(
      boardElement,
      "error",
      "영화 목록을 불러오지 못했습니다. " + err.message
    );
  }
}

async function searchMovies(keyword) {
  const query = keyword.trim();

  if (query === "") {
    await loadNowPlaying();
    return;
  }

  currentQuery = query;
  setState(
    boardElement,
    "loading",
    "'" + query + "' 검색 결과를 불러오고 있습니다."
  );

  try {
    const data = await fetchJSON(
      tmdbUrl("search/movie", {
        query: query,
        region: "KR",
        page: 1,
        include_adult: false
      })
    );

    currentMovies = (data.results || []).map(toMovie);
    renderBoard();
  } catch (err) {
    setState(
      boardElement,
      "error",
      "영화 검색에 실패했습니다. " + err.message
    );
  }
}

function getSortedMovies(list) {
  const result = [...list];
  const sortType = sortSelect.value;

  if (sortType === "rating") {
    result.sort((a, b) => b.rating - a.rating);
  } else if (sortType === "title") {
    result.sort((a, b) => a.title.localeCompare(b.title, "ko"));
  } else {
    result.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );
  }

  return result;
}

function renderBoard() {
  const likedIds = loadLiked().map(Number);
  let list = getSortedMovies(currentMovies);

  if (likedOnlyCheck.checked) {
    list = list.filter(movie =>
      likedIds.includes(Number(movie.id))
    );
  }

  countElement.textContent = "영화 " + list.length + "편";
  likeCountElement.textContent = String(likedIds.length);

  if (list.length === 0) {
    boardElement.innerHTML = "";

    const message = likedOnlyCheck.checked
      ? "찜한 영화가 없습니다. 영화 카드의 ♡ 버튼을 눌러 보관해 보세요."
      : currentQuery
        ? "검색 결과가 없습니다. 다른 제목으로 검색해 보세요."
        : "표시할 영화가 없습니다.";

    setState(boardElement, "empty", message);
    return;
  }

  setState(boardElement, "done", "");
  boardElement.innerHTML = list.map(renderMovieCard).join("");
}

function renderMovieCard(movie) {
  const liked = loadLiked()
    .map(Number)
    .includes(Number(movie.id));

  const title = escapeHTML(movie.title || "제목 없음");

  const poster = movie.poster
    ? `<img class="poster" src="${posterUrl(movie.poster, "w342")}" alt="${title} 포스터" loading="lazy">`
    : `<div class="poster-fallback"><span>${escapeHTML((movie.title || "영화").slice(0, 1))}</span><small>NO POSTER</small></div>`;

  const rating = Number(movie.rating) > 0
    ? Number(movie.rating).toFixed(1)
    : "평점 없음";

  const year = movie.year || "개봉일 미정";

  const overview = movie.overview
    ? escapeHTML(movie.overview)
    : "등록된 줄거리 정보가 없습니다.";

  return `
    <article class="movie-card">
      <a class="movie-link" href="detail.html?id=${encodeURIComponent(movie.id)}" aria-label="${title} 상세 정보 보기">
        <div class="poster-wrap">
          ${poster}
          <span class="rating-badge">★ ${escapeHTML(rating)}</span>
        </div>
        <div class="movie-copy">
          <p class="movie-year">${escapeHTML(year)}</p>
          <h2>${title}</h2>
          <p class="movie-overview">${overview}</p>
        </div>
      </a>

      <button
        class="like-button ${liked ? "is-liked" : ""}"
        type="button"
        data-like-id="${Number(movie.id)}"
        aria-pressed="${liked}"
        aria-label="${title} ${liked ? "찜 취소" : "찜하기"}"
      >
        ${liked ? "♥ 찜함" : "♡ 찜하기"}
      </button>
    </article>
  `;
}

function toggleLiked(movieId) {
  const id = Number(movieId);
  const liked = loadLiked().map(Number);
  const index = liked.indexOf(id);

  if (index >= 0) {
    liked.splice(index, 1);
  } else {
    liked.push(id);
  }

  saveLiked(liked);
  renderBoard();
}

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  searchMovies(searchInput.value);
});

document.getElementById("resetSearch").addEventListener(
  "click",
  loadNowPlaying
);

sortSelect.addEventListener("change", renderBoard);
likedOnlyCheck.addEventListener("change", renderBoard);

document.getElementById("clearLiked").addEventListener(
  "click",
  function () {
    const liked = loadLiked();

    if (liked.length === 0) {
      setState(boardElement, "empty", "삭제할 찜 목록이 없습니다.");
      return;
    }

    saveLiked([]);
    likedOnlyCheck.checked = false;
    renderBoard();
    setState(boardElement, "done", "");
  }
);

boardElement.addEventListener("click", function (event) {
  const button = event.target.closest("[data-like-id]");

  if (!button) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  toggleLiked(button.dataset.likeId);
});

loadNowPlaying();