const resultElement = document.getElementById("result");
const searchForm = document.getElementById("bookSearchForm");
const queryInput = document.getElementById("bookQuery");
const targetSelect = document.getElementById("searchTarget");
const sortSelect = document.getElementById("bookSort");
const pagination = document.getElementById("pagination");
const summaryElement = document.getElementById("resultSummary");

const pageSize = 10;

let currentPage = 1;
let currentQuery = "";
let currentDocuments = [];
let isEnd = true;
let totalCount = 0;

function getBookApiKey() {
  return getKey("KAKAO_REST_API_KEY");
}

function makeBookApiUrl(query, page) {
  const params = new URLSearchParams();

  params.set("query", query);
  params.set("size", String(pageSize));
  params.set("page", String(page));
  params.set("sort", sortSelect.value);

  if (targetSelect.value) {
    params.set("target", targetSelect.value);
  }

  return "https://dapi.kakao.com/v3/search/book?" + params.toString();
}

async function requestBooks(query, page) {
  const key = getBookApiKey();

  if (!key) {
    setState(
      resultElement,
      "error",
      "카카오 REST API 키가 없습니다. pages/bowmouse/keys.js의 KAKAO_REST_API_KEY를 입력해 주세요."
    );

    pagination.hidden = true;
    return;
  }

  setState(
    resultElement,
    "loading",
    "카카오 책 검색 API에서 도서를 찾고 있습니다."
  );

  summaryElement.textContent = "검색 중입니다.";
  pagination.hidden = true;

  try {
    const response = await fetch(
      makeBookApiUrl(query, page),
      {
        method: "GET",
        headers: {
          Authorization: "KakaoAK " + key
        }
      }
    );

    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      throw new Error(
        "JSON 응답을 읽지 못했습니다. API 요청 주소와 응답 형식을 확인해 주세요."
      );
    }

    if (!response.ok) {
      const detail =
        data.msg ||
        data.message ||
        data.error_description ||
        data.error ||
        ("HTTP " + response.status);

      throw new Error("카카오 API 오류: " + detail);
    }

    currentDocuments = Array.isArray(data.documents)
      ? data.documents
      : [];

    totalCount = data.meta
      ? Number(
          data.meta.pageable_count ||
          data.meta.total_count ||
          0
        )
      : currentDocuments.length;

    isEnd = !data.meta || Boolean(data.meta.is_end);
    currentPage = page;

    renderBooks(currentDocuments);

    summaryElement.textContent =
      "'" +
      query +
      "' 검색 결과 · 약 " +
      totalCount.toLocaleString("ko-KR") +
      "건";

    updatePagination();
  } catch (err) {
    setState(
      resultElement,
      "error",
      "도서 검색에 실패했습니다. " +
      err.message +
      " (네트워크, 키, 앱 설정을 확인해 주세요.)"
    );

    summaryElement.textContent = "검색에 실패했습니다.";
  }
}

function renderBooks(documents) {
  if (documents.length === 0) {
    resultElement.innerHTML = "";

    setState(
      resultElement,
      "empty",
      "검색 결과가 없습니다. 다른 영화 제목이나 키워드로 검색해 보세요."
    );

    return;
  }

  setState(resultElement, "done", "");

  resultElement.innerHTML = documents.map(book => {
    const title = escapeHTML(
      book.title || "제목 정보 없음"
    );

    const authors =
      Array.isArray(book.authors) && book.authors.length
        ? book.authors.map(escapeHTML).join(", ")
        : "저자 정보 없음";

    const translators =
      Array.isArray(book.translators) && book.translators.length
        ? book.translators.map(escapeHTML).join(", ")
        : "";

    const publisher = escapeHTML(
      book.publisher || "출판사 정보 없음"
    );

    const date = book.datetime
      ? escapeHTML(book.datetime.slice(0, 10))
      : "발행일 정보 없음";

    const description = escapeHTML(
      book.contents || "도서 소개가 제공되지 않았습니다."
    );

    const coverUrl = safeHttpsUrl(book.thumbnail);
    const detailUrl = safeHttpsUrl(book.url);

    const cover = coverUrl
      ? `<img src="${escapeHTML(coverUrl)}" alt="${title} 표지" loading="lazy">`
      : `<div class="book-cover-fallback">BOOK</div>`;

    const link = detailUrl
      ? `<a class="book-detail-link" href="${escapeHTML(detailUrl)}" target="_blank" rel="noopener noreferrer">도서 정보 보기 ↗</a>`
      : `<span class="book-detail-link is-disabled">상세 링크 없음</span>`;

    const price = Number(book.sale_price) >= 0
      ? `<span class="book-price">판매가 ${Number(book.sale_price).toLocaleString("ko-KR")}원</span>`
      : "";

    return `
      <article class="book-card">
        <div class="book-cover">
          ${cover}
        </div>

        <div class="book-info">
          <p class="book-publisher">${publisher} · ${date}</p>

          <h3>${title}</h3>

          <p class="book-author">저자: ${authors}</p>

          ${translators
            ? `<p class="book-translator">번역: ${translators}</p>`
            : ""}

          <p class="book-description">${description}</p>

          <div class="book-meta">
            ${price}
            ${link}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function safeHttpsUrl(value) {
  if (!value) {
    return "";
  }

  try {
    const url = new URL(value);

    return url.protocol === "https:"
      ? url.href
      : "";
  } catch (err) {
    return "";
  }
}

function updatePagination() {
  pagination.hidden = currentDocuments.length === 0;

  document.getElementById("pageLabel").textContent =
    currentPage + " 페이지";

  document.getElementById("prevPage").disabled =
    currentPage <= 1;

  document.getElementById("nextPage").disabled =
    isEnd || currentPage >= 50;
}

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const query = queryInput.value.trim();

  if (!query) {
    setState(
      resultElement,
      "error",
      "검색어를 한 글자 이상 입력해 주세요."
    );

    queryInput.focus();
    return;
  }

  currentQuery = query;
  requestBooks(currentQuery, 1);
});

sortSelect.addEventListener("change", function () {
  if (currentQuery) {
    requestBooks(currentQuery, 1);
  }
});

targetSelect.addEventListener("change", function () {
  if (currentQuery) {
    requestBooks(currentQuery, 1);
  }
});

document.getElementById("prevPage").addEventListener(
  "click",
  function () {
    if (currentPage > 1) {
      requestBooks(currentQuery, currentPage - 1);
    }
  }
);

document.getElementById("nextPage").addEventListener(
  "click",
  function () {
    if (!isEnd && currentPage < 50) {
      requestBooks(currentQuery, currentPage + 1);
    }
  }
);

document.querySelectorAll("[data-query]").forEach(button => {
  button.addEventListener("click", function () {
    queryInput.value = button.dataset.query;
    currentQuery = button.dataset.query;
    requestBooks(currentQuery, 1);
  });
});