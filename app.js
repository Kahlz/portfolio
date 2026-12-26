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

    /* live status under the hero */
    const sRepos = document.querySelector("[data-status-repos]");
    const sPush = document.querySelector("[data-status-push]");
    if (sRepos) sRepos.textContent = String(repos.length);
    if (sPush && latest) sPush.textContent = new Date(latest).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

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
    document.querySelector("[data-status-repos]")?.replaceChildren("–");
    document.querySelector("[data-status-push]")?.replaceChildren("–");
  }

  /* mascot: Three.js voxel scene — Hare in her room. drag to spin, auto-rotates when idle */
  const canvas = document.querySelector("[data-mascot] canvas");
  if (canvas && !reduce) {
    import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then((THREE) => {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(38, canvas.clientWidth / canvas.clientHeight, 0.1, 60);
      cam.position.set(0, 1.4, 4.4);

      /* warm room light */
      scene.add(new THREE.AmbientLight(0x8a94a8, 1.6));
      const sun = new THREE.DirectionalLight(0xfff2dd, 1.1); sun.position.set(3, 5, 2); scene.add(sun);
      const fill = new THREE.PointLight(0xbfd8f0, 0.6, 14); fill.position.set(-2, 1.2, 2); scene.add(fill);

      const M = {
        floor:  new THREE.MeshStandardMaterial({ color: 0x9a8878, roughness: 0.9 }),
        wall:   new THREE.MeshStandardMaterial({ color: 0xd8dce8, roughness: 0.9 }),
        desk:   new THREE.MeshStandardMaterial({ color: 0xc9a878, roughness: 0.7 }),
        monitor:new THREE.MeshStandardMaterial({ color: 0x1a1d28, roughness: 0.4 }),
        screen: new THREE.MeshStandardMaterial({ color: 0x7fe8ff, emissive: 0x7fe8ff, emissiveIntensity: 0.6 }),
        tower:  new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.7 }),
        led:    new THREE.MeshStandardMaterial({ color: 0x5a6a85, roughness: 0.5 }),
        can:    new THREE.MeshStandardMaterial({ color: 0x3fa9ff, roughness: 0.4, metalness: 0.3 }),
        canY:   new THREE.MeshStandardMaterial({ color: 0xffd27d, roughness: 0.4, metalness: 0.3 }),
        bookA:  new THREE.MeshStandardMaterial({ color: 0xc94f4f, roughness: 0.8 }),
        bookB:  new THREE.MeshStandardMaterial({ color: 0x4f7ac9, roughness: 0.8 }),
        bookC:  new THREE.MeshStandardMaterial({ color: 0x4fc97a, roughness: 0.8 }),
        leaf:   new THREE.MeshStandardMaterial({ color: 0x3a8f4f, roughness: 0.8 }),
        pot:    new THREE.MeshStandardMaterial({ color: 0xd88a4f, roughness: 0.8 }),
        hair:   new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.4 }),
        hairTip:new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.4 }),
        skin:   new THREE.MeshStandardMaterial({ color: 0xf0d8c8, roughness: 0.6 }),
        eye:    new THREE.MeshStandardMaterial({ color: 0x3fc8b0, emissive: 0x3fc8b0, emissiveIntensity: 0.4 }),
        jacket: new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6 }),
        patch:  new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffd27d, emissiveIntensity: 0.3 }),
        pants:  new THREE.MeshStandardMaterial({ color: 0x3a4a60, roughness: 0.7 }),
        boot:   new THREE.MeshStandardMaterial({ color: 0x22283a, roughness: 0.8 }),
        chair:  new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.8 }),
        rug:    new THREE.MeshStandardMaterial({ color: 0x5a8bc0, roughness: 0.9 }),
      };

      const vox = (x, y, z, w, h, d, mat, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); (parent || scene).add(m); return m;
      };

      const world = new THREE.Group(); scene.add(world);

      /* floor + wall + rug */
      vox(0, -0.1, 0, 10, 0.2, 7, M.floor, world);
      vox(0, 1.2, -3.4, 10, 2.6, 0.2, M.wall, world);
      vox(0, 0.01, 0.8, 3.5, 0.04, 2.2, M.rug, world);

      /* desk + monitor + tower */
      const desk = new THREE.Group(); world.add(desk);
      vox(0, 0.55, -2.2, 2.6, 0.1, 1.2, M.desk, desk);
      vox(-1.2, 0.28, -2.2, 0.12, 0.55, 1.0, M.desk, desk);
      vox(1.2, 0.28, -2.2, 0.12, 0.55, 1.0, M.desk, desk);
      /* monitor */
      const mon = new THREE.Group(); mon.position.set(-0.3, 0.6, -2.4); world.add(mon);
      vox(0, 0.06, 0, 0.3, 0.12, 0.3, M.monitor, mon);
      vox(0, 0.42, -0.04, 0.06, 0.55, 0.06, M.monitor, mon);
      vox(0, 0.42, -0.08, 0.75, 0.45, 0.05, M.screen, mon);
      const glow = new THREE.PointLight(0x7fe8ff, 0.5, 2.5); glow.position.set(-0.3, 1.0, -2.2); world.add(glow);
      /* PC tower */
      const pc = new THREE.Group(); pc.position.set(0.75, 0, -2.5); world.add(pc);
      vox(0, 0.45, 0, 0.35, 0.9, 0.5, M.tower, pc);
      vox(0.1, 0.65, 0.26, 0.08, 0.08, 0.04, M.led, pc);
      vox(0.1, 0.45, 0.26, 0.08, 0.08, 0.04, M.screen, pc);

      /* soda cans on desk */
      vox(-0.9, 0.62, -1.9, 0.12, 0.2, 0.12, M.can, world);
      vox(-0.72, 0.62, -1.95, 0.12, 0.2, 0.12, M.canY, world);

      /* books stacked */
      vox(0.48, 0.6, -1.8, 0.4, 0.06, 0.3, M.bookA, world);
      vox(0.46, 0.66, -1.82, 0.38, 0.06, 0.28, M.bookB, world);
      vox(0.5, 0.72, -1.8, 0.36, 0.06, 0.26, M.bookC, world);

      /* plant */
      const plant = new THREE.Group(); plant.position.set(-1.6, 0, -0.5); world.add(plant);
      vox(0, 0.12, 0, 0.25, 0.24, 0.25, M.pot, plant);
      vox(0, 0.35, 0, 0.18, 0.3, 0.18, M.leaf, plant);
      vox(0.08, 0.42, 0.05, 0.1, 0.18, 0.1, M.leaf, plant);
      vox(-0.08, 0.38, -0.04, 0.1, 0.2, 0.1, M.leaf, plant);

      /* Hare — white hair, ponytail, green eyes, Veritas jacket */
      const hare = new THREE.Group(); hare.position.set(0.1, 0, -1.7); hare.rotation.y = 0.15; world.add(hare);
      /* chair */
      vox(0, 0.3, 0.45, 0.45, 0.08, 0.45, M.chair, hare);
      vox(0, 0.55, 0.68, 0.45, 0.55, 0.08, M.chair, hare);
      /* legs on chair */
      vox(-0.15, 0.22, 0.2, 0.14, 0.35, 0.14, M.pants, hare);
      vox(0.15, 0.22, 0.2, 0.14, 0.35, 0.14, M.pants, hare);
      vox(-0.15, 0.06, 0.1, 0.16, 0.12, 0.22, M.boot, hare);
      vox(0.15, 0.06, 0.1, 0.16, 0.12, 0.22, M.boot, hare);
      /* torso — Veritas jacket (dark, yellow patch) */
      vox(0, 0.62, 0.4, 0.48, 0.48, 0.28, M.jacket, hare);
      vox(-0.3, 0.6, 0.22, 0.12, 0.12, 0.38, M.jacket, hare); /* arm */
      vox(0.3, 0.6, 0.22, 0.12, 0.12, 0.38, M.jacket, hare);
      vox(0.12, 0.72, 0.55, 0.12, 0.1, 0.03, M.patch, hare); /* yellow patch */
      /* head */
      vox(0, 1.1, 0.38, 0.38, 0.38, 0.36, M.skin, hare);
      /* white hair — cap */
      vox(0, 1.28, 0.38, 0.42, 0.14, 0.4, M.hair, hare);
      vox(-0.21, 1.1, 0.4, 0.1, 0.42, 0.28, M.hair, hare);
      vox(0.21, 1.1, 0.4, 0.1, 0.42, 0.28, M.hair, hare);
      /* ponytail — flows to the right */
      vox(0.28, 0.95, 0.55, 0.12, 0.55, 0.1, M.hairTip, hare);
      vox(0.38, 0.7, 0.6, 0.12, 0.4, 0.1, M.hairTip, hare);
      /* hair clip */
      vox(0.28, 1.2, 0.58, 0.1, 0.08, 0.12, M.patch, hare);
      /* green eyes */
      vox(-0.1, 1.1, 0.57, 0.1, 0.08, 0.04, M.eye, hare);
      vox(0.1, 1.1, 0.57, 0.1, 0.08, 0.04, M.eye, hare);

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
      const loop = () => {
        t += 0.016;
        if (autoRot && !dragging) rotY += 0.0025;
        world.rotation.y = rotY;
        /* subtle screen flicker */
        M.screen.emissiveIntensity = 0.55 + 0.1 * Math.sin(t * 2);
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