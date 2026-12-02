(() => {
  const api = window.PORTFOLIO_AUTH_API;
  if (!api || api.includes("REPLACE-WITH-YOUR-WORKER")) return;

  const request = (path, options = {}) => fetch(`${api}${path}`, {
    ...options,
    credentials: "include",
    headers: { ...(options.headers || {}), "Content-Type": "application/json" }
  });

  window.PortfolioAuth = {
    async me() {
      const response = await request("/auth/me");
      if (!response.ok) return null;
      const result = await response.json();
      return result.authenticated ? result : null;
    },
    login() { window.location.href = `${api}/auth/login`; },
    async logout() {
      await request("/auth/logout", { method: "POST", body: "{}" });
      window.location.href = "signin.html";
    }
  };

  document.addEventListener("DOMContentLoaded", async () => {
    const loginButton = document.querySelector("[data-github-login]");
    if (loginButton) {
      loginButton.disabled = false;
      loginButton.addEventListener("click", () => window.PortfolioAuth.login());
    }

    if (document.body.dataset.protectedPage === "admin") {
      const status = document.querySelector("[data-auth-status]");
      try {
        const user = await window.PortfolioAuth.me();
        if (!user) {
          window.location.replace("signin.html");
          return;
        }
        if (status) status.textContent = `Signed in as @${user.githubLogin}`;
        document.documentElement.classList.add("admin-authenticated");
      } catch {
        if (status) status.textContent = "Could not verify sign-in. Check the authentication service.";
      }
    }

    document.querySelectorAll("[data-github-logout]").forEach(button => {
      button.addEventListener("click", () => window.PortfolioAuth.logout());
    });
  });
})();
