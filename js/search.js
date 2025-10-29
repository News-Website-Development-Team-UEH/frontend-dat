/* =========================================================
   Search Page - match current HTML/CSS (deploy logic)
   - Uses window.API_BASE (fallback http://localhost:3000)
   - Tries multiple endpoint variants
   - Renders markup that matches search.css (.result-item, ...)
   - Simple client-side "Load more"
   ========================================================= */

const API_BASE =
  (window && (window.API_BASE || window.apiBase)) || "http://localhost:3000";
const PAGE_SIZE = 10; // số item render mỗi lần

// Elements (khớp formsearch.html bạn gửi)
const els = {};
function q(id) {
  return (els[id] ||= document.getElementById(id));
}

function fmtDate(v) {
  if (!v) return "";
  try {
    return new Date(v).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return String(v);
  }
}

function pick(obj, keys, fb = null) {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return fb;
}

function normalizeArticle(a) {
  if (!a || typeof a !== "object") return {};
  return {
    id: pick(a, ["id", "article_id"]),
    title: pick(a, ["title", "name"], ""),
    category_name: pick(a, ["category_name", "main_category_name", "category"], "Chung"),
    author_name: pick(a, ["author_name", "author", "writer", "created_by"], "Ẩn danh"),
    created_at: pick(a, ["created_at", "published_at", "date"]),
    image_url: pick(a, ["image_url", "image", "thumbnail_url"]),
    comment_count: pick(a, ["comment_count", "comments_count", "num_comments"], 0),
  };
}

/* ---------- API helpers ---------- */
async function fetchJSON(url) {
  const res = await fetch(url);
  const txt = await res.text();
  let data;
  try {
    data = JSON.parse(txt);
  } catch {
    data = txt;
  }
  if (!res.ok) {
    console.warn("[API error]", res.status, url, txt);
    throw new Error(res.statusText || `HTTP ${res.status}`);
  }
  return data;
}

