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

  /* mascot: Three.js voxel dev room. drag to spin, otherwise sits still */
  const canvas = document.querySelector("[data-mascot] canvas");
  if (canvas && !reduce) {
    import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then((THREE) => {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
      cam.position.set(3.6, 4.2, 7.2);
      cam.lookAt(0, 0.8, 0);

      scene.add(new THREE.HemisphereLight(0xb9c4ff, 0x35283a, 1.5));
      const moon = new THREE.DirectionalLight(0xdfe6ff, 1.3);
      moon.position.set(3, 6, 4); moon.castShadow = true;
      moon.shadow.mapSize.set(1024, 1024);
      scene.add(moon);

      const world = new THREE.Group(); scene.add(world);
      const cube = new THREE.BoxGeometry(1, 1, 1);
      const mats = new Map();
      const mat = (c, glow = 0) => {
        const key = c + ":" + glow;
        if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({
          color: c, emissive: c, emissiveIntensity: glow, roughness: 0.8 }));
        return mats.get(key);
      };
      /* box: position, size, colour, glow */
      const vox = (x, y, z, w, h, d, c, glow) => {
        const m = new THREE.Mesh(cube, mat(c, glow));
        m.position.set(x, y, z); m.scale.set(w, h, d);
        m.castShadow = !glow; m.receiveShadow = true;
        world.add(m); return m;
      };

      /* floor tiles and two walls */
      for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++)
        vox(-2.25 + i * 0.5, -0.1, -2.25 + j * 0.5, 0.48, 0.2, 0.48, (i + j) % 2 ? 0x514a66 : 0x5b5472);
      vox(0, 1.3, -2.6, 5.2, 3, 0.2, 0x3f5a6e);
      vox(-2.6, 1.3, 0, 0.2, 3, 5, 0x354c61);

      /* window with night city */
      vox(0.9, 1.9, -2.48, 1.7, 1.1, 0.04, 0x141a38, 0.6);
      [[0.3, 0.35], [0.65, 0.6], [1.05, 0.25], [1.45, 0.5]].forEach(([x, h]) => {
        vox(x, 1.38 + h / 2, -2.45, 0.28, h, 0.03, 0x262c52, 0.5);
        vox(x, 1.28 + h, -2.43, 0.07, 0.07, 0.02, 0xffd98a, 1);
      });
      vox(1.45, 2.2, -2.44, 0.18, 0.18, 0.02, 0xfff1c4, 1);
      [0.02, 0.9, 1.78].forEach(x => vox(x, 1.9, -2.42, 0.07, 1.18, 0.06, 0xe3c9a0));
      [1.33, 2.47].forEach(y => vox(0.9, y, -2.42, 1.83, 0.07, 0.08, 0xe3c9a0));

      /* desk, two monitors, keyboard, mug */
      vox(0, 0.75, -1.9, 2.5, 0.1, 0.9, 0xb9855a);
      [-1.15, 1.15].forEach(x => vox(x, 0.35, -1.9, 0.1, 0.7, 0.8, 0x8a603f));
      [-0.45, 0.45].forEach(x => {
        vox(x, 0.9, -2.15, 0.1, 0.22, 0.1, 0x20222e);
        vox(x, 1.2, -2.15, 0.82, 0.52, 0.07, 0x20222e);
        vox(x, 1.2, -2.11, 0.72, 0.42, 0.02, 0x17343a, 0.8);
        [0.12, 0.03, -0.06, -0.14].forEach((dy, i) =>
          vox(x - 0.12 + (i % 2) * 0.08, 1.2 + dy, -2.09, 0.36, 0.035, 0.01, i % 2 ? 0x8ff0b8 : 0xffb37a, 1));
      });
      vox(0, 0.83, -1.68, 0.8, 0.05, 0.26, 0x2c2f3f);
      vox(0.85, 0.89, -1.7, 0.16, 0.18, 0.16, 0xe8e2d4);
      const glow = new THREE.PointLight(0x7fffd4, 1.6, 3); glow.position.set(0, 1.3, -1.6); world.add(glow);

      /* bookshelf on the left wall */
      [0.9, 1.6].forEach((y, row) => {
        vox(-2.3, y, -0.8, 0.4, 0.07, 1.8, 0xb9855a);
        [0xd96c5f, 0xe9b44c, 0x6fa8a0, 0x8d7bc4, 0xe8e2d4, 0x6c8fd6].forEach((c, i) => {
          const h = 0.3 + ((i + row) % 3) * 0.07;
          vox(-2.3, y + h / 2 + 0.035, -1.55 + i * 0.2, 0.28, h, 0.14, c);
        });
      });

      /* floor lamp */
      vox(-1.9, 0.03, 1.4, 0.4, 0.06, 0.4, 0x2c2f3f);
      vox(-1.9, 0.8, 1.4, 0.07, 1.5, 0.07, 0x2c2f3f);
      vox(-1.9, 1.65, 1.4, 0.45, 0.35, 0.45, 0xffc978, 0.9);
      const lamp = new THREE.PointLight(0xffb866, 4, 5); lamp.position.set(-1.6, 1.6, 1.4); world.add(lamp);

      /* rug */
      vox(0.1, 0.02, -0.2, 2.6, 0.03, 1.9, 0xa8566a);
      vox(0.1, 0.035, -0.2, 2.2, 0.03, 1.5, 0xd18a76);

      /* chair and person share one group, so head, body and seat face the same way.
         Built facing -z, then turned 90 degrees from the desk. */
      const seat = new THREE.Group();
      seat.position.set(0, 0, -0.7); seat.rotation.y = Math.PI / 2; world.add(seat);
      const sit = (...box) => seat.add(vox(...box));

      /* chair */
      sit(0, 0.07, 0, 0.62, 0.07, 0.12, 0x2c2f3f);
      sit(0, 0.07, 0, 0.12, 0.07, 0.62, 0x2c2f3f);
      sit(0, 0.26, 0, 0.1, 0.34, 0.1, 0x2c2f3f);
      sit(0, 0.47, 0, 0.64, 0.1, 0.6, 0x4d9a8f);
      sit(0, 0.6, 0.31, 0.1, 0.26, 0.08, 0x2c2f3f);
      sit(0, 0.86, 0.33, 0.56, 0.48, 0.08, 0x4d9a8f);

      /* legs and shoes */
      [-0.14, 0.14].forEach(x => {
        sit(x, 0.59, -0.19, 0.18, 0.15, 0.46, 0x3a4a60);
        sit(x, 0.34, -0.38, 0.16, 0.4, 0.15, 0x3a4a60);
        sit(x, 0.11, -0.43, 0.18, 0.11, 0.26, 0xe8e2d4);
      });

      /* hoodie and arms */
      sit(0, 0.88, 0.06, 0.48, 0.48, 0.28, 0xe9b44c);
      [-0.31, 0.31].forEach(x => {
        sit(x, 0.91, 0.02, 0.13, 0.34, 0.16, 0xe9b44c);
        sit(x, 0.77, -0.16, 0.13, 0.13, 0.32, 0xe9b44c);
        sit(x, 0.77, -0.36, 0.11, 0.1, 0.1, 0xf0c7a8);
      });

      /* head, face forward */
      sit(0, 1.34, 0.04, 0.42, 0.42, 0.38, 0xf0c7a8);
      [-0.1, 0.1].forEach(x => sit(x, 1.35, -0.16, 0.07, 0.08, 0.02, 0x3b2a2a));

      /* long auburn hair, falling behind the chair */
      sit(0, 1.58, 0.05, 0.48, 0.1, 0.44, 0x9c4a32);
      sit(0, 1.51, -0.17, 0.46, 0.1, 0.04, 0x9c4a32);
      [-0.23, 0.23].forEach(x => sit(x, 1.3, 0.09, 0.07, 0.5, 0.34, 0x9c4a32));
      sit(0, 1.31, 0.27, 0.46, 0.48, 0.1, 0x9c4a32);
      sit(0, 0.93, 0.43, 0.4, 0.5, 0.09, 0x9c4a32);
      sit(0, 1.13, 0.37, 0.42, 0.14, 0.12, 0x9c4a32);
      sit(0, 0.6, 0.44, 0.28, 0.18, 0.08, 0x9c4a32);

      /* plant and boxes */
      vox(1.9, 0.22, -1.9, 0.42, 0.44, 0.42, 0xc9714a);
      [[0, 0.65, 0, 0.3], [-0.17, 0.88, 0.05, 0.22], [0.16, 0.98, -0.05, 0.24], [0, 1.18, 0, 0.18]]
        .forEach(([x, y, z, s]) => vox(1.9 + x, y, -1.9 + z, s, s, s, 0x58a868));
      vox(1.7, 0.25, 1.2, 0.6, 0.5, 0.6, 0xc19a6b);
      vox(1.75, 0.65, 1.2, 0.42, 0.3, 0.42, 0xd2ad7d);

      /* render only when something changes */
      const render = () => renderer.render(scene, cam);
      const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.zoom = Math.min(1, cam.aspect);
        cam.updateProjectionMatrix();
        render();
      };

      /* drag to spin */
      let dragging = false, px = 0;
      canvas.style.touchAction = "pan-y";
      canvas.style.cursor = "grab";
      canvas.addEventListener("pointerdown", e => { dragging = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener("pointermove", e => {
        if (!dragging) return;
        world.rotation.y += (e.clientX - px) * 0.01;
        px = e.clientX;
        render();
      });
      const stop = () => { dragging = false; };
      canvas.addEventListener("pointerup", stop);
      canvas.addEventListener("pointercancel", stop);

      new ResizeObserver(resize).observe(canvas);
      resize();
    }).catch(() => {
      canvas.closest("[data-mascot]").querySelector("img")?.remove();
    });
  }
})();
