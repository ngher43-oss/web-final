/* 페이지: 플러스원(pages/ta2901/index.html)   만든 사람: Ta2901
   맡은 기능: 플러스원 페이지(쓰는 API: OMDb API, OMDB_KEY / TMDB, TMDB_KEY)
   수업 밖 문법: <dialog>의 showModal(), close()(index.html의 detail-dialog 위 출처 주석)
   생성형 AI 사용 기록: 있음 / 내 사이트 README.md의 생성형 AI 사용 내역 참고 */

const movieList = document.getElementById("movie-list");
const resultTitle = document.getElementById("result-title");

// mood ⇒ TMDB genre ids
const moodGenres = {
  happy: [35, 10751],
  sad: [18, 10749],
  thrilled: [53, 9648, 27],
  relaxed: [18, 35],
  adventure: [12, 14, 878],
  romantic: [10749, 35]
};

// mood ⇒ words a user may type in the search bar (English, Korean, Vietnamese)
const moodKeywords = {
  happy: ["happy", "joy", "fun", "funny", "comedy", "cheerful", "행복", "기쁨", "웃긴", "코미디", "vui", "hài"],
  sad: ["sad", "emotional", "cry", "drama", "touching", "슬픔", "슬픈", "감성", "드라마", "buồn", "cảm động"],
  thrilled: ["thrilled", "thriller", "scary", "horror", "mystery", "tense", "스릴", "무서운", "공포", "미스터리", "sợ", "kinh dị", "hồi hộp"],
  relaxed: ["relaxed", "relax", "calm", "chill", "healing", "cozy", "힐링", "편안", "thư giãn", "nhẹ nhàng"],
  adventure: ["adventure", "adventurous", "fantasy", "sci-fi", "space", "모험", "판타지", "phiêu lưu", "giả tưởng"],
  romantic: ["romantic", "romance", "love", "date", "로맨스", "사랑", "lãng mạn", "tình yêu"]
};

let selectedMoods = [];
let searchCount = 0;   // grows with every search; an older search that finishes late does not draw over a newer one

// omdbUrl : params object ⇒ OMDb request URL with the key (values wrapped with encodeURIComponent)
function omdbUrl(params) {
  let url = "https://www.omdbapi.com/?apikey=" + encodeURIComponent(getKey("OMDB_KEY"));
  for (const name in params) {
    url += "&" + name + "=" + encodeURIComponent(params[name]);
  }
  return url;
}

// loadRatings : one TMDB movie ⇒ OMDb Ratings array (IMDb, Rotten Tomatoes, Metacritic). [] if not found or failed
async function loadRatings(movie) {
  const params = { t: movie.title, type: "movie" };
  if (movie.release_date) {
    params.y = movie.release_date.substring(0, 4);
  }
  try {
    const m = await fetchJSON(omdbUrl(params));
    if (m.Response === "False") {
      return [];
    }
    return m.Ratings || [];
  } catch (err) {
    return [];                         // one failed rating should not break the whole list
  }
}

// cardHTML : TMDB movie, OMDb ratings ⇒ HTML of one card (all outside data escaped)
function cardHTML(movie, ratings) {
  let poster = `<div class="no-poster">No Poster</div>`;
  if (movie.poster_path) {
    poster = `<img src="${escapeHTML(posterUrl(movie.poster_path, "w500"))}" alt="${escapeHTML(movie.title)} poster">`;
  }
  let year = "Unknown year";
  if (movie.release_date) {
    year = movie.release_date.substring(0, 4);
  }
  let ratingItems = "";
  for (const r of ratings) {
    ratingItems += `<li><span>${escapeHTML(r.Source)}</span> <strong>${escapeHTML(r.Value)}</strong></li>`;
  }
  if (ratingItems === "") {
    ratingItems = "<li>No OMDb ratings found</li>";
  }
  return `
    <article class="movie-card" data-id="${escapeHTML(movie.id)}" tabindex="0" role="button" aria-label="More about ${escapeHTML(movie.title)}">
      ${poster}
      <div class="movie-info">
        <span class="tag">TMDB ⭐ ${escapeHTML(Number(movie.vote_average).toFixed(1))}</span>
        <h3>${escapeHTML(movie.title)}</h3>
        <p>${escapeHTML(year)}</p>
        <ul class="ratings">${ratingItems}</ul>
        <p>${escapeHTML(movie.overview || "No description available.")}</p>
        <p class="more-hint">Click for more details ›</p>
      </div>
    </article>`;
}

// ===== Movie detail (opens when a card is clicked) =====

