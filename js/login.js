/* -------------------- Helper -------------------- */
async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || res.statusText);
  }
  return data;
}
/* -------------------- Auth API -------------------- */
async function functionLogin(username, password) {
  const result = await fetchJson(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  saveAuthData(result.token, result.user);
  return result;
}

async function functionRegister(username, email, password, fullName) {
  const result = await fetchJson(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password, full_name: fullName }),
  });

  saveAuthData(result.token, result.user);
  return result;
}

// Hàm lưu trữ Token và User
function saveAuthData(token, user) {
  if (token) {
    localStorage.setItem("token", token);
  }
  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
  }
}
// kiểm tra role
function redirectByRole(user) {
  const role = user?.role?.toLowerCase() || "reader";
  if (role === "admin") {
    location.href = "formadmin.html";
  } else {
    location.href = "index.html";
  }
}

/* -------------------- UI Logic -------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const loginTab = document.getElementById("registerTab");
  const registerTab = document.getElementById("registerTab");
  const backToLoginTab = document.getElementById("backToLoginTab");
  const loginFormContainer = document.getElementById("loginFormContainer");
  const registerFormContainer = document.getElementById("registerFormContainer");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");
  const googleBtn = document.querySelector(".social-btn:nth-of-type(2)");
  const messageBox = document.getElementById("message");

  // ---- Hàm hiển thị thông báo ----
  function showMessage(msg, type) {
    messageBox.textContent = msg;
    messageBox.className = `alert alert-${type}`;
    messageBox.classList.remove("d-none");

    // Tự động ẩn thông báo sau 5 giây
    setTimeout(() => {
      messageBox.classList.add("d-none");
    }, 5000);
  }
  // ---- Xử lý Callback từ Google ----
  function handleGoogleCallbackResult() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const userJson = urlParams.get("user");

    // Nếu không có token hoặc user thì bỏ qua
    if (!token || !userJson) return false;

    try {
      // Giải mã dữ liệu user (vì user bị encode trong URL)
      const decodedUser = decodeURIComponent(userJson);
      const user = JSON.parse(decodedUser);

      // Lưu token & user
      saveAuthData(token, user);

      console.log("Google login success:", user);

      // Điều hướng tùy theo role
      redirectByRole(user);

      // Trả true để dừng script
      return true;
    } catch (error) {
      console.error("Error parsing user info:", error);
      return false;
    }
  }

  // --- Xử lý login callback từ Google ---
  window.addEventListener("load", () => {
    const handled = handleGoogleCallbackResult();
    if (handled) {
      console.log("Đã xử lý Google login callback");
    }
  });

  // ---- Google Login ----
  googleBtn?.addEventListener("click", () => {
    // Redirect browser đến endpoint Google Auth của backend
    window.location.href = `${API_BASE}/auth/google`;
  });

  // ---- Tab chuyển form ----
  loginTab?.addEventListener("click", (e) => {
    e.preventDefault();
    if (loginFormContainer) loginFormContainer.style.display = "block";
    if (registerFormContainer) registerFormContainer.style.display = "none";
  });

  registerTab?.addEventListener("click", (e) => {
    e.preventDefault();
    if (loginFormContainer) loginFormContainer.style.display = "none";
    if (registerFormContainer) registerFormContainer.style.display = "block";
  });

  backToLoginTab?.addEventListener("click", (e) => {
    e.preventDefault();
    if (loginFormContainer) loginFormContainer.style.display = "block";
    if (registerFormContainer) registerFormContainer.style.display = "none";
  });

  // ---- Quên mật khẩu (placeholder - chưa implement) ----
  forgotPasswordLink?.addEventListener("click", (e) => {
    e.preventDefault();
    showMessage("Tính năng quên mật khẩu đang được phát triển", "info");
  });

  // ---- Submit Login ----
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    
    // Check if email or username
    const username = email.includes('@') ? '' : email;
    const emailField = email.includes('@') ? email : '';

    try {
      const res = await functionLogin(username, password);
      showMessage(res.message || "Đăng nhập thành công!", "success");
      setTimeout(() => redirectByRole(res.user), 1000);
    } catch (err) {
      showMessage(err.message, "danger");
    }
  });

  // ---- Submit Register ----
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const fullName = document.getElementById("regFullName").value.trim();
    const password = document.getElementById("regPassword").value.trim();

    try {
      const res = await functionRegister(username, email, password, fullName);
      showMessage(res.message, "success");

      // chuyển sang login form sau khi đăng ký
      setTimeout(() => {
        if (registerFormContainer) registerFormContainer.style.display = "none";
        if (loginFormContainer) loginFormContainer.style.display = "block";
      }, 1500);
    } catch (err) {
      showMessage(err.message, "danger");
    }
  });
});