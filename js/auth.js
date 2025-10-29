document.addEventListener("DOMContentLoaded", async () => {
  const authArea = document.getElementById("authArea");
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  if (!authArea) return;

  function renderAuth() {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!token || !user) {
      authArea.innerHTML = `<a href="formlogin.html" class="login-btn">Đăng nhập</a>`;
    } else {
      // Get avatar URL or use default
      const avatarUrl = user.avatar_url || "https://i.pravatar.cc/40";
      const targetPage = user.role === "admin" ? "formadmin.html" : "formprofile.html";
      
      authArea.innerHTML = `
        <div class="dropdown">
          <a href="${targetPage}" class="d-flex align-items-center text-decoration-none dropdown-toggle" data-bs-toggle="dropdown" style="color: var(--color-white);">
            <img src="${avatarUrl}" alt="User" class="rounded-circle me-2" style="width: 40px; height: 40px; object-fit: cover;" />
          </a>
          <ul class="dropdown-menu dropdown-menu-end bg-dark">
            <li><a class="dropdown-item text-light" href="${targetPage}">Tài khoản</a></li>
            <li><hr class="dropdown-divider" style="border-color: rgba(255,255,255,0.1);"></li>
            <li><a class="dropdown-item text-light" href="#" id="headerLogoutBtn">Đăng xuất</a></li>
          </ul>
        </div>
      `;
      
      // Wire up logout button
      const logoutBtn = document.getElementById("headerLogoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
          e.preventDefault();
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "index.html";
        });
      }
    }
  }
  // --- Menu toggle cho mobile ---
  if (menuToggle && mobileMenu) {
    const headerNav = document.querySelector(".header-nav");
    
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();

      // Chỉ copy navigation menu 1 lần duy nhất
      if (!mobileMenu.dataset.populated && headerNav) {
        mobileMenu.innerHTML = headerNav.innerHTML;
        mobileMenu.dataset.populated = "true";
      }

      // Hiển thị / ẩn menu
      mobileMenu.classList.toggle("active");
    });

    // Click ra ngoài thì ẩn menu
    document.addEventListener("click", (e) => {
      if (!mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        mobileMenu.classList.remove("active");
      }
    });

    // Khi resize về desktop thì ẩn menu
    window.addEventListener("resize", () => {
      if (window.innerWidth > 992) {
        mobileMenu.classList.remove("active");
      }
    });
  }
  renderAuth();
});