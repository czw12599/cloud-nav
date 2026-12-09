// 在线壁纸：代理 Wallhaven 搜索 API（仅 SFW），给导航页壁纸面板供图
// 参数走白名单，避免被当成开放代理。
// Wallhaven 对机房共享 IP 限流较严：成功结果在边缘缓存 30 分钟，
// 遇 429/超时自动重试；全程异常兜底，永远返回 JSON，不让上游或缓存故障变成 502 错误页。
// 若 Pages 环境变量配了 WALLHAVEN_KEY 会自动带上，走账号自有额度。
const SORTINGS = ["toplist", "date_added", "random", "views", "favorites", "relevance"];
const CATS = ["111", "110", "101", "011", "100", "010", "001"];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchUpstream(apiUrl) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    return await fetch(apiUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CloudNav wallpaper)", Accept: "application/json" },
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestGet(context) {
  try {
    const { request, env } = context;
    const p = new URL(request.url).searchParams;
    let cats = p.get("cats") || "111";
    if (!CATS.includes(cats)) cats = "111";
    let sorting = p.get("sorting") || "toplist";
    if (!SORTINGS.includes(sorting)) sorting = "toplist";
    let page = parseInt(p.get("page") || "1", 10);
    if (!page || page < 1) page = 1;
    if (page > 50) page = 50;
    const q = (p.get("q") || "").trim().slice(0, 60);

    const api = new URL("https://wallhaven.cc/api/v1/search");
    api.searchParams.set("categories", cats);
    api.searchParams.set("purity", "100");
    api.searchParams.set("sorting", sorting);
    api.searchParams.set("page", String(page));
    api.searchParams.set("atleast", "1920x1080");
    if (sorting === "toplist") api.searchParams.set("topRange", "1M");
    if (q) api.searchParams.set("q", q);
    // Key 优先读环境变量，其次读站点数据 links.json 里的 wallhavenKey（用户在壁纸面板里填、随「保存到网站」存入）
    let key = env && env.WALLHAVEN_KEY ? String(env.WALLHAVEN_KEY).trim() : "";
    if (!key && env && env.ASSETS) {
      try {
        const lr = await env.ASSETS.fetch(new URL("/links.json", request.url));
        if (lr.ok) {
          const d = await lr.json();
          if (d && d.wallhavenKey) key = String(d.wallhavenKey).trim();
        }
      } catch (e) {
        /* 读不到站点数据就按没 Key 处理 */
      }
    }
    if (key) api.searchParams.set("apikey", key);

    const cacheable = sorting !== "random";
    let cache = null;
    let cacheKey = null;
    if (cacheable) {
      try {
        cache = caches.default;
        cacheKey = new Request(api.toString(), { method: "GET" });
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      } catch (e) {
        cache = null;
      }
    }

    let lastError = "fetch failed";
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await sleep(1600 * attempt);
      let res;
      try {
        res = await fetchUpstream(api.toString());
      } catch (e) {
        lastError = "fetch failed";
        continue;
      }
      if (res.status === 429) {
        lastError = "upstream 429";
        continue;
      }
      if (!res.ok) return Response.json({ error: "upstream " + res.status }, { status: 502 });
      const j = await res.json();
      const items = (j.data || []).map((d) => ({
        id: d.id,
        path: d.path,
        thumb: d.thumbs && d.thumbs.large ? d.thumbs.large : "",
        res: d.resolution || "",
      }));
      const lastPage = j.meta && j.meta.last_page ? j.meta.last_page : page;
      const out = Response.json(
        { items, page, lastPage },
        { headers: { "Cache-Control": cacheable ? "public, max-age=1800" : "no-store" } }
      );
      if (cache && cacheKey) {
        try {
          context.waitUntil(cache.put(cacheKey, out.clone()));
        } catch (e) {
          /* 缓存写失败不影响本次返回 */
        }
      }
      return out;
    }
    return Response.json({ error: lastError }, { status: 502 });
  } catch (e) {
    return Response.json({ error: "internal" }, { status: 502 });
  }
}
