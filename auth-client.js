
(() => {
  const api = window.PORTFOLIO_AUTH_API;
  const SESSION_KEY = "portfolio_admin_session";

  if (!api || api.includes("REPLACE-WITH-YOUR-WORKER")) {
    console.error("Portfolio authentication API is not configured.");
    return;
  }

  const getToken = () => sessionStorage.getItem(SESSION_KEY);

  async function request(path, options = {}) {
    const token = getToken();

    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${api}${path}`, {
      ...options,
      headers
    });
  }

  window.PortfolioAuth = {
    async me() {
      const response = await request("/auth/me");

      if (!response.ok) return null;

      const result = await response.json();
      return result.authenticated ? result : null;
    },

    login() {
      window.location.href = `${api}/auth/login`;
    },

    async logout() {
      try {
        await request("/auth/logout", {
          method: "POST",
          body: "{}"
        });
      } finally {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = "signin.html";
      }
    }
  };

  document.addEventListener("DOMContentLoaded", async () => {
    // Process the one-time login code returned by GitHub.
    const params = new URLSearchParams(window.location.hash.slice(1));
    const loginCode = params.get("login_code");

    if (loginCode) {
      // Remove the code from the address bar immediately.
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );

      try {
        const response = await fetch(`${api}/auth/exchange`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: loginCode })
        });

        const result = await response.json();

        if (!response.ok || !result.sessionToken) {
          throw new Error(result.error || "Login exchange failed.");
        }

        sessionStorage.setItem(SESSION_KEY, result.sessionToken);
      } catch (error) {
        console.error("Authentication exchange failed:", error);
        alert("Sign-in failed. Please try again.");
        window.location.replace("signin.html");
        return;
      }
    }

    // GitHub login button
    const loginButton = document.querySelector("[data-github-login]");

    if (loginButton) {
      loginButton.disabled = false;
      loginButton.addEventListener("click", () => {
        window.PortfolioAuth.login();
      });
    }

    // Protect the admin dashboard
    if (document.body.dataset.protectedPage === "admin") {
      const status = document.querySelector("[data-auth-status]");

      try {
        const user = await window.PortfolioAuth.me();

        if (!user) {
          window.location.replace("signin.html");
          return;
        }

        if (status) {
          status.textContent = `Signed in as @${user.githubLogin}`;
        }

        document.documentElement.classList.add("admin-authenticated");
      } catch (error) {
        console.error("Authentication check failed:", error);

        if (status) {
          status.textContent = "Could not verify sign-in. Check the authentication service.";
        }
      }
    }

    // Logout buttons
    document.querySelectorAll("[data-github-logout]").forEach(button => {
      button.addEventListener("click", () => {
        window.PortfolioAuth.logout();
      });
    });
  });
})();