async function firstOk(urls) {
  let lastErr;
  for (const make of urls) {
    const url = typeof make === "function" ? make() : make;
    try {
      console.log("[API]", url);
      return await fetchJSON(url);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("No endpoint matched");
}

/* ---------- Search API (đa biến thể endpoint) ---------- */
async function apiSearch(keyword, page, limit) {
  // Ưu tiên endpoint deploy: /articles/search?q=
  const params = `q=${encodeURIComponent(keyword)}${
    page ? `&page=${page}` : ""
  }${limit ? `&limit=${limit}` : ""}`;

  const raw = await firstOk([
    () => `${API_BASE}/articles/search?${params}`,
    () => `${API_BASE}/api/articles/search?${params}`,
    () => `${API_BASE}/search?${params}`, // dự phòng nếu backend đặt /search
  ]);

  // Chuẩn hoá output {items, total} nếu backend trả khác
  if (Array.isArray(raw)) {
    return { items: raw.map(normalizeArticle), total: raw.length };
  }
  if (Array.isArray(raw?.data)) {
    return { items: raw.data.map(normalizeArticle), total: raw.total ?? raw.data.length };
  }
  // một số backend trả {items:[], total:n}
  if (Array.isArray(raw?.items)) {
    return { items: raw.items.map(normalizeArticle), total: raw.total ?? raw.items.length };
  }
  return { items: [], total: 0 };
}

/* ---------- State ---------- */
let STATE = {
  all: [], // toàn bộ kết quả hiện có (khi backend không phân trang)
  shown: 0,
  keyword: "",
};

/* ---------- Rendering ---------- */
function updateMeta(count, keyword) {
  // Update results summary
  const summaryEl = document.querySelector(".results-summary");
  if (summaryEl) {
    if (count > 0) {
      summaryEl.innerHTML = `${count} kết quả với "<span style="color: var(--color-orange-6);">${keyword}</span>"`;
      summaryEl.style.display = "block";
    } else {
      summaryEl.style.display = "none";
    }
  }
}

function resultItemTemplate(a) {
  const img = a.image_url || "https://via.placeholder.com/160x120?text=TheGRID";
  return `
  <article class="result-item">
    <div class="result-content">
      <div class="result-topic">${(a.category_name || "Chung").toUpperCase()}</div>
      <h3 class="result-title">
        <a href="formarticle.html?id=${a.id}">${a.title}</a>
      </h3>
      <div class="result-meta-line">
        <span class="author-name">${a.author_name || "Ẩn danh"}</span>
        <span>•</span>
        <span class="time">${fmtDate(a.created_at)}</span>
        <span>•</span>
        <span class="comments"><i class="ph ph-chat-circle icon-16"></i> ${a.comment_count || 0}</span>
      </div>
    </div>
    <div class="result-thumb">
      <img src="${img}" alt="${a.title}">
    </div>
  </article>`;
}

function renderSlice(start, end) {
  const items = STATE.all.slice(start, end);
  const html = items.map(resultItemTemplate).join("");
  
  // Find or create results list container
  let resultsList = document.querySelector(".results-list");
  if (!resultsList) {
    const searchResults = document.getElementById("searchResults");
    if (searchResults) {
      searchResults.innerHTML = '<div class="results-list"></div>';
      resultsList = searchResults.querySelector(".results-list");
    }
  }
  
  if (resultsList) {
    resultsList.insertAdjacentHTML("beforeend", html);
  }
  
  // Show/hide load more button
  const remain = STATE.all.length - end;
  const loadMoreSection = document.querySelector(".load-more-section");
  if (loadMoreSection) {
    loadMoreSection.style.display = remain > 0 ? "block" : "none";
  }
}

function resetResults() {
  const resultsList = document.querySelector(".results-list");
  if (resultsList) resultsList.innerHTML = "";
  
  const loadMoreSection = document.querySelector(".load-more-section");
  if (loadMoreSection) loadMoreSection.style.display = "none";
  
  STATE.shown = 0;
}

function showResultsSection(show) {
  const searchResults = document.getElementById("searchResults");
  if (searchResults) {
    searchResults.style.display = show ? "block" : "none";
  }
}

/* ---------- Controller ---------- */
async function doSearch(fromURL = false) {
  const keyword = fromURL
    ? (new URLSearchParams(location.search).get("q") || "").trim()
    : (q("searchInput")?.value || "").trim();

  STATE.keyword = keyword;

  // Prefill input
  if (q("searchInput")) q("searchInput").value = keyword;

  if (!keyword) {
    resetResults();
    updateMeta(0, "");
    showResultsSection(false);
    return;
  }

  // Bạn có thể chuyển sang backend pagination. Ở đây ta fetch 1 lần rồi phân trang client.
  const { items, total } = await apiSearch(keyword);
  STATE.all = items;
  resetResults();
  updateMeta(total, keyword);

  if (!items.length) {
    showResultsSection(false);
    return;
  }

  renderSlice(0, PAGE_SIZE);
  STATE.shown = Math.min(PAGE_SIZE, items.length);
  showResultsSection(true);
}

/* ---------- Events ---------- */
function wireEvents() {
  const form = document.getElementById("searchForm");
  const input = document.getElementById("searchInput");
  const loadMoreBtn = document.querySelector(".load-more-btn");

  if (form) {
    // Enter trong input
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const k = input.value.trim();
      if (!k) return;
      history.pushState({}, "", `?q=${encodeURIComponent(k)}`);
      doSearch(true);
    });
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {
      const next = STATE.shown + PAGE_SIZE;
      renderSlice(STATE.shown, next);
      STATE.shown = Math.min(next, STATE.all.length);
    });
  }

  // Back/forward vẫn giữ kết quả đúng với URL
  window.addEventListener("popstate", () => doSearch(true));
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  await renderCategories();
  wireEvents();
  // Khởi tạo theo URL (?q=...)
  doSearch(true);
});
