/* terminal + project filter */
(() => {
  const out = document.getElementById("term-out");
  const input = document.getElementById("term-in");
  const names = [...document.querySelectorAll(".card h3")].map(h => h.textContent);
  const cmds = {
    help: "whoami, projects, stack, contact, clear",
    whoami: "Kahlz. I build things that run on their own.",
    projects: names.join("\n"),
    stack: "JavaScript, Python, Next.js, React, Android WebView",
    contact: "kahlz@users.noreply.github.com\ngithub.com/Kahlz"
  };
  const run = raw => {
    const c = raw.trim().toLowerCase();
    if (!c) return;
    if (c === "clear") { out.textContent = ""; return; }
    out.textContent += `\n$ ${c}\n${Object.hasOwn(cmds, c) ? cmds[c] : "command not found. try: help"}`;
    out.scrollTop = out.scrollHeight;
  };
  document.getElementById("term-form").addEventListener("submit", e => { e.preventDefault(); run(input.value); input.value = ""; });
  document.querySelectorAll(".term__keys button").forEach(b => b.addEventListener("click", () => run(b.textContent)));
  const filters = document.querySelectorAll(".filters button");
  filters.forEach(b => b.addEventListener("click", () => {
    filters.forEach(x => x.setAttribute("aria-pressed", x === b));
    document.querySelectorAll(".card").forEach(c => c.hidden = b.dataset.f !== "all" && c.dataset.kind !== b.dataset.f);
  }));
})();
