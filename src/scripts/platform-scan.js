// CredShields One target console from the handoff prototype (#platform).
// Seven targets each have their own title, description, and address.
// The scan itself is one sequence: pick, progress, then the results panel.
// Until someone interacts, it advances on its own, the same way the prototype does.

const TARGETS = [
  {
    label: "Website",
    title: "Scan a website",
    addr: "catalog.demoapp.io",
    d: "Web applications tested behind the login: flows, roles, permissions, and business logic.",
  },
  {
    label: "External network",
    title: "Scan an external network",
    addr: "demoapp.io",
    d: "Perimeter vulnerabilities, open ports, and exposed subdomains.",
  },
  {
    label: "API",
    title: "Scan an API",
    addr: "api.demoapp.io/openapi.json",
    d: "API definitions, endpoints, schemas, and authentication risks.",
  },
  {
    label: "GitHub repo",
    title: "Scan a GitHub repo",
    addr: "github.com/demo/catalog",
    d: "Repository code, secrets, dependencies, and risky patterns.",
  },
  {
    label: "Mobile app",
    title: "Scan a mobile app",
    addr: "catalog.apk",
    d: "Mobile app packages, API behaviour, and client side risks.",
  },
  {
    label: "Cloud config",
    title: "Scan a cloud config",
    addr: "cloud account · demo",
    d: "Storage, IAM, networking, and workload configuration drift.",
  },
  {
    label: "SBOM",
    title: "Scan an SBOM",
    addr: "catalog.sbom.json",
    d: "Licence risks, software components, and outdated packages.",
  },
];

const SCAN_STAGES = [
  { label: "Mapping the application", note: "548 endpoints discovered" },
  { label: "Tracing data flows", note: "" },
  { label: "Checking validation, sanitisation, and encoding", note: "" },
  { label: "Attempting exploitation", note: "" },
  { label: "Validating findings", note: "9 findings · 5 verified exploitable" },
];

const DISPLAY = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

function stageIndex(prog) {
  return Math.min(SCAN_STAGES.length - 1, Math.floor(prog / (100 / SCAN_STAGES.length)));
}

function replay(el) {
  el.classList.remove("cs-reveal");
  void el.offsetWidth;
  el.classList.add("cs-reveal");
}

function drawField(canvas, ts) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return false;
  const dpr = window.devicePixelRatio || 1;
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const g = canvas.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const t = ts / 1000;
  const N = 110;
  const M = 44;
  for (let j = 0; j < M; j++) {
    const z = j / (M - 1);
    const persp = 0.3 + z * 0.95;
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * 2;
      const dz = (z - 0.5) * 2;
      const r = Math.sqrt(x * x + dz * dz);
      const y = Math.sin(r * 8 - t * 1.4) * 0.1 * Math.exp(-r * 0.9) + Math.sin(x * 3 + t * 0.6) * 0.015;
      const sx = w / 2 + x * w * 0.62 * persp;
      const sy = h * 0.18 + z * h * 0.62 - y * h * 1.4 * persp;
      let a = (0.12 + z * 0.7) * (0.55 + y * 5);
      a = Math.max(0.06, Math.min(0.95, a)) * (1 - Math.max(0, r - 1.1));
      if (a <= 0.02) continue;
      g.fillStyle = `rgba(168,255,69,${(a * 0.85).toFixed(3)})`;
      const s = 1 + z * 1.6;
      g.fillRect(sx, sy, s, s);
    }
  }
  return true;
}

