const CHART_URL = "https://rss.applemarketingtools.com/api/v2/kr/music/most-played/25/songs.json";
const SEARCH_URL = "https://itunes.apple.com/search";
const FAVORITES_KEY = "ngher43-music-favorites";
const PEERS_KEY = "ngher43-music-peers";
const PEER_SLOT_COUNT = 5;

let favorites = [];
let searchController = null;
const trackCache = new Map();

function escapeHTML(value) {
  return String(value == null ? "" : value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function setState(element, type, message) {
  element.dataset.state = type;
  element.textContent = message;
}

async function fetchJSON(url, options) {
  const callerSignal = options && options.signal;
  const controller = new AbortController();
  const abortRequest = function () {
    controller.abort();
  };
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener("abort", abortRequest, { once: true });
    }
  }
  const timeoutId = setTimeout(abortRequest, 15000);
  let response;
  try {
    try {
      response = await fetch(url, { signal: controller.signal });
    } catch (error) {
      if (callerSignal && callerSignal.aborted) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new Error("요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.");
      }
      throw new Error("네트워크 또는 브라우저 연결이 차단되었습니다. 인터넷 연결과 CORS 설정을 확인해 주세요.");
    }

    if (!response.ok) {
      throw new Error("음악 서비스 응답 오류 (" + response.status + ")");
    }

    try {
      return await response.json();
    } catch (error) {
      if (callerSignal && callerSignal.aborted) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new Error("요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.");
      }
      throw new Error("음악 서비스의 응답을 읽을 수 없습니다.");
    }
  } finally {
    clearTimeout(timeoutId);
    if (callerSignal) {
      callerSignal.removeEventListener("abort", abortRequest);
    }
  }
}

function safeWebUrl(value) {
  if (!value) {
    return "";
  }
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch (error) {
    return "";
  }
  return "";
}

function normalizeTrack(track) {
  return {
    id: String(track.trackId || track.id || ""),
    title: String(track.trackName || track.title || track.name || "제목 없음"),
    artist: String(track.artistName || track.artist || "아티스트 미상"),
    album: String(track.collectionName || track.album || ""),
    artwork: safeWebUrl(track.artworkUrl100 || track.artwork || ""),
    preview: safeWebUrl(track.previewUrl || ""),
    link: safeWebUrl(track.trackViewUrl || track.url || "")
  };
}

function trackArtwork(track, className) {
  if (track.artwork) {
    return '<img class="' + className + '" src="' + escapeHTML(track.artwork) +
      '" alt="' + escapeHTML(track.title) + ' 앨범 커버" loading="lazy">';
  }
  return '<span class="track-cover-placeholder" aria-hidden="true">♫</span>';
}

function isSaved(trackId) {
  return favorites.some(function (track) {
    return track.id === String(trackId);
  });
}

function saveButton(track, label) {
  const saved = isSaved(track.id);
  const action = saved ? "remove-track" : "save-track";
  const text = saved ? "저장됨" : label;
  return '<button class="icon-button' + (saved ? " is-saved" : "") +
    '" type="button" data-action="' + action + '" data-track-id="' + escapeHTML(track.id) +
    '" aria-label="' + (saved ? "저장한 곡에서 삭제" : "내 노래에 저장") +
    '" title="' + text + '">' + (saved ? "♥" : "♡") + "</button>";
}

function renderChart(tracks) {
  const list = document.getElementById("chart-list");
  if (tracks.length === 0) {
    list.innerHTML = "";
    setState(document.getElementById("chart-state"), "empty", "지금은 표시할 차트가 없습니다. 잠시 후 다시 확인해 주세요.");
    return;
  }

  list.innerHTML = tracks.map(function (track, index) {
    const item = normalizeTrack(track);
    trackCache.set(item.id, item);
    const rankClass = index < 3 ? "track-rank is-top" : "track-rank";
    const external = item.link
      ? '<a class="track-external" href="' + escapeHTML(item.link) + '" target="_blank" rel="noopener noreferrer">Apple Music ↗</a>'
      : "";
    return '<article class="track-row">' +
      '<span class="' + rankClass + '">' + String(index + 1).padStart(2, "0") + "</span>" +
      trackArtwork(item, "track-cover") +
      '<div class="track-info"><h3>' + escapeHTML(item.title) + "</h3><p>" +
      escapeHTML(item.artist) + (item.album ? " · " + escapeHTML(item.album) : "") + "</p></div>" +
      '<div class="track-actions">' + external + saveButton(item, "내 노래에 저장") + "</div>" +
      "</article>";
  }).join("");
  setState(document.getElementById("chart-state"), "done", "");
}

