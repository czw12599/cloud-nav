// 整站登录保护：校验登录页发出的签名 Cookie（nav_session）
// 用户名/密码仍来自 Pages 环境变量 NAV_USER / NAV_PASS，代码里不存明文
const COOKIE_NAME = "nav_session";

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str) {
  const s = str.replace(/-/g, "+").replace(/_/g, "/");
  return atob(s + "=".repeat((4 - (s.length % 4)) % 4));
}

async function hmacKey(pass) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pass),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function sign(payload, pass) {
  const key = await hmacKey(pass);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return b64urlEncode(String.fromCharCode(...new Uint8Array(sig)));
}

async function verifyToken(token, user, pass) {
  if (!token || !token.includes(".")) return false;
  const [payloadB64, sig] = token.split(".");
  let payload;
  try {
    payload = b64urlDecode(payloadB64);
  } catch {
    return false;
  }
  const [u, expStr] = payload.split("|");
  if (u !== user) return false;
  const exp = parseInt(expStr, 10);
  if (!exp || Date.now() / 1000 > exp) return false;
  const expected = await sign(payload, pass);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const user = env.NAV_USER;
  const pass = env.NAV_PASS;
  // 环境变量还没配好时先放行，避免把站点锁死；配好后自动生效
  if (!user || !pass) return next();

  const url = new URL(request.url);
  // 登录页本身放行
  if (url.pathname === "/login") return next();

  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(new RegExp("(?:^|;\\s*)" + COOKIE_NAME + "=([^;]+)"));
  if (m && (await verifyToken(decodeURIComponent(m[1]), user, pass))) {
    return next();
  }
  const target = "/login?next=" + encodeURIComponent(url.pathname + url.search);
  return Response.redirect(new URL(target, request.url), 302);
}
