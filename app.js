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
      .filter(r => !r.fork && !["portfolio", "kahlz"].includes(r.name.toLowerCase()))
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
        `<span class="trail__time measured">${new Date(r.pushed_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>` +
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
  if (canvas) {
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
         Turned 135 degrees to look toward the camera. */
      const seat = new THREE.Group();
      seat.position.set(0, 0, -0.7); seat.rotation.y = -Math.PI * 3 / 4; world.add(seat);
      const sit = (...box) => seat.add(vox(...box));

      /* chair */
      sit(0, 0.07, 0, 0.62, 0.07, 0.12, 0x2c2f3f);
      sit(0, 0.07, 0, 0.12, 0.07, 0.62, 0x2c2f3f);
      sit(0, 0.26, 0, 0.1, 0.34, 0.1, 0x2c2f3f);
      sit(0, 0.47, 0, 0.64, 0.1, 0.6, 0x4d9a8f);
      sit(0, 0.6, 0.31, 0.1, 0.26, 0.08, 0x2c2f3f);
      sit(0, 0.86, 0.33, 0.56, 0.48, 0.08, 0x4d9a8f);

      /* a box stretched between two points, for bent arms and legs */
      const limb = (from, to, thick, color) => {
        const p = new THREE.Vector3(...from), dir = new THREE.Vector3(...to).sub(p);
        const m = vox(0, 0, 0, thick, thick, dir.length() + thick / 2, color);
        m.position.copy(p).addScaledVector(dir, 0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
        seat.add(m);
      };

      /* knees together, both feet tucked to one side */
      [[-1, 0.12], [1, 0.12]].forEach(([k, footY]) => {
        limb([k * 0.14, 0.58, 0.02], [k * 0.14, 0.58, -0.38], 0.17, 0x2a2a36);
        limb([k * 0.14, 0.58, -0.38], [k * 0.11 + 0.2, footY, -0.46], 0.15, 0x2a2a36);
        sit(k * 0.11 + 0.21, footY - 0.02, -0.51, 0.16, 0.12, 0.24, 0xe8e2d4);
      });
      const upperStart = seat.children.length;

      /* white skirt, school length */
      const skirtGeo = new THREE.BoxGeometry(0.47, 0.21, 0.36, 14, 1, 4);
      const pos = skirtGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const hem = 0.5 - z / 0.36; // 0 at the waist, 1 at the hem
        const fold = Math.round((x + 0.235) * 29) % 2 ? 1 : -1;
        x *= 1 + hem * 0.1;
        if (y > 0) y += fold * 0.012 * hem;
        else x *= 1 + hem * 0.02;
        if (hem > 0.99) z += fold * 0.01;
        pos.setXYZ(i, x, y, z);
      }
      skirtGeo.computeVertexNormals();
      const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({
        color: 0xf7f7f2, roughness: 0.8, flatShading: true }));
      skirt.position.set(0, 0.585, -0.11);
      skirt.castShadow = skirt.receiveShadow = true;
      seat.add(skirt);
      /* black vertical stripes: along the top, then down over the hem */
      [-0.18, -0.09, 0, 0.09, 0.18].forEach(x => {
        limb([x, 0.703, 0.06], [x * 1.1, 0.703, -0.29], 0.014, 0x15161c);
        limb([x * 1.1, 0.703, -0.29], [x * 1.12, 0.485, -0.295], 0.014, 0x15161c);
      });
      sit(0, 0.695, 0.07, 0.44, 0.035, 0.04, 0xd9dbe6); // waistband

      /* white lab coat and arms */
      sit(0, 0.88, 0.06, 0.48, 0.48, 0.28, 0xf7f7f2);
      /* one hand holds the coffee, the other rests in her lap */
      limb([0.3, 1.06, 0.04], [0.33, 0.8, -0.02], 0.14, 0xf7f7f2);
      limb([0.33, 0.8, -0.02], [0.22, 0.92, -0.27], 0.12, 0xf7f7f2);
      limb([-0.3, 1.06, 0.04], [-0.32, 0.79, -0.02], 0.14, 0xf7f7f2);
      limb([-0.32, 0.79, -0.02], [-0.12, 0.73, -0.24], 0.12, 0xf7f7f2);
      sit(-0.09, 0.73, -0.27, 0.1, 0.08, 0.1, 0xf0c7a8);
      const mug = vox(0.14, 0.97, -0.3, 0.17, 0.2, 0.17, 0xd96c5f); seat.add(mug);
      sit(0.14, 1.072, -0.3, 0.13, 0.01, 0.13, 0x4a2c1d);
      sit(0.23, 0.94, -0.3, 0.07, 0.1, 0.08, 0xf0c7a8);

      /* head, face forward */
      sit(0, 1.34, 0.04, 0.42, 0.42, 0.38, 0xf0c7a8);
      [-0.1, 0.1].forEach(x => seat.add(vox(x, 1.35, -0.16, 0.08, 0.09, 0.02, 0x26619c, 0.45)));

      /* long wolfcut: fluffy white top, choppy layers, blue ends */
      const W = 0xf4f6fa, B = 0x26619c;
      sit(0, 1.59, 0.06, 0.52, 0.12, 0.48, W);
      [-0.14, 0.12].forEach((x, i) => sit(x, 1.68, 0.06 + i * 0.08, 0.16, 0.07, 0.18, W));
      [-0.17, -0.06, 0.06, 0.17].forEach((x, i) =>
        sit(x, 1.51 - (i % 3) * 0.02, -0.17, 0.11, 0.1 + (i % 3) * 0.04, 0.04, W));
      [-1, 1].forEach(k => {
        sit(k * 0.25, 1.4, 0.04, 0.09, 0.34, 0.36, W);
        sit(k * 0.29, 1.21, 0.1, 0.09, 0.14, 0.24, W);
        sit(k * 0.24, 1.08, -0.06, 0.06, 0.18, 0.08, W);
      });
      sit(0, 1.36, 0.28, 0.52, 0.42, 0.12, W);
      sit(0, 1.08, 0.36, 0.56, 0.18, 0.1, W);
      [-0.21, -0.07, 0.07, 0.21].forEach((x, i) => {
        const h = i % 2 ? 0.38 : 0.26;
        sit(x, 0.99 - h / 2, 0.42, 0.11, h, 0.08, i % 2 ? W : B);
        sit(x, 0.95 - h, 0.42, 0.08, 0.1, 0.07, B);
      });

      /* black hoodie inside the open coat, and a small mouth */
      sit(0, 0.88, -0.09, 0.2, 0.48, 0.02, 0x22232b);
      sit(0, 1.12, -0.05, 0.3, 0.08, 0.14, 0x22232b);
      sit(0, 1.23, -0.155, 0.09, 0.025, 0.02, 0xb8625a);

      /* long front strands */
      [-1, 1].forEach(k => {
        sit(k * 0.215, 1.3, -0.17, 0.07, 0.42, 0.05, 0xf4f6fa);
        sit(k * 0.2, 0.99, -0.13, 0.08, 0.26, 0.05, 0xf4f6fa);
        sit(k * 0.2, 0.82, -0.13, 0.06, 0.1, 0.04, 0x26619c);
      });

      /* lean the upper body and chair back into a comfy recline */
      const upper = new THREE.Group();
      upper.position.set(0, 0.6, 0); upper.rotation.x = 0.22;
      const chairBack = seat.children.filter(m => m.position.z > 0.3 && m.position.z < 0.35);
      [...seat.children.slice(upperStart), ...chairBack].forEach(m => { m.position.y -= 0.6; upper.add(m); });
      seat.add(upper);

      /* cat on the desk */
      vox(-0.98, 0.9, -1.75, 0.22, 0.2, 0.32, 0x4a4a55);
      vox(-0.98, 1.08, -1.58, 0.22, 0.18, 0.18, 0x4a4a55);
      [-0.07, 0.07].forEach(x => {
        vox(-0.98 + x, 1.2, -1.58, 0.06, 0.07, 0.06, 0x4a4a55);
        vox(-0.98 + x * 0.8, 1.1, -1.48, 0.04, 0.04, 0.02, 0xffd36b, 1);
      });
      vox(-0.98, 0.84, -1.98, 0.06, 0.06, 0.16, 0x4a4a55);

      /* plant and boxes */
      vox(1.9, 0.22, -1.9, 0.42, 0.44, 0.42, 0xc9714a);
      [[0, 0.65, 0, 0.3], [-0.17, 0.88, 0.05, 0.22], [0.16, 0.98, -0.05, 0.24], [0, 1.18, 0, 0.18]]
        .forEach(([x, y, z, s]) => vox(1.9 + x, y, -1.9 + z, s, s, s, 0x58a868));
      vox(1.7, 0.25, 1.2, 0.6, 0.5, 0.6, 0xc19a6b);
      vox(1.75, 0.65, 1.2, 0.42, 0.3, 0.42, 0xd2ad7d);

      /* render only when something changes */
      /* hide a wall, and what hangs on it, when it would block the view */
      const walls = world.children.filter(m => m.isMesh && m.position.y > 0);
      const backWall = walls.filter(m => m.position.z <= -2.38);
      const leftWall = walls.filter(m => m.position.x <= -2.05);
      const render = () => {
        const sin = Math.sin(world.rotation.y), cos = Math.cos(world.rotation.y);
        const showBack = -cam.position.x * sin - cam.position.z * cos <= 0;
        const showLeft = -cam.position.x * cos + cam.position.z * sin <= 0;
        backWall.forEach(m => m.visible = showBack);
        leftWall.forEach(m => m.visible = showLeft);
        renderer.render(scene, cam);
      };
      const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.zoom = Math.min(1, cam.aspect) * 0.88;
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

      /* hot coffee steam: the only thing that moves on its own */
      if (!reduce) {
        world.updateMatrixWorld(true);
        const top = world.worldToLocal(mug.getWorldPosition(new THREE.Vector3()));
        const puffs = Array.from({ length: 7 }, () => {
          const m = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
          world.add(m); return m;
        });
        renderer.setAnimationLoop(ms => {
          puffs.forEach((m, i) => {
            const t = (ms / 2400 + i / puffs.length) % 1;
            m.position.set(top.x + Math.sin(t * 7 + i) * 0.04, top.y + 0.13 + t * 0.45, top.z + Math.cos(t * 6 + i) * 0.03);
            m.scale.setScalar(0.035 + t * 0.045);
            m.material.opacity = 0.7 * Math.sin(t * Math.PI);
          });
          render();
        });
      }
    }).catch(() => {
      canvas.style.display = "none";
    });
  }

  /* terminal + project filter */
  const out = document.getElementById("term-out");
  const input = document.getElementById("term-in");
  const names = [...document.querySelectorAll(".card h3")].map(h => h.textContent);
  const cmds = {
    help: "whoami, projects, stack, github, clear",
    whoami: "Kahlz. I build things that run on their own.",
    projects: names.join("\n"),
    stack: "JavaScript, Python, Next.js, React, Android WebView",
    github: "github.com/Kahlz"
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
