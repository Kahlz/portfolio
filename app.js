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

  /* mascot: Three.js voxel scene — drag to spin, auto-rotates when idle */
  const canvas = document.querySelector("[data-mascot] canvas");
  if (canvas && !reduce) {
    import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then((THREE) => {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(38, canvas.clientWidth / canvas.clientHeight, 0.1, 60);
      cam.position.set(0, 1.5, 4.2);

      /* lights: blue/silver */
      scene.add(new THREE.AmbientLight(0x2a3548, 1.1));
      const key = new THREE.DirectionalLight(0x8fb4e8, 0.7); key.position.set(2, 4, 3); scene.add(key);
      const fill = new THREE.PointLight(0x4a7ba8, 0.9, 12); fill.position.set(-2, 1, 2); scene.add(fill);

      const M = {
        floor: new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.9 }),
        desk: new THREE.MeshStandardMaterial({ color: 0x2e3a4f, roughness: 0.7 }),
        deskTop: new THREE.MeshStandardMaterial({ color: 0x3a4a60, roughness: 0.6 }),
        monitor: new THREE.MeshStandardMaterial({ color: 0x0c1018, roughness: 0.4 }),
        screen: new THREE.MeshStandardMaterial({ color: 0x6fd8ff, emissive: 0x6fd8ff, emissiveIntensity: 0.7 }),
        rack: new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.8 }),
        led1: new THREE.MeshStandardMaterial({ color: 0x3fa9ff, emissive: 0x3fa9ff, emissiveIntensity: 1.4 }),
        led2: new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x7dffb0, emissiveIntensity: 1.2 }),
        led3: new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffd27d, emissiveIntensity: 1.2 }),
        hair: new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.5 }),
        hairTip: new THREE.MeshStandardMaterial({ color: 0xa8b2c8, roughness: 0.5 }),
        skin: new THREE.MeshStandardMaterial({ color: 0xf0d8c8, roughness: 0.6 }),
        eye: new THREE.MeshStandardMaterial({ color: 0x3fc8b0, emissive: 0x3fc8b0, emissiveIntensity: 0.4 }),
        uniform: new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.6 }),
        pants: new THREE.MeshStandardMaterial({ color: 0x3a4a60, roughness: 0.7 }),
        boot: new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.8 }),
        chair: new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: 0.8 }),
      };

      const vox = (x, y, z, w, h, d, mat, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); (parent || scene).add(m); return m;
      };

      /* scene group (spinnable) */
      const world = new THREE.Group(); scene.add(world);

      /* floor */
      vox(0, -0.1, 0, 12, 0.2, 8, M.floor, world);

      /* desk */
      const desk = new THREE.Group(); desk.position.set(0, 0, 0); world.add(desk);
      vox(0, 0.55, 0, 2.4, 0.1, 1.1, M.deskTop, desk);
      vox(-1.1, 0.28, 0, 0.12, 0.55, 0.9, M.desk, desk);
      vox(1.1, 0.28, 0, 0.12, 0.55, 0.9, M.desk, desk);
      /* monitors */
      const mon = (x, z, ry) => {
        const g = new THREE.Group(); g.position.set(x, 0.6, z); g.rotation.y = ry;
        vox(0, 0.35, 0, 0.05, 0.5, 0.05, M.monitor, g);
        vox(0, 0.35, -0.04, 0.7, 0.42, 0.04, M.screen, g);
        vox(0, 0.12, 0, 0.3, 0.25, 0.05, M.monitor, g);
        desk.add(g);
      };
      mon(0, -0.25, 0); mon(-0.85, -0.15, 0.5); mon(0.85, -0.15, -0.5);
      /* keyboard */
      vox(0, 0.62, 0.35, 0.7, 0.05, 0.25, M.monitor, desk);

      /* hare figure */
      const hare = new THREE.Group(); hare.position.set(0, 0, 0.55); world.add(hare);
      vox(0, 0.15, 0.7, 0.5, 0.1, 0.5, M.chair, hare);
      vox(0, 0.45, 0.92, 0.5, 0.6, 0.08, M.chair, hare);
      vox(-0.18, 0.25, 0.3, 0.14, 0.35, 0.14, M.pants, hare);
      vox(0.18, 0.25, 0.3, 0.14, 0.35, 0.14, M.pants, hare);
      vox(-0.18, 0.08, 0.2, 0.16, 0.12, 0.22, M.boot, hare);
      vox(0.18, 0.08, 0.2, 0.16, 0.12, 0.22, M.boot, hare);
      vox(0, 0.65, 0.55, 0.5, 0.5, 0.3, M.uniform, hare);
      vox(-0.32, 0.62, 0.35, 0.12, 0.12, 0.4, M.uniform, hare);
      vox(0.32, 0.62, 0.35, 0.12, 0.12, 0.4, M.uniform, hare);
      vox(0, 1.15, 0.5, 0.4, 0.4, 0.38, M.skin, hare);
      vox(0, 1.35, 0.5, 0.44, 0.14, 0.4, M.hair, hare);
      vox(-0.22, 1.15, 0.52, 0.1, 0.45, 0.3, M.hair, hare);
      vox(0.22, 1.15, 0.52, 0.1, 0.45, 0.3, M.hair, hare);
      vox(0, 1.3, 0.72, 0.4, 0.5, 0.12, M.hairTip, hare);
      vox(-0.15, 0.95, 0.68, 0.12, 0.5, 0.1, M.hairTip, hare);
      vox(0.15, 0.95, 0.68, 0.12, 0.5, 0.1, M.hairTip, hare);
      vox(-0.1, 1.15, 0.71, 0.12, 0.1, 0.05, M.eye, hare);
      vox(0.1, 1.15, 0.71, 0.12, 0.1, 0.05, M.eye, hare);

      /* server racks */
      const rack = (x, z) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
        vox(0, 1, 0, 0.6, 2.0, 0.5, M.rack, g);
        for (let i = 0; i < 5; i++) {
          const y = 0.2 + i * 0.38;
          vox(0, y, 0.26, 0.5, 0.26, 0.04, M.monitor, g);
          vox(-0.12, y, 0.28, 0.08, 0.08, 0.04, M.led1, g);
          vox(0.12, y, 0.28, 0.08, 0.08, 0.04, M.led2, g);
        }
      };
      rack(-3.2, -2); rack(-2.4, -2); rack(3.2, -2); rack(2.4, -2); rack(-4.2, -1.2); rack(4.2, -1.2);

      /* bg figures */
      const bgFig = (x, z, col) => {
        const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
        vox(0, 0.6, 0, 0.3, 0.45, 0.25, new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }), g);
        vox(0, 0.95, 0, 0.25, 0.25, 0.24, M.skin, g);
        vox(0, 1.12, 0, 0.27, 0.1, 0.26, M.hairTip, g);
      };
      bgFig(-2.0, -1.0, 0x5a6a85); bgFig(2.0, -1.0, 0x6a5a85);

      /* drag to spin */
      let dragging = false, px = 0, rotY = 0, autoRot = true;
      canvas.addEventListener("pointerdown", e => { dragging = true; px = e.clientX; autoRot = false; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener("pointermove", e => {
        if (!dragging) return;
        rotY += (e.clientX - px) * 0.01;
        px = e.clientX;
      });
      canvas.addEventListener("pointerup", () => { dragging = false; setTimeout(() => { autoRot = true; }, 2000); });
      canvas.addEventListener("pointercancel", () => { dragging = false; });

      let t = 0;
      const ledMats = [M.led1, M.led2, M.led3];
      const loop = () => {
        t += 0.016;
        if (autoRot && !dragging) rotY += 0.003;
        world.rotation.y = rotY;
        ledMats.forEach((m, i) => {
          const s = 0.5 + 0.5 * Math.sin(t * (1.2 + i * 0.5) + i);
          m.emissiveIntensity = 0.6 + s * 1.2;
        });
        renderer.render(scene, cam);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      const ro = new ResizeObserver(() => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setSize(w, h, false);
        cam.aspect = w / h; cam.updateProjectionMatrix();
      });
      ro.observe(canvas);
    }).catch(() => {
      canvas.closest("[data-mascot]").querySelector("img")?.remove();
    });
  }
})();