async function loadChart() {
  const state = document.getElementById("chart-state");
  const button = document.getElementById("refresh-chart");
  button.disabled = true;
  setState(state, "loading", "오늘의 인기곡을 불러오는 중입니다...");
  try {
    const data = await fetchJSON(CHART_URL);
    const tracks = data && data.feed && Array.isArray(data.feed.results) ? data.feed.results : [];
    renderChart(tracks);
    document.getElementById("chart-date").textContent =
      new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric" }).format(new Date());
  } catch (error) {
    setState(state, "error", "차트를 불러오지 못했습니다. " + error.message);
  } finally {
    button.disabled = false;
  }
}

function renderTrackCards(tracks, target) {
  target.innerHTML = tracks.map(function (rawTrack) {
    const track = normalizeTrack(rawTrack);
    trackCache.set(track.id, track);
    const external = track.link
      ? '<a class="track-external" href="' + escapeHTML(track.link) + '" target="_blank" rel="noopener noreferrer">곡 정보 ↗</a>'
      : "";
    const preview = track.preview
      ? '<audio class="preview-audio" controls preload="none" src="' + escapeHTML(track.preview) +
        '" aria-label="' + escapeHTML(track.title) + ' 미리듣기"></audio>'
      : "";
    return '<article class="track-card">' + trackArtwork(track, "track-cover") +
      '<div class="track-card-body"><div class="track-info"><h3>' + escapeHTML(track.title) +
      "</h3><p>" + escapeHTML(track.artist) + (track.album ? " · " + escapeHTML(track.album) : "") +
      '</p></div><div class="track-card-actions">' + external + saveButton(track, "저장") +
      "</div>" + preview + "</div></article>";
  }).join("");
}

async function searchSongs(query) {
  if (searchController) {
    searchController.abort();
  }
  searchController = new AbortController();
  const state = document.getElementById("search-state");
  const results = document.getElementById("search-results");
  const url = new URL(SEARCH_URL);
  url.search = new URLSearchParams({
    term: query,
    country: "US",
    media: "music",
    entity: "song",
    limit: "20"
  }).toString();

  setState(state, "loading", "노래를 찾고 있습니다...");
  results.innerHTML = "";
  try {
    const data = await fetchJSON(url.href, { signal: searchController.signal });
    const tracks = data && Array.isArray(data.results) ? data.results : [];
    if (tracks.length === 0) {
      setState(state, "empty", "검색 결과가 없습니다. 다른 제목이나 가수 이름으로 검색해 보세요.");
      return;
    }
    renderTrackCards(tracks, results);
    setState(state, "done", "");
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }
    setState(state, "error", "검색하지 못했습니다. " + error.message);
  }
}

function readStoredArray(key, label, defaultValue) {
  const raw = localStorage.getItem(key);
  if (raw === null) {
    return defaultValue;
  }
  let value;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    throw new Error(label + " 저장 데이터를 읽을 수 없습니다. 브라우저 저장 공간을 확인해 주세요.");
  }
  if (!Array.isArray(value)) {
    throw new Error(label + " 저장 데이터 형식이 올바르지 않습니다.");
  }
  return value;
}

function renderFavorites() {
  const list = document.getElementById("saved-list");
  document.getElementById("saved-count").textContent = String(favorites.length);
  if (favorites.length === 0) {
    list.innerHTML = "";
    setState(document.getElementById("saved-state"), "empty", "아직 저장한 노래가 없습니다. 차트나 검색 결과에서 ♡를 눌러 보세요.");
    return;
  }
  renderTrackCards(favorites, list);
  setState(document.getElementById("saved-state"), "done", "");
}

function loadFavorites() {
  try {
    favorites = readStoredArray(FAVORITES_KEY, "플레이리스트", []);
    renderFavorites();
  } catch (error) {
    setState(document.getElementById("saved-state"), "error", error.message);
  }
}

function persistFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    renderFavorites();
    return true;
  } catch (error) {
    setState(document.getElementById("saved-state"), "error", "플레이리스트를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");
    return false;
  }
}

function updateFavorite(trackId, remove) {
  const id = String(trackId);
  if (remove) {
    favorites = favorites.filter(function (track) {
      return track.id !== id;
    });
  } else {
    const track = trackCache.get(id);
    if (!track) {
      return;
    }
    favorites.push(track);
  }

  if (persistFavorites()) {
    document.querySelectorAll("[data-track-id]").forEach(function (button) {
      const saved = isSaved(button.dataset.trackId);
      if (button.dataset.action === "save-track" || button.dataset.action === "remove-track") {
        button.dataset.action = saved ? "remove-track" : "save-track";
        button.classList.toggle("is-saved", saved);
        button.textContent = saved ? "♥" : "♡";
        button.setAttribute("aria-label", saved ? "저장한 곡에서 삭제" : "내 노래에 저장");
        button.title = saved ? "저장됨" : "내 노래에 저장";
      }
    });
  }
}

function renderPeerSlots(peers) {
  const container = document.getElementById("peer-slots");
  container.innerHTML = Array.from({ length: PEER_SLOT_COUNT }, function (_, index) {
    const peer = peers[index] || { name: "", url: "" };
    const name = String(peer.name || "");
    const url = safeWebUrl(peer.url || "");
    const number = String(index + 1).padStart(2, "0");
    const openLink = url
      ? '<a class="peer-open" href="' + escapeHTML(url) + '" target="_blank" rel="noopener noreferrer">사이트 열기 ↗</a>'
      : '<span class="peer-open is-empty">주소 미등록</span>';
    return '<div class="peer-slot">' +
      '<span class="peer-number">' + number + "</span>" +
      '<label><span>친구 이름</span><input name="peer-name" type="text" maxlength="30" value="' +
      escapeHTML(name) + '" placeholder="예: 음악 친구" aria-label="친구 ' + number + ' 이름"></label>' +
      '<label><span>웹사이트 주소</span><input name="peer-url" type="url" value="' +
      escapeHTML(url) + '" placeholder="https://example.com" aria-label="친구 ' + number + ' 웹사이트 주소"></label>' +
      openLink + "</div>";
  }).join("");
}

function loadPeers() {
  try {
    const peers = readStoredArray(PEERS_KEY, "동료 페이지", []);
    renderPeerSlots(peers);
    setState(document.getElementById("peer-state"), "done", "");
  } catch (error) {
    setState(document.getElementById("peer-state"), "error", error.message);
  }
}

document.getElementById("search-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const query = document.getElementById("song-query").value.trim();
  if (query) {
    searchSongs(query);
  }
});

document.getElementById("refresh-chart").addEventListener("click", loadChart);

document.body.addEventListener("click", function (event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }
  updateFavorite(button.dataset.trackId, button.dataset.action === "remove-track");
});

document.getElementById("clear-saved").addEventListener("click", function () {
  favorites = [];
  persistFavorites();
});

document.getElementById("peer-form").addEventListener("submit", function (event) {
  event.preventDefault();
  try {
    const rows = Array.from(document.querySelectorAll(".peer-slot"));
    const peers = rows.map(function (row, index) {
      const name = row.querySelector('[name="peer-name"]').value.trim();
      const rawUrl = row.querySelector('[name="peer-url"]').value.trim();
      const url = safeWebUrl(rawUrl);
      if (rawUrl && !url) {
        throw new Error("친구 " + (index + 1) + "의 주소는 http:// 또는 https://로 시작해야 합니다.");
      }
      return { name: name, url: url };
    });
    localStorage.setItem(PEERS_KEY, JSON.stringify(peers));
    renderPeerSlots(peers);
    setState(document.getElementById("peer-state"), "done", "친구 페이지 5개를 저장했습니다.");
    document.getElementById("peer-state").dataset.state = "success";
  } catch (error) {
    const reason = error instanceof Error ? error.message : "주소를 확인해 주세요.";
    setState(document.getElementById("peer-state"), "error", "친구 페이지를 저장하지 못했습니다. " + reason);
  }
});

document.getElementById("chart-date").textContent =
  new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric" }).format(new Date());
loadFavorites();
loadPeers();
loadChart();
