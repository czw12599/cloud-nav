// 必应每日壁纸：代理 Bing HPImageArchive，返回最近 8 天壁纸（无需 Key）
// 边缘缓存 1 小时；异常兜底永远返回 JSON。
export async function onRequestGet(context) {
  try {
    const cache = caches.default;
    const cacheKey = new Request("https://bing-wallpaper-cache.local/daily", { method: "GET" });
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch (e) { /* 缓存不可用就直连上游 */ }

    const api = "https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    let res;
    try {
      res = await fetch(api, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; CloudNav wallpaper)", Accept: "application/json" },
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return Response.json({ error: "upstream " + res.status }, { status: 502 });
    const j = await res.json();
    const items = (j.images || []).map((im) => {
      const base = "https://www.bing.com" + (im.urlbase || "");
      const d = im.startdate || "";
      return {
        url: base + "_1920x1080.jpg",
        thumb: base + "_400x240.jpg",
        date: d.length === 8 ? d.slice(4, 6) + "-" + d.slice(6, 8) : d,
        title: im.title || im.copyright || "",
      };
    });
    const out = Response.json({ items }, { headers: { "Cache-Control": "public, max-age=3600" } });
    try {
      context.waitUntil(cache.put(cacheKey, out.clone()));
    } catch (e) { /* 缓存写失败不影响返回 */ }
    return out;
  } catch (e) {
    return Response.json({ error: "internal" }, { status: 502 });
  }
}