function buildViews(main) {
  main.innerHTML = `
    <div data-scan-view="pick" class="cs-reveal" style="display: flex; flex-direction: column; gap: 18px;">
      <span class="cs-eyebrow">Choose what to test</span>
      <h3 data-scan-title style='margin: 0; font-family: ${DISPLAY}; font-weight: 600; font-size: 38px; line-height: 1.1; letter-spacing: -0.02em;'></h3>
      <p data-scan-copy style="margin: 0; max-width: 520px; font-size: 17px; line-height: 1.55; color: #4a6650;"></p>
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px;"><span class="cs-addr" data-scan-addr></span><span class="cs-chip">Weekly · Mon 09:00</span></div>
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: 8px;"><button type="button" class="cs-btn cs-btn--primary" data-scan-start>Start scan</button><span class="cs-eyebrow" style="color: #256a0b;">Starts straight away</span></div>
    </div>
    <div data-scan-view="run" style="display: none; flex-direction: column; gap: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 16px;">
        <div><span class="cs-eyebrow" style="display: flex; align-items: center; gap: 8px; color: #256a0b;"><span class="cs-live" style="width: 6px; height: 6px; border-radius: 50%; background: #2e7d0e;"></span>Scan in progress</span>        <div data-scan-run-addr style='margin-top: 8px; font-family: ${MONO}; font-size: 14px;'></div></div>
        <span data-scan-pct style='font-family: ${DISPLAY}; font-weight: 600; font-size: 56px; line-height: .9; letter-spacing: -0.04em; font-variant-numeric: tabular-nums;'>0%</span>
      </div>
      <div class="cs-bar"><span data-scan-bar style="width: 0%;"></span></div>
      <ol class="cs-stages">
        ${SCAN_STAGES.map(
          (stage, i) => `<li data-scan-stage="${i}"><span class="cs-stg" data-scan-mark>${i + 1}</span><span data-scan-label>${stage.label}</span><span data-scan-note style='margin-left: auto; font-family: ${MONO}; font-size: 12.5px; color: #256a0b;'></span></li>`,
        ).join("")}
      </ol>
    </div>
    <div data-scan-view="done" class="cs-reveal" style="display: none; flex-direction: column; gap: 16px;">
      <div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; padding: 14px 18px; border: 1px solid #f0d2c6; border-radius: 3px; background: #fcf0ea;"><strong style="font-size: 16px; font-weight: 600;">5 of 9 issues are verified exploitable</strong><span style="font-size: 14.5px; color: #4a6650;">Confirmed by exploit replay with 90%+ confidence. Fix these first.</span></div>
      <div class="cs-cells">
        <div class="cs-cell">
          <span class="cs-eyebrow">Risk posture</span>
          <div style="margin-top: 10px; display: flex; align-items: baseline; gap: 8px;"><span style='font-family: ${DISPLAY}; font-weight: 600; font-size: 48px; line-height: 1; letter-spacing: -0.04em; color: #ae542a;'>74</span><span style="font-size: 15px; color: #4a6650;">/ 100</span></div>
          <div style="position: relative; margin-top: 16px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px;"><span style="height: 8px; border-radius: 2px; background: #d8eac0;"></span><span style="height: 8px; border-radius: 2px; background: #f0deb4;"></span><span style="height: 8px; border-radius: 2px; background: #f0ccb4;"></span><span style="height: 8px; border-radius: 2px; background: #eabaae;"></span><span style="position: absolute; left: 74%; top: -4px; width: 3px; height: 16px; border-radius: 2px; background: #0a1a0c;"></span></div>
          <div style="margin-top: 8px; display: grid; grid-template-columns: repeat(4, 1fr); font-size: 12px; color: #4a6650;"><span>Low</span><span>Medium</span><span>High</span><span>Critical</span></div>
        </div>
        <div class="cs-cell">
          <span class="cs-eyebrow">Open issues</span>
          <div style='margin-top: 10px; font-family: ${DISPLAY}; font-weight: 600; font-size: 48px; line-height: 1; letter-spacing: -0.04em;'>9</div>
          <div style="margin-top: 14px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; font-size: 14px;">
            <span class="cs-count"><i style="background: #ae542a;"></i>Critical<b>4</b></span><span class="cs-count"><i style="background: #c67218;"></i>High<b>2</b></span><span class="cs-count"><i style="background: #b4961e;"></i>Medium<b>2</b></span><span class="cs-count"><i style="background: #8a9a8c;"></i>Low<b>1</b></span>
          </div>
        </div>
        <div class="cs-cell">
          <span class="cs-eyebrow">This scan</span>
          <div style="margin-top: 12px; display: flex; flex-direction: column; font-size: 14.5px;">
            <span class="cs-fact">Duration<b>45m 32s</b></span><span class="cs-fact">Endpoints discovered<b>548</b></span><span class="cs-fact">Coverage<b>95%</b></span><span class="cs-fact" style="border-bottom: 0;">Next run<b>Mon 09:00</b></span>
          </div>
        </div>
      </div>
              <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px;"><a href="#proof" class="cs-btn cs-btn--primary" data-scan-findings>View findings</a><button type="button" class="cs-textbtn" data-scan-reset>Scan another target →</button></div>
    </div>
  `;
}

export function stopPlatformScan(root) {
  if (!root?.dataset.scanTimer) return;
  window.clearInterval(Number(root.dataset.scanTimer));
  delete root.dataset.scanTimer;
  delete root.dataset.scanReady;
}

