const SESSION_COOKIE = "portfolio_admin_session";
const SESSION_TTL = 60 * 60 * 8;
const STATE_TTL = 60 * 10;

function corsHeaders(origin, env) {
  const allowed = env.SITE_ORIGIN;
  if (!origin || origin !== allowed) return {};
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
  });
}

function randomToken(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return [...data].map(v => v.toString(16).padStart(2, "0")).join("");
}

function cookieValue(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const part = cookie.split(";").map(x => x.trim()).find(x => x.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
}

function cookieHeader(value, maxAge = SESSION_TTL) {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`;
}

function clearCookieHeader() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`;
}

async function githubRequest(url, token) {
  return fetch(url, {
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "StudentPortfolio-Admin"
    }
  });
}

async function getSession(request, env) {
  const id = cookieValue(request, SESSION_COOKIE);
  if (!id) return null;
  const raw = await env.SESSIONS.get(`session:${id}`);
  if (!raw) return null;
  try { return { id, ...JSON.parse(raw) }; } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      if (!cors["Access-Control-Allow-Origin"]) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "portfolio-admin-auth" });
    }

    if (url.pathname === "/auth/login" && request.method === "GET") {
      const state = randomToken(24);
      await env.SESSIONS.put(`state:${state}`, "1", { expirationTtl: STATE_TTL });
      const callback = `${url.origin}/auth/callback`;
      const authorize = new URL("https://github.com/login/oauth/authorize");
      authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      authorize.searchParams.set("redirect_uri", callback);
      authorize.searchParams.set("scope", "read:user");
      authorize.searchParams.set("state", state);
      return Response.redirect(authorize.toString(), 302);
    }

    if (url.pathname === "/auth/callback" && request.method === "GET") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const validState = state ? await env.SESSIONS.get(`state:${state}`) : null;
      if (!code || !state || !validState) return new Response("Invalid or expired sign-in state.", { status: 400 });
      await env.SESSIONS.delete(`state:${state}`);

      const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code })
      });
      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) return new Response("GitHub token exchange failed.", { status: 502 });

      const userResponse = await githubRequest("https://api.github.com/user", tokenData.access_token);
      const user = await userResponse.json();
      if (!userResponse.ok || user.login?.toLowerCase() !== env.ADMIN_GITHUB_LOGIN.toLowerCase()) {
        return new Response("This GitHub account is not authorized to manage this portfolio.", { status: 403 });
      }

      const sessionId = randomToken(32);
      await env.SESSIONS.put(`session:${sessionId}`, JSON.stringify({
        githubLogin: user.login,
        githubId: user.id,
        createdAt: Date.now()
      }), { expirationTtl: SESSION_TTL });

      return new Response(null, {
        status: 302,
        headers: {
          "Location": `${env.SITE_ORIGIN}/admin.html`,
          "Set-Cookie": cookieHeader(sessionId),
          "Cache-Control": "no-store"
        }
      });
    }

    if (url.pathname === "/auth/me" && request.method === "GET") {
      const session = await getSession(request, env);
      if (!session) return json({ authenticated: false }, 401, cors);
      return json({ authenticated: true, githubLogin: session.githubLogin }, 200, cors);
    }

    if (url.pathname === "/auth/logout" && request.method === "POST") {
      const session = await getSession(request, env);
      if (session) await env.SESSIONS.delete(`session:${session.id}`);
      return json({ ok: true }, 200, { ...cors, "Set-Cookie": clearCookieHeader() });
    }

    return json({ error: "Not found" }, 404, cors);
  }
};