const detailDialog = document.getElementById("detail-dialog");
const detailBody = document.getElementById("detail-body");
let detailCount = 0;   // same idea as searchCount: only the last clicked movie is drawn

// known : OMDb value ⇒ true if it has real content (OMDb writes "N/A" when it has nothing)
function known(v) {
  return Boolean(v) && v !== "N/A";
}

// factRow : label, value ⇒ one <dt><dd> pair (empty text if the value is missing)
function factRow(label, value) {
  if (!known(value)) {
    return "";
  }
  return `<dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd>`;
}

// detailHTML : TMDB movie detail (with credits, videos), OMDb movie (or null) ⇒ HTML of the detail view
function detailHTML(m, o) {
  if (o === null) {
    o = {};
  }
  let year = "";
  if (m.release_date) {
    year = " (" + m.release_date.substring(0, 4) + ")";
  }

  let backdrop = "";
  if (m.backdrop_path) {
    backdrop = `<img class="detail-backdrop" src="${escapeHTML(posterUrl(m.backdrop_path, "w780"))}" alt="">`;
  }
  let poster = `<div class="no-poster detail-poster">No Poster</div>`;
  if (m.poster_path) {
    poster = `<img class="detail-poster" src="${escapeHTML(posterUrl(m.poster_path, "w342"))}" alt="${escapeHTML(m.title)} poster">`;
  }
  let tagline = "";
  if (m.tagline) {
    tagline = `<p class="tagline">${escapeHTML(m.tagline)}</p>`;
  }

  // facts: TMDB first, OMDb for what TMDB does not have
  const genres = (m.genres || []).map(function (g) { return g.name; }).join(", ");
  const crew = (m.credits && m.credits.crew) || [];
  let director = o.Director;
  if (!known(director)) {
    director = crew.filter(function (c) { return c.job === "Director"; }).map(function (c) { return c.name; }).join(", ");
  }
  let runtime = "";
  if (m.runtime) {
    runtime = m.runtime + " min";
  }
  const facts = factRow("Released", m.release_date) + factRow("Runtime", runtime) + factRow("Genres", genres) +
    factRow("Rated", o.Rated) + factRow("Director", director) + factRow("Writer", o.Writer) +
    factRow("Language", o.Language) + factRow("Country", o.Country) + factRow("Box office", o.BoxOffice);

  // ratings: TMDB + IMDb, Rotten Tomatoes, Metacritic
  let ratings = `<li><span>TMDB</span> <strong>${escapeHTML(Number(m.vote_average).toFixed(1))}/10 (${escapeHTML(m.vote_count)} votes)</strong></li>`;
  for (const r of o.Ratings || []) {
    ratings += `<li><span>${escapeHTML(r.Source)}</span> <strong>${escapeHTML(r.Value)}</strong></li>`;
  }

  let plot = m.overview || "No description available.";
  if (known(o.Plot)) {
    plot = o.Plot;                     // OMDb full plot is usually longer
  }
  let awards = "";
  if (known(o.Awards)) {
    awards = `<p class="awards">🏆 ${escapeHTML(o.Awards)}</p>`;
  }

  // cast: first 8 actors with their role
  let cast = "";
  const actors = ((m.credits && m.credits.cast) || []).slice(0, 8);
  for (const a of actors) {
    let photo = `<div class="cast-photo no-photo">${escapeHTML((a.name || "?")[0])}</div>`;
    if (a.profile_path) {
      photo = `<img class="cast-photo" src="${escapeHTML(posterUrl(a.profile_path, "w185"))}" alt="${escapeHTML(a.name)}">`;
    }
    cast += `<li>${photo}<strong>${escapeHTML(a.name)}</strong><span>${escapeHTML(a.character || "")}</span></li>`;
  }
  if (cast !== "") {
    cast = `<h3>Cast</h3><ul class="cast-list">${cast}</ul>`;
  }

  // links: YouTube trailer (TMDB videos) and IMDb page
  let links = "";
  const videos = (m.videos && m.videos.results) || [];
  const trailer = videos.find(function (v) { return v.site === "YouTube" && v.type === "Trailer"; });
  if (trailer) {
    links += `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}" target="_blank" rel="noopener">▶ Watch trailer</a>`;
  }
  if (m.imdb_id) {
    links += `<a href="https://www.imdb.com/title/${encodeURIComponent(m.imdb_id)}/" target="_blank" rel="noopener">IMDb page</a>`;
  }
  if (links !== "") {
    links = `<p class="detail-links">${links}</p>`;
  }

  return `
    ${backdrop}
    <div class="detail-main">
      ${poster}
      <div class="detail-info">
        <h2 id="detail-title">${escapeHTML(m.title)}${escapeHTML(year)}</h2>
        ${tagline}
        <ul class="ratings">${ratings}</ul>
        <dl class="facts">${facts}</dl>
      </div>
    </div>
    <h3>Story</h3>
    <p>${escapeHTML(plot)}</p>
    ${awards}
    ${cast}
    ${links}`;
}

