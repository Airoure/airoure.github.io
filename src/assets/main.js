const toggle = document.querySelector(".theme-toggle");
function updateThemeLabel() {
  const label =
    document.documentElement.dataset.theme === "dark"
      ? "切换浅色模式"
      : "切换深色模式";
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
}
updateThemeLabel();
toggle.addEventListener("click", () => {
  const next =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("airoure-theme", next);
  } catch {}
  updateThemeLabel();
});
const search = document.querySelector("#search");
if (search) {
  const rows = [...document.querySelectorAll(".post-row")];
  const filters = [...document.querySelectorAll(".filter")];
  const empty = document.querySelector("#empty-state");
  const reset = document.querySelector("#reset-search");
  let posts = null;
  let tag = "";
  const searchReady = fetch("/assets/posts.json")
    .then((r) => {
      if (!r.ok) throw new Error("Search index unavailable");
      return r.json();
    })
    .then((data) => {
      posts = data;
      apply();
    })
    .catch(() => {
      // Keep article navigation and title/summary filtering usable without the index.
      posts = rows.map((row) => ({
        slug: row.dataset.slug,
        title: row.textContent,
        description: "",
        search: "",
        tags: [...row.querySelectorAll(".post-tags span")].map(
          (el) => el.textContent,
        ),
      }));
      apply();
    });
  function apply() {
    if (!posts) return;
    const q = search.value.trim().toLocaleLowerCase();
    const visible = new Set(
      posts
        .filter(
          (p) =>
            (!tag || p.tags.includes(tag)) &&
            (!q ||
              [p.title, p.description, p.search, ...p.tags]
                .join(" ")
                .toLocaleLowerCase()
                .includes(q)),
        )
        .map((p) => p.slug),
    );
    rows.forEach((row) => {
      row.hidden = !visible.has(row.dataset.slug);
    });
    empty.hidden = visible.size > 0;
    if (posts.length) {
      empty.querySelector("h3").textContent = "没有找到相关文章";
      empty.querySelector("p").textContent = "换个关键词，或看看全部文章。";
    }
    reset.hidden = !(q || tag);
    document.querySelector("#search-status").textContent =
      `找到 ${visible.size} 篇文章`;
  }
  search.addEventListener("input", apply);
  filters.forEach((button) =>
    button.addEventListener("click", () => {
      tag = button.dataset.tag;
      filters.forEach((b) => {
        const active = b === button;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      apply();
    }),
  );
  reset.addEventListener("click", () => {
    search.value = "";
    filters[0].click();
    search.focus();
  });
}
