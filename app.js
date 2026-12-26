/* data: GitHub Actions builds data.json; falls back to live API */
(async () => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* repo record */
  const fetchRepos = async () => {
    const r = await fetch("data.json");
    if (r.ok) {
      const d = await r.json();
      return Array.isArray(d) ? d : (d.repos || []);
    }
    const api = await fetch("https://api.github.com/users/Kahlz/repos?per_page=100");
    if (!api.ok) throw new Error("no record available");
    return api.json();
  };

  const trail = document.querySelector("[data-work]");
  const projEl = document.querySelector("[data-projects]");
  const stamp = document.getElementById("last-pushed");

  try {
    const repos = (await fetchRepos())
      .filter(r => !r.fork)
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
    const latest = repos[0]?.pushed_at;

    if (latest) {
      stamp.textContent = "last pushed " + new Date(latest).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    }

    trail.innerHTML = "";
    const spine = document.createElement("ol");
    spine.className = "trail__list";
    spine.setAttribute("role", "list");
    repos.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "trail__row" + (i === 0 ? " trail__row--current" : "");
      li.innerHTML =
        `<a class="trail__name" href="${r.html_url}">${r.name}</a>` +
        (r.description ? `<span class="trail__desc">${r.description}</span>` : "") +
        `<span class="trail__time measured">${new Date(r.pushed_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</span>` +
        (r.stargazers_count ? `<span class="trail__meta measured">${r.stargazers_count}★</span>` : "");
      spine.appendChild(li);
    });
    trail.appendChild(spine);

    /* projects: curated list from data.json */
    if (projEl) {
      let projects = [];
      try {
        const dr = await fetch("data.json");
        if (dr.ok) projects = (await dr.json()).projects || [];
      } catch { projects = []; }
      if (projects.length) {
        projEl.innerHTML = "";
        const ol = document.createElement("ol");
        ol.className = "trail__list";
        ol.setAttribute("role", "list");
        projects.forEach((p, i) => {
          const li = document.createElement("li");
          li.className = "trail__row" + (i === 0 ? " trail__row--current" : "");
          li.innerHTML =
            `<a class="trail__name" href="${p.url}">${p.name}</a>` +
            `<span class="trail__desc">${p.desc}</span>` +
            `<span class="trail__meta measured">${p.lang || ""}</span>`;
          ol.appendChild(li);
        });
        projEl.appendChild(ol);
      }
    }

    if (!reduce && repos.length) {
      anime({
        targets: ".trail__row",
        opacity: [0, 1],
        translateY: ["8px", "0px"],
        delay: anime.stagger(60),
        duration: 400,
        easing: "easeOutQuad",
        begin: () => document.querySelectorAll(".trail__row").forEach(el => el.style.opacity = "0"),
      });
    }
  } catch {
    trail.innerHTML = '<p class="trail__empty measured">no record on file</p>';
  }

  /* mascot: continuous scroll parallax, anime.js */
  const mascot = document.querySelector("[data-mascot]");
  if (mascot && !reduce) {
    const img = mascot.querySelector("img");
    anime({
      targets: img,
      translateY: ["0%", "40%"],
      ease: "linear",
      duration: 9000,
      direction: "alternate",
      loop: true,
    });
    /* scroll-linked parallax: mascot drifts relative to page scroll */
    const img = mascot.querySelector("img");
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const t = (y % 600) / 600;           /* 0→1 over 600px, repeats */
        img.style.transform = `translateY(${Math.sin(t * Math.PI * 2) * 14}px)`;
        ticking = false;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    /* halo pulse on mascot label */
    anime({
      targets: ".hero__mascot-label",
      opacity: [0.6, 1],
      duration: 2000,
      direction: "alternate",
      loop: true,
      easing: "easeInOutSine",
    });
  }
})();