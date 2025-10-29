/* -------------------- Render Categories -------------------- */
function renderCategories(categories) {
    const container = document.getElementById("categoriesList");
    if (!container) return;

    if (!Array.isArray(categories) || categories.length === 0) {
        container.innerHTML = "<span>No categories available</span>";
        return;
    }

    container.innerHTML = categories.map(c => `
        <a href="formcategory.html?id=${c.id}" class="nav-link">${c.name}</a>
    `).join("");
}

/* -------------------- Render Category Info -------------------- */
async function renderCategoryInfo(category) {
  const heroTitle = document.querySelector(".category-hero-title");
  const followBtn = document.getElementById("btnFollowCategory");
  const topicDescription = document.querySelector(".category-description");

  if (!heroTitle) return;

  // --- Đổ dữ liệu tiêu đề & mô tả ---
  heroTitle.textContent = category?.name || "Chủ đề";
  if (topicDescription)
    topicDescription.textContent =
      category?.description || "Chưa có mô tả cho chủ đề này.";

  // --- Xử lý nút Theo dõi ---
  if (followBtn) {
    const token = localStorage.getItem("token");

    // Nếu chưa đăng nhập
    if (!token) {
      followBtn.onclick = () =>
        alert("Vui lòng đăng nhập để theo dõi chủ đề!");
      return;
    }

    try {
      // Kiểm tra trạng thái theo dõi
      const res = await fetch(`${API_BASE}/reader/followed-categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const { categories } = await res.json();
      const isFollowed =
        Array.isArray(categories) &&
        categories.includes(Number(category.id));

      // Cập nhật trạng thái ban đầu
      if (isFollowed) {
        followBtn.innerHTML = `<i class="bi bi-check"></i><span>Follow</span>`;
      }

      // Xử lý khi click
      followBtn.onclick = async () => {
        const endpoint = isFollowed
          ? `${API_BASE}/reader/unfollow-category`
          : `${API_BASE}/reader/follow-category`;

        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ categoryId: category.id }),
        });

        if (!res.ok) {
          alert("Lỗi khi cập nhật theo dõi!");
          return;
        }

        // Toggle trạng thái ngay lập tức
        if (isFollowed) {
          followBtn.innerHTML = `<i class="bi bi-plus"></i><span>Follow</span>`;
        } else {
          followBtn.innerHTML = `<i class="bi bi-check"></i><span>Follow</span>`;
        }
      };
    } catch (err) {
      console.error("Follow check error:", err);
    }
  }

  // --- Cập nhật tiêu đề trang ---
  document.title = category?.name
    ? `TheGRID - ${category.name}`
    : `TheGRID - Category`;
}

/* -------------------- Render Articles in Category -------------------- */
function renderArticles(articles) {
    const createClickHandler = (articleId) => () => {
        window.location.href = `formarticle.html?id=${articleId}`;
    };

    // featured articles (2 cái đầu)
    const featured = document.querySelectorAll(".category-featured-article");
    articles.slice(0, 2).forEach((a, i) => {
        if (featured[i]) {
            featured[i].querySelector(".category-featured-title").textContent = a.title;
            featured[i].querySelector(".category-featured-excerpt").textContent = a.description || "";
            const metaEl = featured[i].querySelector(".category-featured-meta");
            if (metaEl) {
                metaEl.querySelector(".author").textContent = a.author_name || "Unknown";
                metaEl.querySelector(".time").textContent = new Date(a.created_at).toLocaleDateString();
                metaEl.querySelector(".comments span").textContent = a.comment_count || 0;
            }
            const imgEl = featured[i].querySelector("img");
            if (imgEl) imgEl.src = a.image_url || "default.jpg";
            featured[i].onclick = createClickHandler(a.id);
        }   
    });

    // small articles (3 cái đầu)
    const smallArticles = document.querySelectorAll(".category-small-article");
    articles.slice(2, 5).forEach((a, i) => {
        if (smallArticles[i]) {
            smallArticles[i].querySelector(".category-small-title").textContent = a.title;
            smallArticles[i].querySelector(".category-label").textContent = a.category_name || "Tin tức";
            const metaEl = smallArticles[i].querySelector(".category-small-meta");
            if (metaEl) {
                metaEl.querySelector(".author").textContent = a.author_name || "Unknown";
                metaEl.querySelector(".time").textContent = new Date(a.created_at).toLocaleDateString();
                metaEl.querySelector(".comments span").textContent = a.comment_count || 0;
            }
            const imgEl = smallArticles[i].querySelector("img");
            if (imgEl) imgEl.src = a.image_url || "default.jpg";
            smallArticles[i].onclick = createClickHandler(a.id);
        }
    });

    // medium featured in middle
    const mediumFeatured = document.querySelector(".category-medium-article");
    if (mediumFeatured && articles[5]) {
        mediumFeatured.querySelector(".category-medium-title").textContent = articles[5].title;
        mediumFeatured.querySelector(".category-medium-excerpt").textContent = articles[5].description || "";
        const metaEl = mediumFeatured.querySelector(".category-medium-meta");
        if (metaEl) {
            metaEl.querySelector(".author").textContent = articles[5].author_name || "Unknown";
            metaEl.querySelector(".time").textContent = new Date(articles[5].created_at).toLocaleDateString();
            metaEl.querySelector(".comments span").textContent = articles[5].comment_count || 0;
        }
        const imgEl = mediumFeatured.querySelector("img");
        if (imgEl) imgEl.src = articles[5].image_url || "default.jpg";
        mediumFeatured.onclick = createClickHandler(articles[5].id);
    }

    // final small articles (2 cái cuối)
    const finalSmall = document.querySelectorAll(".category-small-article");
    articles.slice(6, 8).forEach((a, i) => {
        const targetIndex = i + 3; // Skip the first 3 small articles
        if (finalSmall[targetIndex]) {
            finalSmall[targetIndex].querySelector(".category-small-title").textContent = a.title;
            finalSmall[targetIndex].querySelector(".category-label").textContent = a.category_name || "Tin tức";
            const metaEl = finalSmall[targetIndex].querySelector(".category-small-meta");
            if (metaEl) {
                metaEl.querySelector(".author").textContent = a.author_name || "Unknown";
                metaEl.querySelector(".time").textContent = new Date(a.created_at).toLocaleDateString();
                metaEl.querySelector(".comments span").textContent = a.comment_count || 0;
            }
            const imgEl = finalSmall[targetIndex].querySelector("img");
            if (imgEl) imgEl.src = a.image_url || "default.jpg";
            finalSmall[targetIndex].onclick = createClickHandler(a.id);
        }
    });

    // sidebar popular (5 bài)
    const popular = document.querySelectorAll(".category-popular-item");
    articles.slice(0, 5).forEach((a, i) => {
        if (popular[i]) {
            popular[i].querySelector(".category-popular-title").textContent = a.title;
            const metaEl = popular[i].querySelector(".category-popular-meta");
            if (metaEl) {
                metaEl.querySelector(".author").textContent = a.author_name || "Unknown";
                metaEl.querySelector(".time").textContent = new Date(a.created_at).toLocaleDateString();
                metaEl.querySelector(".comments span").textContent = a.comment_count || 0;
            }
            const imgEl = popular[i].querySelector("img");
            if (imgEl) imgEl.src = a.image_url || "default.jpg";
            popular[i].onclick = createClickHandler(a.id);
        }
    });
}


/* -------------------- API calls -------------------- */
async function fetchCategoryById(id) {
    try {
        const categories = await fetchCategories();
        return categories.find(c => c.id == id) || null;
    } catch (e) {
        console.error("Category error:", e);
        return null;
    }
}

async function fetchArticlesByCategory(id) {
    try {
        const res = await fetch(`${API_BASE}/articles/category/${id}`);
        if (!res.ok) throw new Error("Không lấy được articles trong category");
        const data = await res.json();
        return Array.isArray(data) ? data : data.data || [];
    } catch (e) {
        console.error("Articles error:", e);
        return [];
    }
}


/* -------------------- Khởi chạy trang Category -------------------- */
async function initCategoryPage() {
    await renderCategories();

    const params = new URLSearchParams(window.location.search);
    const categoryId = params.get("id");

    if (categoryId) {
        const category = await fetchCategoryById(categoryId);
        if (category) {
            renderCategoryInfo(category);
        }

        const articles = await fetchArticlesByCategory(categoryId);
        if (articles.length > 0) {
            renderArticles(articles);
        } else {
            console.log("No articles found for this category.");
        }
    } else {
        document.querySelector(".category-hero-title").textContent = "Tất Cả Danh Mục";
    }
}

document.addEventListener("DOMContentLoaded", initCategoryPage);