try {
  const saved = localStorage.getItem("airoure-theme");
  document.documentElement.dataset.theme = saved || "dark";
} catch {
  document.documentElement.dataset.theme = "light";
}
