// 登录页：GET 显示毛玻璃登录界面（样式仿用户提供的参考图），POST 校验账号密码并发签名 Cookie
const COOKIE_NAME = "nav_session";
const MAX_AGE = 7 * 24 * 3600; // 7 天

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(payload, pass) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pass),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return b64urlEncode(String.fromCharCode(...new Uint8Array(sig)));
}

function loginPage(error, next) {
  const errHtml = error
    ? `<div class="error">${error}</div>`
    : "";
  const nextVal = (next || "/").replace(/"/g, "&quot;");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>登录 · 网址导航</title>
<link rel="icon" href="/favicon.ico">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { height: 100%; }
  body {
    font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif;
    min-height: 100vh;
    display: flex; align-items: center; justify-content: center;
    background:
      radial-gradient(900px 600px at 18% 30%, rgba(64, 145, 150, .45), rgba(64, 145, 150, 0) 60%),
      radial-gradient(1000px 700px at 85% 80%, rgba(30, 80, 110, .35), rgba(30, 80, 110, 0) 60%),
      linear-gradient(135deg, #2c4a4e 0%, #16283d 55%, #0a1526 100%);
    background-color: #101f31;
    padding: 20px;
  }
  .card {
    width: min(400px, 92vw);
    padding: 42px 36px 38px;
    background: rgba(255, 255, 255, .07);
    border: 1px solid rgba(255, 255, 255, .38);
    border-radius: 24px;
    backdrop-filter: blur(18px) saturate(140%);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    box-shadow: 0 24px 60px rgba(0, 0, 0, .35);
  }
  h1 { color: #fff; font-size: 30px; font-weight: 700; letter-spacing: 1px; }
  .sub { color: rgba(255, 255, 255, .85); font-size: 15px; margin-top: 8px; }
  form { margin-top: 40px; }
  .field { position: relative; margin-bottom: 20px; }
  .field svg {
    position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
    width: 20px; height: 20px; stroke: rgba(255, 255, 255, .75); fill: none;
    stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round;
    pointer-events: none;
  }
  .field input {
    width: 100%; height: 50px;
    padding: 0 14px 0 46px;
    background: rgba(10, 20, 35, .28);
    border: 1px solid rgba(255, 255, 255, .45);
    border-radius: 12px;
    color: #fff; font-size: 15px;
    outline: none;
    transition: border-color .2s, background .2s;
  }
  .field input::placeholder { color: rgba(255, 255, 255, .65); }
  .field input:focus {
    border-color: rgba(64, 224, 200, .9);
    background: rgba(10, 20, 35, .4);
  }
  button {
    width: 100%; height: 52px; margin-top: 14px;
    border: none; border-radius: 999px;
    background: linear-gradient(90deg, #17b6e6 0%, #23d98d 100%);
    color: #fff; font-size: 16px; font-weight: 700; letter-spacing: 4px;
    cursor: pointer;
    box-shadow: 0 10px 26px rgba(35, 217, 141, .35);
    transition: transform .15s, box-shadow .15s, filter .15s;
  }
  button:hover { filter: brightness(1.06); box-shadow: 0 12px 30px rgba(35, 217, 141, .45); }
  button:active { transform: scale(.985); }
  .remember {
    display: flex; align-items: center; gap: 8px;
    margin: 2px 0 4px 2px;
    color: rgba(255, 255, 255, .85); font-size: 14px;
    cursor: pointer; user-select: none;
  }
  .remember input {
    appearance: none; -webkit-appearance: none;
    width: 18px; height: 18px; flex: none;
    border: 1px solid rgba(255, 255, 255, .55);
    border-radius: 5px;
    background: rgba(10, 20, 35, .28);
    cursor: pointer; position: relative; outline: none;
    transition: background .15s, border-color .15s;
  }
  .remember input:checked {
    background: linear-gradient(135deg, #17b6e6, #23d98d);
    border-color: transparent;
  }
  .remember input:checked::after {
    content: ""; position: absolute; left: 5px; top: 2px;
    width: 5px; height: 9px;
    border: solid #fff; border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  .error {
    margin-top: 22px; padding: 10px 14px;
    background: rgba(255, 77, 79, .16);
    border: 1px solid rgba(255, 77, 79, .55);
    border-radius: 10px;
    color: #ffb3b4; font-size: 14px; text-align: center;
  }
</style>
</head>
<body>
  <div class="card">
    <h1>欢迎回来</h1>
    <div class="sub">登录你的网址导航</div>
    ${errHtml}
    <form method="POST" action="/login" autocomplete="on">
      <input type="hidden" name="next" value="${nextVal}">
      <div class="field">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-3.6 4.5-5.4 8-5.4s6.5 1.8 8 5.4"/></svg>
        <input type="text" name="username" placeholder="用户名" autocomplete="username" required>
      </div>
      <div class="field">
        <svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.4"/></svg>
        <input type="password" name="password" placeholder="密码" autocomplete="current-password" required>
      </div>
      <label class="remember">
        <input type="checkbox" name="remember" value="1">
        <span>7 天免登录</span>
      </label>
      <button type="submit">登 录</button>
    </form>
  </div>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const next = url.searchParams.get("next") || "/";
  return new Response(loginPage("", next), {
    headers: { "Content-Type": "text/html; charset=UTF-8" },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = env.NAV_USER;
  const pass = env.NAV_PASS;
  if (!user || !pass) {
    return new Response("登录尚未配置", { status: 503 });
  }
  const form = await request.formData();
  const u = (form.get("username") || "").toString();
  const p = (form.get("password") || "").toString();
  let next = (form.get("next") || "/").toString();
  if (!next.startsWith("/") || next.startsWith("//")) next = "/";

  if (u !== user || p !== pass) {
    // 失败时稍作延迟，防暴力猜测
    await new Promise((r) => setTimeout(r, 700));
    return new Response(loginPage("用户名或密码不正确", next), {
      status: 401,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  }

  const remember = form.get("remember") === "1";
  // 勾选：Cookie 存 7 天；不勾选：会话 Cookie（关掉浏览器即失效），签名最长 12 小时兜底
  const lifetime = remember ? MAX_AGE : 12 * 3600;
  const exp = Math.floor(Date.now() / 1000) + lifetime;
  const payload = `${user}|${exp}`;
  const token = b64urlEncode(payload) + "." + (await sign(payload, pass));
  const cookie =
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax` +
    (remember ? `; Max-Age=${MAX_AGE}` : "");
  return new Response(null, {
    status: 302,
    headers: { Location: next, "Set-Cookie": cookie },
  });
}
