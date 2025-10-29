let allArticlesCache = [];

/* -------------------- Render Categories -------------------- */
function renderCategories(categories) {
  const container = document.getElementById("categoriesList");
  if (!container) return;

  if (!Array.isArray(categories) || categories.length === 0) {
    container.innerHTML = "<span>Không có danh mục nào</span>";
    return;
  }

  let html = `<button class="admin-tab-btn active" data-id="all">Tất cả</button>`;
  html += categories
    .map(
      (c) =>
        `<button class="admin-tab-btn" data-id="${c.id}">${c.name}</button>`
    )
    .join("");

  container.innerHTML = html;

  container.querySelectorAll("button.admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      container
        .querySelectorAll("button.admin-tab-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const categoryId = btn.getAttribute("data-id");
      const searchInput = document.getElementById("search");
      if (searchInput) searchInput.value = "";

      if (categoryId === "all") {
        const allArticles = await fetchAllArticles();
        allArticlesCache = allArticles;
        renderAdminArticles(allArticles);
        document.title = "TheGRID - Tất cả bài báo";
      } else {
        const category = categories.find((c) => c.id == categoryId);
        if (category) document.title = `TheGRID - ${category.name}`;
        const articles = await fetchArticlesByCategory(categoryId);
        allArticlesCache = articles;
        renderAdminArticles(articles);
      }
    });
  });
}

/* -------------------- Render Articles -------------------- */
function renderAdminArticles(articles) {
  const section = document.querySelector(".articles-section");
  if (!section) return;

  if (!articles || articles.length === 0) {
    section.innerHTML = "<p style='color:#fff'>Không có bài báo nào</p>";
    return;
  }

  // Helper function to format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' SA';
    } else if (diffDays < 7) {
      return `${diffDays} th ${date.getMonth() + 1}`;
    } else {
      return date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long' });
    }
  };

  // Helper function to get category name
  const getCategoryName = (article) => {
    // This will be populated by the category data if available
    return article.category_name || "Category";
  };

  section.innerHTML = articles
    .map(
      (a) => `
    <div class="admin-article-item" data-id="${a.id}">
      <div class="admin-article-content-wrapper">
        <div class="admin-article-topic">
          <span class="admin-article-topic-label">${getCategoryName(a)}</span>
        </div>
        <div class="admin-article-main-content">
          <div class="admin-article-text-content">
            <h3 class="admin-article-title">${a.title}</h3>
            <div class="admin-article-meta">
              <span class="admin-article-author">${a.author_name || "Unknown"}</span>
              <span class="admin-article-separator"></span>
              <span class="admin-article-time">${formatDate(a.created_at)}</span>
              <span class="admin-article-separator"></span>
              <div class="admin-article-comments">
                <i class="bi bi-chat"></i>
                <span>${a.comment_count || 0}</span>
              </div>
            </div>
          </div>
          <img class="admin-article-image" src="${
        a.image_url || "default.jpg"
      }" alt="Article image">
        </div>
      </div>
      <div class="admin-article-divider"></div>
      <div class="d-flex gap-2 mt-2" style="display: none;">
        <button class="btn btn-sm btn-outline-warning edit-btn" data-id="${
            a.id
          }">
            <i class="fa-solid fa-pen"></i> Sửa
          </button>
          <button class="btn btn-sm btn-outline-danger delete-btn" data-id="${
            a.id
          }">
            <i class="fa-solid fa-trash"></i> Xóa
          </button>
      </div>
    </div>
  `
    )
    .join("");

  attachArticleActions();
}

