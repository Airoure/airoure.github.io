import { readFile, readdir, mkdir, writeFile, cp, rm } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const root = process.cwd();
const dist = path.join(root, "dist");
const site = JSON.parse(await readFile("site.json", "utf8"));
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const today = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
}).format(new Date());
const year = today.slice(0, 4);
const posts = [];
for (const filename of await readdir("articles")) {
  if (!filename.endsWith(".md")) continue;
  const { data, content } = matter(
    await readFile(path.join("articles", filename), "utf8"),
  );
  if (data.draft === true) continue;
  const slug = filename.slice(0, -3);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new Error(`文章文件名请使用小写英文、数字和连字符：${filename}`);
  const date =
    data.date instanceof Date
      ? data.date.toISOString().slice(0, 10)
      : String(data.date || "");
  if (
    !data.title ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error(`文章需要有效的 title 和 date：${filename}`);
  if (date > today) continue;
  if (
    data.tags != null &&
    (!Array.isArray(data.tags) || data.tags.some((t) => typeof t !== "string"))
  )
    throw new Error(`tags 必须是文字数组：${filename}`);
  const plain = content
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_>`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  posts.push({
    slug,
    title: String(data.title),
    date,
    description: String(data.description || plain.slice(0, 120)),
    tags: [...new Set(data.tags || [])],
    minutes: Math.max(1, Math.ceil(content.length / 500)),
    html: marked.parse(content),
    search: plain,
  });
}
posts.sort(
  (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
);
// All article validation completes before replacing generated output.
if (path.relative(root, dist) !== "dist")
  throw new Error("Output directory must be the project dist/ directory");
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp("src/assets", path.join(dist, "assets"), { recursive: true });
await writeFile(path.join(dist, ".nojekyll"), "");
const icon = (name, size = 20) => {
  const shapes = {
    arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
    moon: '<path d="M20 14a8 8 0 0 1-10-10A8 8 0 1 0 20 14Z"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4V4Zm9 3a3 3 0 0 1 3-3h4v15h-3a4 4 0 0 0-4 2"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
};
function layout(
  title,
  body,
  {
    active = "articles",
    description = site.description,
    canonical = "/",
    article = false,
  } = {},
) {
  const fullTitle = title
    ? `${title} · ${site.name}`
    : `${site.name} · ${site.description}`;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(fullTitle)}</title><meta name="description" content="${esc(description)}"><meta name="color-scheme" content="light dark"><link rel="canonical" href="${esc(site.url + canonical)}"><meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${article ? "article" : "website"}"><meta property="og:url" content="${esc(site.url + canonical)}"><link rel="icon" type="image/svg+xml" href="/assets/favicon.svg"><link rel="alternate" type="application/rss+xml" title="airoure 的博客" href="/feed.xml"><script src="/assets/theme.js"></script><link rel="stylesheet" href="/assets/style.css"><script defer src="/assets/main.js"></script></head><body><a class="skip-link" href="#main">跳到正文</a><div class="site-shell"><header class="site-header"><a class="brand" href="/" aria-label="airoure 首页"><svg width="34" height="34" viewBox="0 0 36 36" fill="var(--blue)" aria-hidden="true"><path d="M1 31 16 4h6L8 31zm12 0 10-19 12 19h-8l-4-7-4 7z"/></svg><span>${esc(site.name)}</span></a><nav aria-label="主导航"><a href="/" ${canonical === "/" ? 'aria-current="page"' : ""}>首页</a><a href="/#projects">项目</a><a href="/#radar">AI 雷达</a><a href="/#writing" ${article ? 'aria-current="page"' : ""}>文章</a><a href="/about/" ${active === "about" ? 'aria-current="page"' : ""}>关于</a><button class="theme-toggle" aria-label="切换深色模式" title="切换深色模式">${icon("moon")}</button></nav></header>${body}<footer class="site-footer"><span>© ${year} ${esc(site.name)}</span><div><a href="/feed.xml">RSS</a><span aria-hidden="true">/</span><a href="${esc(site.github)}" target="_blank" rel="noopener noreferrer">GitHub ${icon("arrow", 13)}</a></div></footer></div></body></html>`;
}
const formatDate = (date) => date.replaceAll("-", ".");
const card = (post) =>
  `<article class="post-row" data-slug="${post.slug}"><div class="post-meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span>${post.minutes} 分钟阅读</span></div><h2><a href="/posts/${post.slug}/">${esc(post.title)}${icon("arrow")}</a></h2><p>${esc(post.description)}</p><div class="post-tags">${post.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div></article>`;
const tags = [...new Set(posts.flatMap((p) => p.tags))];
const projects = JSON.parse(await readFile("projects.json", "utf8"));
const homepage = `<main id="main">
<section class="hero">
  <canvas id="space" aria-hidden="true"></canvas>
  <div class="bio">
    <div class="hello"><i></i> HELLO WORLD</div>
    <h1>你好，我是<strong>${esc(site.name)}<span>.</span></strong></h1>
    <p>${esc(site.description)}<b aria-hidden="true"></b></p>
    <div class="actions">
      <a href="#projects">探索项目 <span>↓</span></a>
      <a href="${esc(site.github)}"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1a11 11 0 0 0-3.5 21.4c.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.4 18.3 4.7 18.3 4.7c.6 1.6.2 2.8.1 3.1.7.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3c0 .4.2.7.8.6A11 11 0 0 0 12 1"/></svg>GitHub ${icon("arrow",15)}</a>
    </div>
  </div>
  <div class="controls"><a href="#projects"><span>↓</span> SCROLL</a><button id="motion" hidden>暂停动效</button></div>
</section>
<script defer src="/assets/space.js"></script>
<section id="projects"><span class="small-label">01 / PROJECTS</span><h2>我的项目</h2>
${projects.map(project => {
  if (!/^https?:\/\//.test(project.url)) throw Error("项目需要 HTTP(S) 链接");
  return `<a class="project" href="${esc(project.url)}"><div><h3>${esc(project.title)}</h3><p>${esc(project.description)}</p><div class="post-tags">${project.tags.map(t=>`<span>${esc(t)}</span>`).join("")}</div></div>${icon("arrow",30)}</a>`;
}).join("")}
</section>
<section id="radar" aria-labelledby="radar-title">
  <span class="small-label">02 / AI RADAR</span>
  <div class="radar-head">
    <h2 id="radar-title"><i aria-hidden="true"></i>AI 雷达</h2>
    <button id="radar-refresh" hidden>↻ 刷新</button>
  </div>
  <div class="radar-tabs" role="group" aria-label="资讯类别" hidden>
    <button data-feed="selected" aria-pressed="true">精选</button>
    <button data-feed="hot" aria-pressed="false">热榜</button>
    <button data-feed="daily" aria-pressed="false">日报</button>
    <button data-feed="products" aria-pressed="false">工具发现</button>
  </div>
  <div id="radar-results"></div>
  <div class="radar-foot"><span role="status"></span><a href="https://aihot.news/" rel="noreferrer" target="_blank">浏览 AIHOT ${icon("arrow",14)}</a></div>
</section>
<script type="module" src="/assets/radar.js"></script>
<section id="writing" class="writing" aria-labelledby="writing-title"><div class="section-heading"><div><span class="small-label">03 / WRITING</span><h2 id="writing-title">文章与学习笔记 <span class="count">${posts.length}</span></h2></div><label class="search-box">${icon("search", 17)}<span class="sr-only">搜索文章</span><input id="search" type="search" placeholder="搜索文章…" autocomplete="off"></label></div><div class="filter-bar" role="group" aria-label="按标签筛选"><button class="filter active" data-tag="" aria-pressed="true">全部文章</button>${tags.map((t) => `<button class="filter" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("")}</div><div id="post-list">${posts.map(card).join("")}</div><div id="empty-state" class="empty-state" ${posts.length ? "hidden" : ""}><div class="empty-icon">${icon("book", 30)}</div><h3>${posts.length ? "没有找到相关文章" : "第一篇，还在路上。"}</h3><p>${posts.length ? "换个关键词，或看看全部文章。" : "这里将收录我的文章与学习笔记。"}</p><button id="reset-search" class="text-link" hidden>查看全部文章 ${icon("arrow", 16)}</button></div><p id="search-status" class="sr-only" aria-live="polite"></p></section></main>`;
await writeFile(path.join(dist, "index.html"), layout("", homepage));
await mkdir(path.join(dist, "about"), { recursive: true });
await writeFile(
  path.join(dist, "about/index.html"),
  layout(
    "关于",
    `<main id="main" class="narrow-page"><a class="back-link" href="/">← 返回首页</a><p class="eyebrow">ABOUT</p><h1>关于我<span class="title-dot">.</span></h1><div class="about-note"><span class="profile-mark" aria-hidden="true">a.</span><div><h2>airoure</h2><p>我是 airoure，一个 AI 爱好者，也是一名程序员。</p><a class="text-link" href="${esc(site.github)}" target="_blank" rel="noopener noreferrer">在 GitHub 找到我 ${icon("arrow", 16)}</a></div></div></main>`,
    { active: "about", canonical: "/about/" },
  ),
);
for (const post of posts) {
  await mkdir(path.join(dist, "posts", post.slug), { recursive: true });
  const body = `<main id="main" class="narrow-page article-page"><a class="back-link" href="/#writing">← 全部文章</a><header class="article-header"><div class="post-meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span>${post.minutes} 分钟阅读</span></div><h1>${esc(post.title)}</h1><div class="post-tags">${post.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div></header><article class="prose">${post.html}</article><div class="article-end"><span>— airoure</span><a class="text-link" href="/#writing">返回文章列表 ${icon("arrow", 16)}</a></div></main>`;
  await writeFile(
    path.join(dist, "posts", post.slug, "index.html"),
    layout(post.title, body, {
      description: post.description,
      canonical: `/posts/${post.slug}/`,
      article: true,
    }),
  );
}
await writeFile(
  path.join(dist, "404.html"),
  layout(
    "页面未找到",
    '<main id="main" class="narrow-page not-found"><p class="eyebrow">404</p><h1>这一页走丢了。</h1><p>链接可能已更改，回到首页看看吧。</p><a class="text-link" href="/">返回首页 →</a></main>',
  ),
);
await writeFile(
  path.join(dist, "assets/posts.json"),
  JSON.stringify(posts.map(({ html, ...p }) => p)),
);
const rss = posts
  .map(
    (p) =>
      `<item><title>${esc(p.title)}</title><link>${site.url}/posts/${p.slug}/</link><guid>${site.url}/posts/${p.slug}/</guid><pubDate>${new Date(p.date + "T00:00:00+08:00").toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`,
  )
  .join("");
await writeFile(
  path.join(dist, "feed.xml"),
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.name)} 的博客</title><link>${site.url}/</link><description>${esc(site.description)}</description><language>zh-CN</language>${rss}</channel></rss>`,
);
await writeFile(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", "/about/", ...posts.map((p) => `/posts/${p.slug}/`)].map((p) => `<url><loc>${site.url}${p}</loc></url>`).join("")}</urlset>`,
);
await writeFile(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`,
);
console.log(`Built ${posts.length} published article(s) → dist/`);
