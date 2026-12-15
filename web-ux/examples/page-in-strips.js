// A picture of the page, drawn through a shader, without the memory spike (rules F2 to F7).
// The effect here is scan lines and a dark edge. It moves no pixel, so clicks need no mapping; if yours bends the page,
// section 7 is the other half of the work. Images are left out: see P8 before using this on a page that has any.
//   <main id="page">…</main>  <script src="page-in-strips.js"></script>  <script>pageInStrips(document.getElementById("page"))</script>
// While the effect is on, <html data-effect="live">. If anything fails, the plain page stays and the reason is in the console.
function pageInStrips(main) {
  const STRIP = 256, KEY = "page-in-strips";
  const root = document.documentElement, cv = document.createElement("canvas");
  let gl, prog, tex, at = {}, texW = 0, texH = 0, size = [1, 1], scene = null, strips = null, version = 0, drawn = "", raf = 0, off = false, shot = 0;

  // ---- What the picture is made of. Only faces the page has loaded, and kept for the visit (F4).
  const face = (f, range = f.unicodeRange) => [f.family.replace(/["']/g, ""), f.weight.replace("normal", "400").replace("bold", "700"), f.style || "normal", range || "U+0-10FFFF"].join("|").toLowerCase();
  const loaded = () => [...document.fonts].filter((f) => f.status === "loaded").map((f) => face(f));
  // One @font-face as the browser reads it, so "U+0000-00FF" and "U+0-FF" are the same face.
  const declared = (block) => {
    const sheet = new CSSStyleSheet(); sheet.replaceSync(block); const get = (n) => sheet.cssRules[0]?.style.getPropertyValue(n) ?? "";
    return face({ family: get("font-family"), weight: get("font-weight") || "400", style: get("font-style") }, get("unicode-range"));
  };
  const URLS = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
  // Sheets on this origin, linked or in the page, in the order they apply. An @import inside one is not followed.
  async function css() {
    await document.fonts.ready;                                   // right once, not taken and then corrected (F5)
    const sheets = [...document.querySelectorAll('link[rel="stylesheet"], style')].filter((l) => !l.disabled && (!l.href || l.href.startsWith(location.origin + "/")));
    const used = new Set(loaded()), key = [...used, ...sheets.map((l) => (l.media || "") + (l.href || l.textContent))].join();
    let kept = null; try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
    if (kept?.key !== key) {
      const fonts = {}; let whole = true;
      const parts = await Promise.all(sheets.map(async (l) => {
        let t = l.textContent;
        if (l.href) { const r = await fetch(l.href); if (!r.ok) throw new Error("a stylesheet did not load"); t = await r.text(); }
        // An address inside a sheet is relative to the sheet, and the picture has no address at all.
        t = t.replace(URLS, (m, u) => /^(data:|#)/.test(u) ? m : `url("${new URL(u, l.href || document.baseURI).href}")`);
        return l.media ? `@media ${l.media}{${t}}` : t;
      }));
      // A face not loaded keeps its place and loses its file: take it out, and a heading that fell past it picks another.
      const text = parts.join("\n").replace(/@font-face\s*\{[^}]*\}/g, (m) => used.has(declared(m)) ? m : m.replace(/src\s*:(?:url\([^)]*\)|[^;}])+/g, "src:url(data:,)"));
      const wanted = [...text.matchAll(/@font-face\s*\{[^}]*\}/g)].flatMap(([m]) => [...m.matchAll(/url\("([^"]+\.woff2[^"]*)"\)/g)].map((x) => x[1]));
      await Promise.all([...new Set(wanted)].map(async (u) => {
        try {
          const r = await fetch(u); if (!r.ok) throw 0;
          const b = await r.blob(); fonts[u] = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
        } catch { whole = false; }
      }));
      kept = { key, text, fonts };
      if (whole) try { sessionStorage.setItem(KEY, JSON.stringify(kept)); } catch {}   // an unfinished one is never kept
    }
    return kept.text                                              // settled against the live page before the fonts go in (P3)
      .replace(/@media([^{]+)\{/g, (m, q) => matchMedia(q.trim()).matches ? "@media all{" : "@media not all{")
      .replace(/(-?(?:\d+\.?\d*|\.\d+))(vw|vh)\b/g, (m, n, u) => (n * (u === "vw" ? innerWidth : innerHeight) / 100).toFixed(3) + "px")
      .replace(/:root/g, ".snap-html").replace(/(^|[\s,}>(])(html|body)(?=[\s,{.:[>#)])/g, "$1.snap-$2")
      .replace(/url\("([^"]+)"\)/g, (m, u) => kept.fonts[u] ? `url(${kept.fonts[u]})` : m);
  }
  // The clone, inside an empty copy of each element it sits in, so "html.dark body > .wrap main" still finds it.
  // display: contents gives the copies no box: they pass on colour and font and take no room.
  function inPlace(clone) {
    let inner = clone;
    for (let el = main.parentElement; el; el = el.parentElement) {
      const named = el === root ? "html" : el === document.body ? "body" : null, copy = named ? document.createElement("div") : el.cloneNode(false);
      if (named) { for (const a of el.attributes) copy.setAttribute(a.name, a.value); copy.classList.add("snap-" + named); }
      copy.style.setProperty("display", "contents", "important"); copy.append(inner); inner = copy;
    }
    return inner;
  }

  async function snapshot() {
    const mine = ++shot;
    try {
      const style = await css(), W = main.clientWidth, H = Math.ceil(main.getBoundingClientRect().height), Z = devicePixelRatio || 1;
      const clone = main.cloneNode(true), sheet = document.createElement("style"); sheet.textContent = style;
      Object.assign(clone.style, { boxSizing: "border-box", width: W + "px", maxWidth: "none", margin: "0" });
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), k = Math.min(1, max / (W * Z), max / (H * Z));
      const iw = Math.ceil(W * Z), ih = Math.ceil(H * Z), box = document.createElement("div");
      box.style.cssText = `zoom:${Z};width:${W}px;font-size:16px`; box.append(sheet, inPlace(clone));
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${iw}" height="${ih}" style="font-size:${getComputedStyle(root).fontSize}">`   // what rem is measured from
        + `<foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(box)}</foreignObject></svg>`;
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + svg.replace(/[%#\n\r\t]/g, encodeURIComponent);   // not the whole text: it is half a megabyte of fonts
      await img.decode();
      if (mine !== shot || off) return;                           // a newer picture was asked for meanwhile
      finishGL();                                                 // asked only now, with something to draw (F6)
      develop(img, iw, ih, Math.floor(iw * k), Math.floor(ih * k), (Z * k));
      if (root.dataset.effect !== "live") { place(); draw(); cv.hidden = false; root.dataset.effect = "live"; raf = requestAnimationFrame(loop); }
    } catch (e) { if (mine === shot && !off) stand(e.message || e); }
  }

  // ---- The picture goes up in strips through one small canvas, which is then let go (F2).
  function develop(img, iw, ih, w, h, scale) {
    gl.activeTexture(gl.TEXTURE0);
    if (w !== texW || h !== texH) {
      gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); texW = w; texH = h;
      for (const [k, v] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    size = [iw, ih];
    strips = { img, iw, ih, w, h, scale, left: Array.from({ length: Math.ceil(h / STRIP) }, (_, i) => i * STRIP) };
    fill();
  }
  // How many rows a strip is from what the window shows; 0 or less is on screen.
  const away = (y) => { const from = -main.getBoundingClientRect().top * strips.scale; return Math.max(y - (from + innerHeight * strips.scale), from - (y + STRIP)); };
  const nearest = () => strips.left.reduce((best, y, i, all) => away(y) < away(all[best]) ? i : best, 0);
  const fill = () => { while (strips && away(strips.left[nearest()]) <= 0) strip(); };      // everything on screen, now (F3)
  function strip() {
    const s = strips, y = s.left.splice(nearest(), 1)[0], n = Math.min(STRIP, s.h - y);
    scene ??= document.createElement("canvas");
    if (scene.width !== s.w || scene.height !== STRIP) { scene.width = s.w; scene.height = STRIP; }
    const g = scene.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.w, STRIP); g.setTransform(1, 0, 0, 1, 0, -y);
    g.drawImage(s.img, 0, 0, s.iw, s.ih, 0, 0, s.w, s.h);         // the whole picture through a window, so there is no seam
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, s.w, n, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    version++;
    if (!s.left.length) drop();
  }
  function drop() { strips = null; if (scene) { scene.width = scene.height = 0; scene = null; } }

  // ---- Drawing. A frame the same as the last is skipped (F7).
  function place() {
    const d = devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = ""; }
  }
  function draw() {
    // Placed on whole device pixels, as the browser places the live text: a fraction off and every letter is soft.
    const r = main.getBoundingClientRect(), d = devicePixelRatio || 1, x = Math.round(r.left * d), y = Math.round(r.top * d), key = [x, y, version, getComputedStyle(document.body).backgroundColor].join();
    if (key === drawn) return; drawn = key;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform3f(at.win, cv.width, cv.height, d); gl.uniform4f(at.box, x, y, ...size); gl.uniform3fv(at.ground, ground());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop() { fill(); if (strips) strip(); draw(); raf = requestAnimationFrame(loop); }
  let colour = "", rgb = [0, 0, 0];
  function ground() {
    const c = getComputedStyle(document.body).backgroundColor; if (c === colour) return rgb; colour = c;
    const one = document.createElement("canvas"); one.width = one.height = 1;
    const g = one.getContext("2d", { willReadFrequently: true });  // kept off the GPU, or reading it back waits for the queue (F6)
    g.fillStyle = c; g.fillRect(0, 0, 1, 1);
    return rgb = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
  }
  function startGL() {                                             // started early, asked about late (F6)
    gl.getExtension("KHR_parallel_shader_compile"); prog = gl.createProgram();
    const add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); };
    add(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }");
    add(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; uniform sampler2D tex; uniform vec3 win; uniform vec4 box; uniform vec3 ground; out vec4 o;
      void main(){
        vec2 at = vec2(gl_FragCoord.x, win.y - gl_FragCoord.y);
        vec2 p = (at - box.xy) / box.zw;                           // where this pixel falls in the page's own column
        vec4 c = all(greaterThanEqual(p, vec2(0.))) && all(lessThanEqual(p, vec2(1.))) ? texture(tex, p) : vec4(0.);
        vec3 col = mix(ground, c.rgb, c.a);
        col *= 1. - .12 * step(.75, fract(at.y / win.z / 4.));     // scan lines
        vec2 e = at / win.xy - .5; o = vec4(col * (1. - .5 * dot(e, e)), 1.);
      }`);
    gl.linkProgram(prog);
  }
  function finishGL() {
    if (at.win !== undefined) return;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "the shader did not build");
    gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
    for (const n of ["win", "box", "ground"]) at[n] = gl.getUniformLocation(prog, n);
  }
  function stand(why) {                                          // everything goes back, the texture above all
    if (off) return; off = true; drop(); cancelAnimationFrame(raf); clearTimeout(t); removeEventListener("resize", resized); cv.remove();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    delete root.dataset.effect; console.warn("[page-in-strips] the plain page instead: " + why);
  }

  let t = 0; const resized = () => { clearTimeout(t); t = setTimeout(() => { place(); snapshot(); }, 150); };
  gl = cv.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return stand("no WebGL2");
  cv.hidden = true; cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9";
  cv.addEventListener("webglcontextlost", () => stand("the graphics context was lost"));
  document.body.append(cv); startGL(); snapshot();
  addEventListener("resize", resized);
}