// openDetail : TMDB movie id ⇒ opens the detail window and fills it (TMDB detail + credits + videos, then OMDb full info)
async function openDetail(id) {
  const myDetail = ++detailCount;
  detailBody.innerHTML = "";
  if (!detailDialog.open) {
    detailDialog.showModal();
  }
  setState(detailBody, "loading", "Loading movie details...");
  try {
    const m = await fetchJSON(tmdbUrl("movie/" + id, { language: "en-US", append_to_response: "credits,videos" }));
    let o = null;
    if (m.imdb_id) {
      try {
        const r = await fetchJSON(omdbUrl({ i: m.imdb_id, plot: "full" }));
        if (r.Response !== "False") {
          o = r;
        }
      } catch (err) {
        o = null;                      // without OMDb we still show the TMDB part
      }
    }
    if (myDetail !== detailCount) {
      return;
    }
    setState(detailBody, "done", "");
    detailBody.innerHTML = detailHTML(m, o);
    detailDialog.scrollTop = 0;
  } catch (err) {
    if (myDetail === detailCount) {
      setState(detailBody, "error", "Unable to load details (" + err.message + ")");
    }
  }
}

// genreIdsOf : moods ⇒ TMDB genre ids of all those moods, without duplicates
function genreIdsOf(moods) {
  const ids = [];
  for (const mood of moods) {
    for (const g of moodGenres[mood]) {
      if (!ids.includes(g)) {
        ids.push(g);
      }
    }
  }
  return ids;
}

// showMovies : TMDB movies, empty message, search number ⇒ OMDb ratings for each, then cards in the list (or "empty" if none)
async function showMovies(movies, emptyMessage, mySearch) {
  if (movies.length === 0) {
    setState(movieList, "empty", emptyMessage);
    return;
  }
  setState(movieList, "loading", "Loading IMDb, Rotten Tomatoes and Metacritic ratings...");
  const allRatings = await Promise.all(movies.map(loadRatings));
  if (mySearch !== searchCount) {
    return;                            // a newer search started meanwhile
  }
  setState(movieList, "done", "");
  let html = "";
  for (let i = 0; i < movies.length; i++) {
    html += cardHTML(movies[i], allRatings[i]);
  }
  movieList.innerHTML = html;
}

// keysReady : none ⇒ true if both keys exist (otherwise shows the error and returns false)
function keysReady() {
  if (getKey("TMDB_KEY") === "" || getKey("OMDB_KEY") === "") {
    setState(movieList, "error", "이 폴더의 keys.js에 TMDB_KEY 또는 OMDB_KEY가 없습니다");
    return false;
  }
  return true;
}

// findMovies : selected moods ⇒ TMDB discover (genres) + OMDb ratings for each movie, drawn as cards
async function findMovies() {
  const mySearch = ++searchCount;
  movieList.innerHTML = "";
  if (selectedMoods.length === 0) {
    resultTitle.hidden = true;
    setState(movieList, "empty", "Please choose at least one mood.");
    return;
  }
  if (!keysReady()) {
    return;
  }
  resultTitle.textContent = "Movies for your " + selectedMoods.join(" + ") + " mood";
  resultTitle.hidden = false;
  setState(movieList, "loading", "Finding movies for you...");
  try {
    // "|" means OR in TMDB ("," would mean AND)
    const data = await fetchJSON(tmdbUrl("discover/movie", {
      language: "en-US",
      with_genres: genreIdsOf(selectedMoods).join("|"),
      sort_by: "popularity.desc",
      "vote_count.gte": 50,
      page: 1
    }));
    if (mySearch !== searchCount) {
      return;
    }
    await showMovies((data.results || []).slice(0, 9), "No movies found for this mood.", mySearch);
  } catch (err) {
    if (mySearch === searchCount) {
      setState(movieList, "error", "Unable to load movies (" + err.message + ")");
    }
  }
}

// ===== Search bar: any language ⇒ English ⇒ compare with movie data ⇒ best matches =====