/* -------------------- Attach Edit, Delete & View events -------------------- */
function attachArticleActions() {
  const editBtns = document.querySelectorAll(".edit-btn");
  const deleteBtns = document.querySelectorAll(".delete-btn");
  const articleItems = document.querySelectorAll(".admin-article-item");

  // Sửa bài
  editBtns.forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation(); // Không lan ra ngoài
      const id = btn.dataset.id;
      const newTitle = prompt("Nhập tiêu đề mới cho bài viết:");
      if (!newTitle) return;
      await updateArticle(id, newTitle);
    });
  });

  // Xóa bài
  deleteBtns.forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation(); // Không lan ra ngoài
      const id = btn.dataset.id;
      if (confirm("Bạn có chắc muốn xóa bài viết này?")) {
        await deleteArticle(id);
      }
    });
  });

  // Click vào bài để xem chi tiết
  articleItems.forEach((article) => {
    article.addEventListener("click", (e) => {
      // Ngăn khi click vào nút bên trong
      if (e.target.closest(".edit-btn") || e.target.closest(".delete-btn")) return;
      const articleId = article.dataset.id;
      window.location.href = `formarticle.html?id=${articleId}`;
    });
  });
}

/* -------------------- Search -------------------- */
function setupSearch() {
  const searchInput = document.getElementById("search");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const keyword = searchInput.value.trim().toLowerCase();
    if (!keyword) {
      renderAdminArticles(allArticlesCache);
      return;
    }

    const filtered = allArticlesCache.filter(
      (a) =>
        a.title.toLowerCase().includes(keyword) ||
        (a.description && a.description.toLowerCase().includes(keyword)) ||
        (a.author_name && a.author_name.toLowerCase().includes(keyword))
    );

    renderAdminArticles(filtered);
  });
}

/* -------------------- API calls -------------------- */
async function fetchCategories() {
  try {
    const res = await fetch(`${API_BASE}/categories`);
    if (!res.ok) throw new Error("Không lấy được danh mục");
    const result = await res.json();
    return Array.isArray(result) ? result : result.data || [];
  } catch (e) {
    console.error("Categories error:", e);
    return [];
  }
}

async function fetchArticlesByCategory(id) {
  try {
    const res = await fetch(`${API_BASE}/articles/category/${id}`);
    if (!res.ok) throw new Error("Không lấy được bài báo trong danh mục");
    const result = await res.json();
    return Array.isArray(result) ? result : result.data || [];
  } catch (e) {
    console.error("Articles error:", e);
    return [];
  }
}

async function fetchAllArticles() {
  try {
    const res = await fetch(`${API_BASE}/articles`);
    if (!res.ok) throw new Error("Không lấy được bài báo");
    const result = await res.json();
    return Array.isArray(result) ? result : result.data || [];
  } catch (e) {
    console.error("Articles error:", e);
    return [];
  }
}

/* -------------------- Admin: Update Article -------------------- */
async function updateArticle(articleId, newTitle) {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${API_BASE}/admin/articles/${articleId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: newTitle }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      alert(data?.message || "Cập nhật bài viết thất bại!");
      return;
    }

    alert("✅ " + (data?.message || "Cập nhật bài viết thành công!"));
    const updated = await fetchAllArticles();
    allArticlesCache = updated;
    renderAdminArticles(updated);
  } catch (e) {
    console.error("Update error:", e);
    alert("Lỗi khi cập nhật bài viết.");
  }
}

/* -------------------- Admin: Delete Article -------------------- */
async function deleteArticle(articleId) {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${API_BASE}/admin/articles/${articleId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      alert(data?.message || "Xóa bài viết thất bại!");
      return;
    }

    alert("🗑️ " + (data?.message || "Xóa bài viết thành công!"));
    const updated = await fetchAllArticles();
    allArticlesCache = updated;
    renderAdminArticles(updated);
  } catch (e) {
    console.error("Delete error:", e);
    alert("Không thể xóa bài viết.");
  }
}

/* -------------------- Init -------------------- */
async function initAdminPage() {
  const categories = await fetchCategories();
  renderCategories(categories);

  const allArticles = await fetchAllArticles();
  allArticlesCache = allArticles;
  renderAdminArticles(allArticles);

  setupSearch();
}

/* -------------------- DOMContentLoaded -------------------- */
document.addEventListener("DOMContentLoaded", initAdminPage);