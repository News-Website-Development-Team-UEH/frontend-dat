/* -------------------- Helper lấy role từ token -------------------- */
function getRoleFromToken() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role || null;
  } catch {
    return null;
  }
}

/* -------------------- Render danh mục -------------------- */
function renderCategories(categories) {
  const container = document.getElementById("categories");
  console.log("renderCategories called, container:", container);
  console.log("Categories data:", categories);
  
  if (!container) {
    console.error("Categories container not found!");
    return;
  }

  if (!Array.isArray(categories) || categories.length === 0) {
    console.warn("No categories data or empty array");
    container.innerHTML = "<span style='color: var(--color-grey-9);'>Đang tải danh mục...</span>";
    return;
  }

  console.log(`Rendering ${categories.length} categories`);
  container.innerHTML = categories
    .map(
      (c) => `
      <button type="button" class="create-article-topic-btn" data-category-id="${c.id}" data-category-name="${c.name}">
        <i class="bi bi-plus-circle"></i>
        <span>${c.name}</span>
      </button>
    `
    )
    .join("");
  
  // Add click handlers for topic buttons
  const buttons = container.querySelectorAll('.create-article-topic-btn');
  console.log(`Created ${buttons.length} topic buttons`);
  
  buttons.forEach(btn => {
    btn.addEventListener('click', function() {
      this.classList.toggle('selected');
      const checkbox = document.querySelector(`input[name="categories"][value="${this.dataset.categoryId}"]`);
      if (checkbox) {
        checkbox.checked = this.classList.contains('selected');
      } else {
        // Create hidden checkbox if it doesn't exist
        const hiddenCheckbox = document.createElement('input');
        hiddenCheckbox.type = 'checkbox';
        hiddenCheckbox.name = 'categories';
        hiddenCheckbox.value = this.dataset.categoryId;
        hiddenCheckbox.checked = this.classList.contains('selected');
        hiddenCheckbox.style.display = 'none';
        container.appendChild(hiddenCheckbox);
      }
      checkForm();
    });
  });

}

/* -------------------- Kiểm tra form -------------------- */
function checkForm() {
  const titleInput = document.getElementById("title");
  const descInput = document.getElementById("desc");
  const contentInput = document.getElementById("content");
  const createBtn = document.querySelector(".btn__create--story");

  const isFilled =
    titleInput.value.trim() &&
    descInput.value.trim() &&
    contentInput.value.trim();
  const isCategoryChecked =
    document.querySelectorAll("input[name='categories']:checked").length > 0;

  if (isFilled && isCategoryChecked) {
    createBtn.disabled = false;
    createBtn.removeAttribute("title");
  } else {
    createBtn.disabled = true;
    createBtn.setAttribute("title", "Vui lòng điền đầy đủ thông tin");
  }
}

/* -------------------- Upload ảnh hoặc nhập link -------------------- */
const coverInput = document.getElementById("coverInput");
if (coverInput) {
  coverInput.addEventListener("change", function (event) {
    const file = event.target.files[0];
    const preview = document.getElementById("coverPreview");

    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        preview.src = e.target.result;
        preview.style.display = "block";
        const placeholder = document.getElementById("coverPreviewPlaceholder");
        if (placeholder) placeholder.style.display = "none";
        document.getElementById("coverUrl").value = "";
      };
      reader.readAsDataURL(file);
    }
  });
}

const coverUrlInput = document.getElementById("coverUrl");
if (coverUrlInput) {
  coverUrlInput.addEventListener("input", function (e) {
    const url = e.target.value.trim();
    const preview = document.getElementById("coverPreview");
    const placeholder = document.getElementById("coverPreviewPlaceholder");
    if (url) {
      preview.src = url;
      preview.style.display = "block";
      if (placeholder) placeholder.style.display = "none";
      document.getElementById("coverInput").value = "";
    } else {
      preview.style.display = "none";
      if (placeholder) placeholder.style.display = "flex";
    }
  });
}

