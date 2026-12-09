// 在线壁纸：代理 Wallhaven 搜索 API（仅 SFW），给导航页壁纸面板供图
// 参数走白名单，避免被当成开放代理。
// Wallhaven 对机房共享 IP 限流较严：成功结果在边缘缓存 30 分钟，
// 遇 429 自动重试 3 次；若 Pages 环境变量配了 WALLHAVEN_KEY 会自动带上。
const SORTINGS = ["toplist", "date_added", "random", "views", "favorites", "relevance"];
const CATS = ["111", "110", "101", "011", "100", "010", "001"];

export async function onRequestGet(context) {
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
  if (env && env.WALLHAVEN_KEY) api.searchParams.set("apikey", env.WALLHAVEN_KEY);

  const cacheable = sorting !== "random";
  const cache = caches.default;
  const cacheKey = new Request(api.toString(), { method: "GET" });
  if (cacheable) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  let lastStatus = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 1600 * attempt));
    let res;
    try {
      res = await fetch(api.toString(), {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; CloudNav wallpaper)", Accept: "application/json" },
      });
    } catch (e) {
      lastStatus = -1;
      continue;
    }
    if (res.status === 429) {
      lastStatus = 429;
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
    if (cacheable) context.waitUntil(cache.put(cacheKey, out.clone()));
    return out;
  }
  return Response.json({ error: lastStatus === 429 ? "upstream 429" : "fetch failed" }, { status: 502 });
}