export function mountPlatformScan(root, options = {}) {
  if (root?.dataset.scanTimer) stopPlatformScan(root);
  if (!root) return;
  const buttons = [...root.querySelectorAll(".cs-tgt")];
  const steps = [...root.querySelectorAll(".cs-step")];
  const main = root.querySelector(".cs-app__main");
  const canvas = root.querySelector(".cs-field");
  if (buttons.length !== TARGETS.length || !main) return;
  if (steps.length && steps.length !== 3) return;
  root.dataset.scanReady = "1";

  buildViews(main);
  const views = {
    pick: main.querySelector('[data-scan-view="pick"]'),
    run: main.querySelector('[data-scan-view="run"]'),
    done: main.querySelector('[data-scan-view="done"]'),
  };
  const title = main.querySelector("[data-scan-title]");
  const copy = main.querySelector("[data-scan-copy]");
  const addr = main.querySelector("[data-scan-addr]");
  const runAddr = main.querySelector("[data-scan-run-addr]");
  const pct = main.querySelector("[data-scan-pct]");
  const bar = main.querySelector("[data-scan-bar]");
  const stageRows = [...main.querySelectorAll("[data-scan-stage]")];
  const start = main.querySelector("[data-scan-start]");
  const reset = main.querySelector("[data-scan-reset]");
  const findings = main.querySelector("[data-scan-findings]");

  let tgt = 0;
  let scan = "pick";
  let prog = 0;
  let held = false;
  let idle = 0;
  let shown = "";

  const paintTargets = () => {
    buttons.forEach((button, i) => {
      const on = i === tgt;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.style.background = on ? "#e1f1d9" : "transparent";
      button.style.color = on ? "#256a0b" : "#0a1a0c";
    });
  };

  const paintSteps = () => {
    const active = scan === "pick" ? 0 : scan === "run" ? 1 : 2;
    steps.forEach((step, i) => {
      const on = i === active;
      step.setAttribute("aria-pressed", on ? "true" : "false");
      step.style.background = on ? "#25482d" : "#1e3a24";
      step.style.boxShadow = on ? "rgb(244, 248, 244) 0px 2px 0px inset" : "transparent 0px 2px 0px inset";
    });
  };

  const paintStages = () => {
    const current = stageIndex(prog);
    stageRows.forEach((row, i) => {
      const done = i < current;
      const act = i === current;
      const mark = row.querySelector("[data-scan-mark]");
      const label = row.querySelector("[data-scan-label]");
      const note = row.querySelector("[data-scan-note]");
      row.style.opacity = done || act ? "1" : "0.45";
      label.style.fontWeight = act ? "600" : "400";
      mark.textContent = done ? "✓" : String(i + 1);
      mark.classList.toggle("cs-live", act);
      mark.style.background = done ? "#2e7d0e" : act ? "#e1f1d9" : "transparent";
      mark.style.borderColor = done || act ? "#2e7d0e" : "rgba(10,26,12,.25)";
      mark.style.color = done ? "#f4f8f4" : act ? "#256a0b" : "#4a6650";
      note.textContent = done ? SCAN_STAGES[i].note : "";
    });
  };

  const paint = () => {
    const target = TARGETS[tgt];
    paintTargets();
    paintSteps();
    const key = `${scan}:${tgt}`;
    views.pick.style.display = scan === "pick" ? "flex" : "none";
    views.run.style.display = scan === "run" ? "flex" : "none";
    views.done.style.display = scan === "done" ? "flex" : "none";
    if (scan === "pick") {
      title.textContent = target.title;
      copy.textContent = target.d;
      addr.textContent = target.addr;
      if (shown !== key) replay(views.pick);
    } else if (scan === "run") {
      runAddr.textContent = target.addr;
      pct.textContent = `${Math.round(prog)}%`;
      bar.style.width = `${prog}%`;
      paintStages();
    } else if (shown !== key) {
      replay(views.done);
    }
    shown = key;
  };

  const go = (nextScan, nextTgt = tgt, nextProg = 0, fromUser = false) => {
    if (fromUser) held = true;
    tgt = nextTgt;
    scan = nextScan;
    prog = nextProg;
    if (fromUser) idle = 0;
    paint();
  };

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => go("pick", i, 0, true));
  });
  if (steps.length === 3) {
    steps[0].addEventListener("click", () => go("pick", tgt, 0, true));
    steps[1].addEventListener("click", () => go("run", tgt, 0, true));
    steps[2].addEventListener("click", () => go("done", tgt, 100, true));
  }
  start.addEventListener("click", () => go("run", tgt, 0, true));
  reset.addEventListener("click", () => go("pick", tgt, 0, true));
  findings?.addEventListener("click", (event) => {
    if (!options.onFindings) return;
    event.preventDefault();
    held = true;
    options.onFindings();
  });
  root._pickTarget = (index) => {
    if (index >= 0 && index < TARGETS.length) go("pick", index, 0, true);
  };
  root._startScan = () => go("run", tgt, 0, true);
  if (!root.dataset.pickBound) {
    root.dataset.pickBound = "1";
    root.addEventListener("cs-pick-target", (event) => {
      root._pickTarget?.(Number(event.detail));
    });
    root.addEventListener("cs-start-scan", () => root._startScan?.());
  }

  paint();

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timer = window.setInterval(() => {
    if (scan === "run") {
      const next = prog + 1.6;
      idle = 0;
      if (next >= 100) go("done", tgt, 100, false);
      else {
        prog = next;
        paint();
      }
      return;
    }
    if (held || reduced || root.dataset.scanHold === "1") return;
    idle += 1;
    if (scan === "pick" && idle > 24) go("run", tgt, 0, false);
    else if (scan === "done" && idle > (options.doneIdle ?? 50)) {
      idle = 0;
      if (options.onDoneIdle) options.onDoneIdle();
      else go("pick", (tgt + 1) % TARGETS.length, 0, false);
    }
  }, 120);
  root.dataset.scanTimer = String(timer);

  if (!canvas || canvas.dataset.fieldOn) return;
  canvas.dataset.fieldOn = "1";
  if (reduced) {
    drawField(canvas, 0);
    return;
  }
  const loop = (ts) => {
    drawField(canvas, ts);
    root.dataset.scanRaf = String(requestAnimationFrame(loop));
  };
  root.dataset.scanRaf = String(requestAnimationFrame(loop));
}