// words that say nothing about the movie itself (left out when comparing)
const stopWords = ["the", "and", "for", "with", "about", "movie", "movies", "film", "films", "want", "watch",
  "something", "some", "that", "this", "feel", "like", "good", "best", "recommend", "please", "show", "find", "you", "are"];

let genreNames = null;   // TMDB genre id ⇒ English name in lower case (loaded once)

// translateToEnglish : any text ⇒ { text: English text, lang: detected language }. English input is used as it is
// MyMemory Translation API (no key): https://mymemory.translated.net/doc/spec.php
async function translateToEnglish(text) {
  if (/^[\x00-\x7F]*$/.test(text)) {
    return { text: text, lang: "en" };
  }
  const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) +
    "&langpair=" + encodeURIComponent("autodetect|en");
  const data = await fetchJSON(url);
  if (Number(data.responseStatus) !== 200 || !data.responseData) {
    throw new Error("translation failed: " + (data.responseDetails || data.responseStatus));
  }
  // the translation may contain HTML entities like &#39; ⇒ turn them back into plain characters
  const plain = new DOMParser().parseFromString(data.responseData.translatedText, "text/html").documentElement.textContent;
  return { text: plain, lang: data.responseData.detectedLanguage || "?" };
}

// queryWords : English text ⇒ meaningful lower-case words (3+ letters, no stop words)
function queryWords(text) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) {
    return w.length >= 3 && !stopWords.includes(w);
  });
}

// loadGenreNames : none ⇒ fills genreNames once (e.g. 27 ⇒ "horror")
async function loadGenreNames() {
  if (genreNames !== null) {
    return;
  }
  const data = await fetchJSON(tmdbUrl("genre/movie/list", { language: "en-US" }));
  genreNames = {};
  for (const g of data.genres || []) {
    genreNames[g.id] = g.name.toLowerCase();
  }
}

// collectCandidates : English text, words, moods ⇒ { movies: Map(id ⇒ movie), keywordIds: Set of movie ids found by keyword }
// 1) title search, 2) TMDB keywords made from the words (e.g. "zombie", "space"), 3) genres of matched moods
async function collectCandidates(english, words, moods) {
  const movies = new Map();
  const keywordIds = new Set();
  function add(list, fromKeyword) {
    for (const m of list || []) {
      movies.set(m.id, m);
      if (fromKeyword) {
        keywordIds.add(m.id);
      }
    }
  }

  const titleReq = fetchJSON(tmdbUrl("search/movie", { language: "en-US", query: english }));
  const keywordReqs = words.slice(0, 3).map(function (w) {
    return fetchJSON(tmdbUrl("search/keyword", { query: w }));
  });
  let moodReq = null;
  if (moods.length > 0) {
    moodReq = fetchJSON(tmdbUrl("discover/movie", {
      language: "en-US", with_genres: genreIdsOf(moods).join("|"), sort_by: "popularity.desc", "vote_count.gte": 50
    }));
  }

  add((await titleReq).results, false);
  if (moodReq) {
    add((await moodReq).results, false);
  }

  // keyword ids: the keyword whose name is exactly the word, otherwise the first one TMDB found
  const keywordList = [];
  const keywordResults = await Promise.all(keywordReqs);
  for (let i = 0; i < keywordResults.length; i++) {
    const found = keywordResults[i].results || [];
    const exact = found.find(function (k) { return k.name.toLowerCase() === words[i]; });
    const pick = exact || found[0];
    if (pick) {
      keywordList.push(pick.id);
    }
  }
  if (keywordList.length > 0) {
    const data = await fetchJSON(tmdbUrl("discover/movie", {
      language: "en-US", with_keywords: keywordList.join("|"), sort_by: "popularity.desc", "vote_count.gte": 20
    }));
    add(data.results, true);
  }
  return { movies: movies, keywordIds: keywordIds };
}

// scoreMovie : one movie and the search ⇒ how well it matches (bigger is better)
// title 6, genre 4, keyword 4, mood genre 3, overview 2 per word; exact title 20; well-known movies get up to about +4
function scoreMovie(movie, english, words, moods, keywordIds) {
  const title = (movie.title || "").toLowerCase();
  const overview = (movie.overview || "").toLowerCase();
  const ids = movie.genre_ids || [];
  const genres = ids.map(function (id) { return genreNames[id] || ""; });
  let score = 0;
  if (title === english.toLowerCase().trim()) {
    score += 20;
  }
  for (const w of words) {
    if (title.includes(w)) {
      score += 6;
    }
    if (genres.some(function (g) { return g.includes(w); })) {
      score += 4;
    }
    if (overview.includes(w)) {
      score += 2;
    }
  }
  const moodIds = genreIdsOf(moods);
  for (const id of ids) {
    if (moodIds.includes(id)) {
      score += 3;
    }
  }
  if (keywordIds.has(movie.id)) {
    score += 4;
  }
  score += Math.log10((movie.vote_count || 0) + 1);   // 10 votes ⇒ +1, 1,000 ⇒ +3, 10,000 ⇒ +4
  return score;
}

