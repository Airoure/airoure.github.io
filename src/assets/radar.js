const paths = {
  selected: "items?mode=selected&window=24h&limit=3",
  hot: "hot-topics",
  daily: "dailies/latest",
  products: "items?category=ai-products&limit=3",
};
const radar = document.querySelector("#radar");
const results = radar.querySelector("#radar-results");
const status = radar.querySelector('[role="status"]');
const tabs = radar.querySelector(".radar-tabs");
const refresh = radar.querySelector("#radar-refresh");
const cache = new Map();
let active = "selected";
let retryAt = 0;
let timer;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function link(text, href) {
  const url = new URL(href);
  if (!["https:", "http:"].includes(url.protocol)) throw Error("Invalid URL");
  const a = element("a", text);
  a.href = url.href;
  a.target = "_blank";
  a.rel = "noreferrer";
  return a;
}

function render(feed, data) {
  const report = data.report;
  const items = feed === "daily"
    ? [{ title: report.lead.title, links: report.links }]
    : data.items.slice(0, 3);
  return items.map((item, index) => {
    const row = element("div", "");
    const body = element("div", "");
    const meta = element("small", "");
    const source = item.source?.name || "原文";
    if (report) {
      meta.append(report.date + " · AIHOT 日报");
    } else {
      if (item.links.original) meta.append(link(source, item.links.original));
      else meta.append(source);
      meta.append("  ·  ", link("AIHOT", item.links.aihot));
    }
    body.append(link(item.title, item.links.original || item.links.aihot), meta);
    row.append(element("b", String(item.rank ?? index + 1).padStart(2, "0")), body,
      link(report ? "阅读日报 ↗" : "详情 ↗", item.links.aihot));
    return row;
  });
}

async function load(feed) {
  const response = await fetch("https://aihot.news/api/v1/" + paths[feed], {
    credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(12000),
  });
  if (response.status === 429) {
    retryAt = Date.now() + 1000 * Math.max(60, Number(response.headers.get("Retry-After")) || 60);
  }
  if (!response.ok) throw Error("Feed unavailable");
  return render(feed, await response.json());
}

async function show(feed) {
  active = feed;
  clearTimeout(timer);
  for (const button of tabs.children)
    button.setAttribute("aria-pressed", String(button.dataset.feed === feed));
  results.replaceChildren();
  refresh.disabled = true;
  let entry = cache.get(feed);
  if (!entry || Date.now() >= entry.until) {
    if (Date.now() < retryAt) {
      status.textContent = "请求频繁，请稍后刷新";
      timer = setTimeout(() => refresh.disabled = false, retryAt - Date.now());
      return;
    }
    status.textContent = "正在读取资讯…";
    entry = { until: Infinity, promise: load(feed) };
    cache.set(feed, entry);
  }
  try {
    const rows = await entry.promise;
    if (!entry.time) {
      entry.time = new Date().toLocaleTimeString("zh-CN", { hour:"2-digit", minute:"2-digit" });
      entry.until = Date.now() + 60000;
    }
    if (active !== feed) return;
    results.replaceChildren(...rows);
    status.textContent = rows.length ? "读取于 " + entry.time : "暂无相关资讯";
  } catch {
    entry.until = Math.max(Date.now() + 60000, retryAt);
    if (active !== feed) return;
    status.textContent = "暂时无法读取，请稍后重试或访问 AIHOT";
  }
  timer = setTimeout(() => refresh.disabled = false, entry.until - Date.now());
}

refresh.onclick = () => show(active);
for (const button of tabs.children) button.onclick = () => show(button.dataset.feed);
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  tabs.hidden = refresh.hidden = false;
  show(active);
}, { rootMargin: "150px" });
observer.observe(radar);