/* -------------------- Main -------------------- */
document.addEventListener("DOMContentLoaded", async () => {
  const titleInput = document.getElementById("title");
  const descInput = document.getElementById("desc");
  const contentInput = document.getElementById("content");
  const createBtn = document.querySelector(".btn__create--story");
  const coverPreview = document.getElementById("coverPreview");

  const urlParams = new URLSearchParams(window.location.search);
  const editId = urlParams.get("edit");
  const token = localStorage.getItem("token");
  const role = getRoleFromToken();

  createBtn.disabled = true;

  [titleInput, descInput, contentInput].forEach((input) =>
    input.addEventListener("input", checkForm)
  );

  /* -------------------- Load danh mục -------------------- */
  const container = document.getElementById("categories");
  if (container) {
    container.innerHTML = "<span style='color: var(--color-grey-9);'>Đang tải danh mục...</span>";
  }
  
  try {
    if (typeof API_BASE === 'undefined') {
      throw new Error("API_BASE không được định nghĩa. Kiểm tra config.js");
    }
    
    console.log("Fetching categories from:", `${API_BASE}/categories`);
    const res = await fetch(`${API_BASE}/categories`);
    console.log("Categories response status:", res.status, res.ok);
    if (!res.ok) throw new Error(`HTTP ${res.status}: Không thể tải danh mục`);
    const json = await res.json();
    console.log("Categories JSON response:", json);
    const categories = json.data || json;
    console.log("Categories array:", categories);
    
    if (!Array.isArray(categories) || categories.length === 0) {
      console.warn("Categories array is empty");
      if (container) {
        container.innerHTML = "<span style='color: var(--color-grey-9);'>Không có danh mục nào</span>";
      }
      return;
    }
    
    renderCategories(categories);
  } catch (err) {
    console.error("❌ Lỗi khi tải danh mục:", err);
    if (container) {
      container.innerHTML = "<span style='color: var(--color-grey-9);'>Không thể tải danh mục. Vui lòng thử lại.</span>";
    }
  }

  /* -------------------- Nếu là CHỈNH SỬA thì tải bài viết -------------------- */
  if (editId) {
    try {
      const res = await fetch(`${API_BASE}/author/articles/${editId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Không thể tải bài viết để chỉnh sửa");
      const article = await res.json();

      // Gán dữ liệu vào form
      titleInput.value = article.title || "";
      descInput.value = article.description || "";
      contentInput.value = article.content || "";
      if (article.image_url) {
        coverPreview.src = article.image_url;
        coverPreview.style.display = "block";
        const placeholder = document.getElementById("coverPreviewPlaceholder");
        if (placeholder) placeholder.style.display = "none";
      }

      // Đánh dấu danh mục chính và phụ
      setTimeout(() => {
        const allCategoryIds = [article.main_category_id, ...(article.sub_categories || [])];
        document.querySelectorAll(".create-article-topic-btn").forEach((btn) => {
          const id = parseInt(btn.dataset.categoryId, 10);
          if (allCategoryIds.includes(id)) {
            btn.classList.add('selected');
            let checkbox = document.querySelector(`input[name="categories"][value="${id}"]`);
            if (!checkbox) {
              checkbox = document.createElement('input');
              checkbox.type = 'checkbox';
              checkbox.name = 'categories';
              checkbox.value = id;
              checkbox.style.display = 'none';
              document.getElementById('categories').appendChild(checkbox);
            }
            checkbox.checked = true;
          }
        });
        checkForm();
      }, 500);

      const titleElement = document.querySelector(".create-article-title");
      if (titleElement) titleElement.textContent = "Chỉnh sửa bài viết";
      createBtn.textContent = "Cập nhật bài viết";
      createBtn.disabled = false;
    } catch (err) {
      console.error("❌ Lỗi khi tải bài viết:", err);
      alert("Không thể tải dữ liệu bài viết!");
    }
  }

  /* -------------------- Gửi bài viết (POST hoặc PUT) -------------------- */
  createBtn.addEventListener("click", async () => {
    if (createBtn.disabled) return;

    const checked = Array.from(
      document.querySelectorAll("input[name='categories']:checked")
    );
    if (!checked.length) return alert("Vui lòng chọn ít nhất một danh mục");

    const main_category_id = parseInt(checked[0].value, 10);
    const sub_categories = checked.slice(1).map((c) => parseInt(c.value, 10));

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const content = contentInput.value.trim();
    const image_url =
      document.getElementById("coverUrl").value.trim() ||
      coverPreview.src ||
      "";

    const status = role === "admin" ? "published" : "pending";
    const route = role === "admin" ? "/admin/articles" : "/author/articles";

    const data = {
      title,
      description,
      content,
      main_category_id,
      sub_categories,
      image_url,
      status,
    };

    try {
      const method = editId ? "PUT" : "POST";
      const endpoint = editId
        ? `${API_BASE}${route}/${editId}`
        : `${API_BASE}${route}`;

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (res.ok) {
        alert(
          editId
            ? "Cập nhật bài viết thành công!"
            : "Tạo bài viết thành công!"
        );
        window.location.href = "authorinfo.html";
      } else {
        console.error("Lỗi server:", result);
        alert(result.message || "Không thể lưu bài viết!");
      }
    } catch (err) {
      console.error("Lỗi kết nối:", err);
      alert("Không kết nối được server.");
    }
  });
});