// searchByText : typed text (any language) ⇒ translated, compared with movie data, best 9 drawn as cards
async function searchByText(text) {
  const mySearch = ++searchCount;
  movieList.innerHTML = "";
  if (!keysReady()) {
    return;
  }
  resultTitle.hidden = true;
  setState(movieList, "loading", "Translating \"" + text + "\"...");
  try {
    const tr = await translateToEnglish(text);
    if (mySearch !== searchCount) {
      return;
    }
    const english = tr.text;
    const words = queryWords(english);
    const moods = matchMoods(text + " " + english);
    moodCards.forEach(function (card) {
      setMood(card, moods.includes(card.dataset.mood));
    });

    let title = "Results for \"" + english + "\"";
    if (tr.lang !== "en") {
      title += " (translated from \"" + text + "\")";
    }
    resultTitle.textContent = title;   // textContent: no HTML, so no escape needed
    resultTitle.hidden = false;

    setState(movieList, "loading", "Comparing \"" + english + "\" with movie data...");
    await loadGenreNames();
    const found = await collectCandidates(english, words, moods);
    if (mySearch !== searchCount) {
      return;
    }
    const ranked = [];
    for (const m of found.movies.values()) {
      if ((m.vote_count || 0) < 30) {
        continue;                       // too few votes: unknown or unreleased movie (and no OMDb ratings)
      }
      const bonus = Math.log10(m.vote_count + 1);
      const score = scoreMovie(m, english, words, moods, found.keywordIds);
      if (score - bonus > 0) {          // only the popularity bonus = nothing matched
        ranked.push({ movie: m, score: score });
      }
    }
    ranked.sort(function (a, b) { return b.score - a.score; });
    const best = ranked.slice(0, 9).map(function (r) { return r.movie; });
    await showMovies(best, "No movies match \"" + english + "\". Try other words, e.g. happy, scary, space, love.", mySearch);
  } catch (err) {
    if (mySearch === searchCount) {
      setState(movieList, "error", "Unable to search (" + err.message + ")");
    }
  }
}

// setMood : mood card, true/false ⇒ select or unselect that mood (list and card look stay in sync)
function setMood(card, on) {
  const mood = card.dataset.mood;
  selectedMoods = selectedMoods.filter(function (item) { return item !== mood; });
  if (on) {
    selectedMoods.push(mood);
  }
  card.classList.toggle("selected", on);
  card.setAttribute("aria-pressed", String(on));
}

// matchMoods : typed text ⇒ moods whose keywords appear in it (e.g. "happy love" ⇒ ["happy", "romantic"])
function matchMoods(text) {
  const q = text.trim().toLowerCase();
  const found = [];
  for (const mood in moodKeywords) {
    for (const word of moodKeywords[mood]) {
      if (q.includes(word)) {
        found.push(mood);
        break;
      }
    }
  }
  return found;
}

// ===== Events =====
const moodCards = document.querySelectorAll(".mood");

// Mood card click ⇒ select or unselect it and search right away with the selected moods
moodCards.forEach(function (card) {
  card.addEventListener("click", function () {
    setMood(card, !selectedMoods.includes(card.dataset.mood));
    findMovies();
  });
});

// Movie card click (or Enter / Space on a focused card) ⇒ open its details
movieList.addEventListener("click", function (e) {
  const card = e.target.closest(".movie-card");
  if (card) {
    openDetail(card.dataset.id);
  }
});
movieList.addEventListener("keydown", function (e) {
  const card = e.target.closest(".movie-card");
  if (card && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    openDetail(card.dataset.id);
  }
});

// Detail window: close button, click on the dark area outside, or Esc (built into <dialog>)
document.getElementById("detail-close").addEventListener("click", function () {
  detailDialog.close();
});
detailDialog.addEventListener("click", function (e) {
  if (e.target === detailDialog) {
    detailDialog.close();
  }
});

// Search bar: Enter (or the Search button) ⇒ translate to English and find the best matching movies
document.getElementById("mood-search").addEventListener("submit", function (e) {
  e.preventDefault();
  const text = document.getElementById("mood-q").value.trim();
  if (text === "") {
    return;
  }
  searchByText(text);
});
