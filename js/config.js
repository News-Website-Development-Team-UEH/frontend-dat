window.API_BASE = "https://news-website-deploy-iykm.onrender.com";

/* -------------------- Common Category Functions -------------------- */
async function fetchCategories() {
  try {
    console.log("Fetching categories...");
    const res = await fetch(`${API_BASE}/categories`);
    console.log("Categories response:", res);
    if (!res.ok) throw new Error("Không lấy được categories");
    const { data } = await res.json();
    console.log("Categories data:", data);
    return data || [];
  } catch (e) {
    console.error("Categories error:", e);
    return [];
  }
}

async function renderCategories() {
  const categories = await fetchCategories();
  const categoriesList = document.getElementById("categoriesList");
  
  if (!categoriesList) return;
  
  if (!Array.isArray(categories) || categories.length === 0) {
    categoriesList.innerHTML = "<span>No categories available</span>";
    return;
  }
  
  categoriesList.innerHTML = categories
    .map((c) => `<a href="formcategory.html?id=${c.id}" class="nav-link">${c.name}</a>`)
    .join("");
}