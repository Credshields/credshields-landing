// Platform page behaviour from the handoff prototype.
// The product tour has five steps. Launch reuses the homepage scan console.
// Agent tabs, case-study filters, guide filters, and the FAQ are on the same page.

import { mountPlatformScan, stopPlatformScan } from "./platform-scan.js";

const CRUMBS = [
  "Home › New scan",
  "Projects",
  "Projects › Demo Testing Webapp › Overview",
  "Projects › Demo Testing Webapp › Findings",
  "Home › Organisation overview",
];

const AGENTS = [
  {
    name: "Reconnaissance and discovery",
    d: "Maps exposed assets, endpoints, APIs, login flows, and workflows to find each way in.",
    icon: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM21 21l-4.35-4.35",
    items: ["Endpoint and API discovery", "Login flow and session mapping", "Exposed asset listing", "Components with known vulnerabilities", "JavaScript mining to rebuild hidden endpoints"],
  },
  {
    name: "Authentication and authorisation",
    d: "Tests login, sessions, and access control across users, roles, and tenants.",
    icon: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78Zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4",
    items: ["IDOR, BOLA, and BFLA", "JWT, OAuth, and session handling", "Privilege escalation", "Cross user and cross tenant access", "Hardcoded secrets and keys"],
  },
  {
    name: "Exploitation and attack path",
    d: "Runs scoped attacks, adapts payloads to each response, and chains weaknesses into one attack path.",
    icon: "M13 2 3 14h9l-1 8 10-12h-9l1-8Z",
    items: ["SQL injection, SSRF, XSS, and command injection", "API input validation", "Payloads adapted to each response", "Exploit chains across several steps"],
  },
  {
    name: "Business logic",
    d: "Walks each workflow the way a user would, then breaks the rules it relies on.",
    icon: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a9 9 0 0 1-9 9",
    items: ["Workflow and state manipulation", "Payment and transaction abuse", "Rate limit and quota bypass", "Access control gaps across multistep flows"],
  },
  {
    name: "Validation and evidence",
    d: "Reruns each candidate exploit from a clean session and keeps the evidence. If it does not reproduce, it is dropped.",
    icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4",
    items: ["Reproduction from a clean session", "Full HTTP request and response", "Severity, confidence, and impact rating"],
  },
  {
    name: "Remediation and retest",
    d: "Writes the fix for each confirmed finding, then reruns the exploit once the fix ships.",
    icon: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z",
    items: ["Root cause and fix guidance", "Reproducible proof of concept", "OWASP, CWE, and compliance mapping", "Retest after each fix"],
  },
];

const STAGES = [
  "Mapping the application",
  "Tracing data flows",
  "Checking validation, sanitisation, and encoding",
  "Attempting exploitation",
  "Validating findings",
];

const FINDS = [
  { t: "Forged HS256 session cookie grants administrative access", sev: "Critical", cwe: "CWE-347", conf: "100%", ep: "/api/admin/metrics", d: "The JWT signing secret exposed by /api/debug is accepted by the application. A locally forged session cookie carrying an admin role returned the privileged metrics response.", ev: ["GET /api/admin/metrics · cookie: forged HS256, role: admin", "200 OK · privileged metrics object returned"], res: "Observed: forged cookie accepted, admin access granted", exp: "Expected: 401 or 403 for a token the login service did not issue", re: "Retest: forged cookie rejected · 401" },
  { t: "Hardcoded HS256 JWT secret permits forged administrative sessions", sev: "Critical", cwe: "CWE-321", conf: "96%", ep: "/api/admin/config", d: "The signing secret is static, so any role claim can be signed offline and presented as a valid session.", ev: ["Token signed offline with the disclosed secret · role: admin", "GET /api/admin/config · 200 OK"], res: "Observed: offline signed token accepted as an admin session", exp: "Expected: rotated signing keys held outside the application", re: "Retest: offline signed token rejected · 401" },
  { t: "JWT authentication bypass: disclosed HS256 secret allows forged administrator cookies", sev: "Critical", cwe: "CWE-287", conf: "86%", ep: "/api/me", d: "A cookie signed with the disclosed secret is accepted in place of a login, so the session check is bypassed entirely.", ev: ["GET /api/me · cookie: forged HS256, user: admin", "200 OK · administrator profile returned"], res: "Observed: forged cookie accepted without a login", exp: "Expected: sessions issued only by the login flow", re: "Retest: forged cookie rejected · 401" },
  { t: "Unauthenticated /api/debug endpoint discloses the JWT signing secret", sev: "Critical", cwe: "CWE-862", conf: "92%", ep: "/api/debug", d: "The debug endpoint answers without a session and returns the JWT signing secret together with internal credentials.", ev: ["GET /api/debug · no session", "200 OK · signing secret and internal credentials in body"], res: "Observed: secrets readable without authentication", exp: "Expected: 401 for unauthenticated requests", re: "Retest: /api/debug returns 404" },
  { t: "Authenticated server side request forgery in /api/fetch", sev: "High", cwe: "CWE-918", conf: "96%", ep: "/api/fetch", d: "A signed in user can make the server request an internal address and read the response.", ev: ["POST /api/fetch · url: internal metadata address", "200 OK · internal response returned to the caller"], res: "Observed: server fetched an internal address on request", exp: "Expected: requests limited to an allow list of external hosts", re: "Retest: internal address refused · 400" },
];

const SEV = {
  Critical: { fg: "#ae542a", bg: "#fcf0ea", border: "#f0d2c6" },
  High: { fg: "#a85e0c", bg: "#fcf3e4", border: "#f0dcb8" },
};

const QUEUE = [
  { i: 0, due: "2h 14m past SLA", k: "past", who: "JP" },
  { i: 1, due: "6h 41m left", k: "soon", who: "MK" },
  { i: 2, due: "1d 22h left", k: "ok", who: "MK" },
  { i: 3, due: "1d 22h left", k: "ok", who: "MK" },
];

const WEEKS = [
  { w: "W13", n: 14, f: 9 },
  { w: "W14", n: 11, f: 12 },
  { w: "W15", n: 16, f: 10 },
  { w: "W16", n: 9, f: 13 },
  { w: "W17", n: 12, f: 11 },
  { w: "W18", n: 8, f: 14 },
  { w: "W19", n: 10, f: 12 },
  { w: "W20", n: 7, f: 15 },
];

const DUE = { past: "#ae542a", soon: "#a85e0c", ok: "#4a6650" };

function checkItem(text) {
  return `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg><span>${text}</span></li>`;
}

function trackView() {
  return `<div class="cs-view cs-reveal">
    <div class="cs-vhead"><div><h3 class="cs-vtitle">Projects</h3><span class="cs-mono">3 projects · 1 scan in progress</span></div><span class="cs-pill">Workspace · Demo</span></div>
    <div class="cs-proj">
      <div class="cs-proj__top"><span class="cs-avatar" style="background:#2e7d0e">P</span><div style="flex:1 1 220px;min-width:0"><div style="font-size:17px;font-weight:600">Partner API</div><div class="cs-mono">api.demoapp.io/openapi.json</div></div><span class="cs-pill">API</span><span class="cs-pill cs-pill--ok"><span class="cs-live" style="width:6px;height:6px;border-radius:50%;background:#2e7d0e"></span>Scanning</span></div>
      <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span data-live-stage style="font-size:15px;font-weight:600;color:#256a0b">Mapping the application</span><span data-live-pct style="font-family:&quot;Bricolage Grotesque Variable&quot;, &quot;Bricolage Grotesque&quot;, system-ui, sans-serif;font-weight:600;font-size:22px;font-variant-numeric:tabular-nums">38%</span></div>
      <div class="cs-bar" style="margin-top:8px"><span data-live-bar style="width:38%"></span></div>
    </div>
    <button type="button" class="cs-proj" data-open-project>
      <span class="cs-proj__top"><span class="cs-avatar">D</span><span style="flex:1 1 220px;min-width:0"><span style="display:block;font-size:17px;font-weight:600">Demo Testing Webapp</span><span class="cs-mono">catalog.demoapp.io</span></span><span class="cs-pill">Website</span><span class="cs-pill">Weekly · Mon 09:00</span><span class="cs-pill cs-pill--ok">Success</span></span>
      <span class="cs-proj__stats">
        <span class="cs-stat">Risk score<b style="color:#ae542a">74 <i>▲ 0.6</i></b></span>
        <span class="cs-stat">Open issues · 9<span class="cs-sevs"><i style="color:#ae542a;background:#fcf0ea">C 4</i><i style="color:#a85e0c;background:#fcf3e4">H 2</i><i style="color:#8a6f0e;background:#faf4dc">M 2</i><i style="color:#4a6650;background:#eef2ee">L 1</i></span></span>
        <span class="cs-stat">Coverage<b>95%</b></span>
        <span class="cs-stat">Scan time<b>45m 32s</b></span>
        <span class="cs-stat">Last 5 runs<span class="cs-runs"><i class="ok">✓</i><i class="ok">✓</i><i class="no">×</i><i class="ok">✓</i><i class="ok">✓</i></span></span>
      </span>
      <span style="display:block;margin-top:12px;font-size:14px;font-weight:600;color:#2e7d0e">Open project →</span>
    </button>
    <div class="cs-proj">
      <div class="cs-proj__top"><span class="cs-avatar" style="background:#ae542a">L</span><div style="flex:1 1 220px;min-width:0"><div style="font-size:17px;font-weight:600">Learning portal</div><div class="cs-mono">github.com/demo/learning</div></div><span class="cs-pill">GitHub repo</span><span class="cs-pill">Weekly · Mon 22:00</span><span class="cs-pill cs-pill--ok">Success</span></div>
      <div class="cs-proj__stats">
        <span class="cs-stat">Risk score<b style="color:#ae542a">78 <i>▲ 0.2</i></b></span>
        <span class="cs-stat">Open issues · 54<span class="cs-sevs"><i style="color:#ae542a;background:#fcf0ea">C 6</i><i style="color:#a85e0c;background:#fcf3e4">H 12</i><i style="color:#8a6f0e;background:#faf4dc">M 10</i><i style="color:#4a6650;background:#eef2ee">L 26</i></span></span>
        <span class="cs-stat">Coverage<b>89%</b></span>
        <span class="cs-stat">Scan time<b>1h 12m</b></span>
        <span class="cs-stat">Last 5 runs<span class="cs-runs"><i class="ok">✓</i><i class="ok">✓</i><i class="no">×</i><i class="ok">✓</i><i class="ok">✓</i></span></span>
      </div>
    </div>
  </div>`;
}

function prioritiseView() {
  const chips = ["All", "Past SLA", "Due in 24h", "On track"]
    .map((label, i) => `<button type="button" class="cs-fchip" data-filter="${["all", "past", "soon", "ok"][i]}" aria-pressed="${i === 0 ? "true" : "false"}" style="background:${i === 0 ? "#0a1a0c" : "#ffffff"};color:${i === 0 ? "#f4f8f4" : "#0a1a0c"};border-color:${i === 0 ? "#0a1a0c" : "rgba(10,26,12,.2)"}">${label}</button>`)
    .join("");
  const rows = QUEUE.map((row) => {
    const finding = FINDS[row.i];
    return `<button type="button" class="cs-qrow" data-k="${row.k}" data-find="${row.i}"><span class="cs-mono">0${row.i + 1}</span><span style="min-width:0"><span style="display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${finding.t}</span><span style="display:flex;align-items:center;gap:10px;margin-top:6px" class="cs-mono"><span class="cs-sev" style="color:#ae542a;background:#fcf0ea;border-color:#f0d2c6">Critical</span><span>${finding.cwe}</span><span>${finding.ep}</span></span></span><span style="font-size:14px;font-weight:600;white-space:nowrap;color:${DUE[row.k]}">${row.due}</span><span class="cs-init">${row.who}</span></button>`;
  }).join("");
  return `<div style="display:flex;flex-direction:column;flex:1">
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:18px 28px 0;background:#ffffff;border-bottom:1px solid rgba(10,26,12,.12)">
      <span class="cs-avatar">D</span>
      <div style="flex:1 1 240px;min-width:0;padding-bottom:14px"><div style="font-family:&quot;Bricolage Grotesque Variable&quot;, &quot;Bricolage Grotesque&quot;, system-ui, sans-serif;font-weight:600;font-size:22px;letter-spacing:-0.02em;line-height:1.1">Demo Testing Webapp</div><div class="cs-mono" style="margin-top:4px">catalog.demoapp.io · last scan 2h ago</div></div>
      <div class="cs-tabs"><button type="button" class="cs-tab" data-tab="overview" aria-pressed="true" style="color:#0a1a0c;border-bottom-color:#2e7d0e">Overview</button><button type="button" class="cs-tab" data-tab="findings" aria-pressed="false" style="color:#4a6650;border-bottom-color:transparent">Findings</button></div>
      <button type="button" class="cs-abtn cs-abtn--go" data-rescan style="margin-bottom:12px">Rescan project</button>
    </div>
    <div class="cs-view cs-reveal">
      <div style="display:flex;flex-wrap:wrap;gap:12px">
        <div class="cs-callout" style="background:#fcf0ea;border-color:#f0d2c6"><strong>5 of 9 issues are verified exploitable</strong><span>Confirmed by exploit replay with 90%+ confidence. Fix these first.</span></div>
        <div class="cs-callout" style="background:#fcf6e4;border-color:#f0e2bc"><strong>1 issue is past SLA, 1 more due within 24h</strong><span>Org policy: critical within 48h, high within 7 days.</span></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">
        <div style="flex:2 1 520px;min-width:0;background:#ffffff;border:1px solid rgba(10,26,12,.12);border-radius:3px;overflow:hidden">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(10,26,12,.12)"><div><div style="font-size:16px;font-weight:600">Fix first</div><div class="cs-mono">Critical and high issues, ordered by time to SLA breach</div></div><div style="display:flex;flex-wrap:wrap;gap:6px">${chips}</div></div>
          ${rows}
          <div data-queue-note style="padding:12px 16px" class="cs-mono">Showing 4 of 6 critical and high issues</div>
        </div>
        <div style="flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:12px">
          <div class="cs-mini"><span class="cs-eyebrow">Risk posture</span><div style="margin-top:8px;display:flex;align-items:baseline;gap:8px"><span style="font-family:&quot;Bricolage Grotesque Variable&quot;, &quot;Bricolage Grotesque&quot;, system-ui, sans-serif;font-weight:600;font-size:40px;line-height:1;letter-spacing:-0.04em;color:#ae542a">74</span><span style="font-size:14px;color:#4a6650">/ 100 · up 0.6 since last run</span></div></div>
          <div class="cs-mini"><span class="cs-eyebrow">Since last run</span><div class="cs-trio"><span><b style="color:#ae542a">+2</b>New</span><span><b style="color:#256a0b">−1</b>Fixed</span><span><b>7</b>Recurring</span></div></div>
          <div class="cs-mini"><span class="cs-eyebrow">SLA health</span><div class="cs-trio"><span><b style="color:#ae542a">1</b>Breached</span><span><b style="color:#a85e0c">1</b>Due in 24h</span><span><b style="color:#256a0b">4</b>On track</span></div></div>
        </div>
      </div>
    </div>
  </div>`;
}

function findingsShell() {
  return `<div style="display:flex;flex-direction:column;flex:1">
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:18px 28px 0;background:#ffffff;border-bottom:1px solid rgba(10,26,12,.12)">
      <span class="cs-avatar">D</span>
      <div style="flex:1 1 240px;min-width:0;padding-bottom:14px"><div style="font-family:&quot;Bricolage Grotesque Variable&quot;, &quot;Bricolage Grotesque&quot;, system-ui, sans-serif;font-weight:600;font-size:22px;letter-spacing:-0.02em;line-height:1.1">Demo Testing Webapp</div><div class="cs-mono" style="margin-top:4px">catalog.demoapp.io · last scan 2h ago</div></div>
      <div class="cs-tabs"><button type="button" class="cs-tab" data-tab="overview" aria-pressed="false" style="color:#4a6650;border-bottom-color:transparent">Overview</button><button type="button" class="cs-tab" data-tab="findings" aria-pressed="true" style="color:#0a1a0c;border-bottom-color:#2e7d0e">Findings</button></div>
      <button type="button" class="cs-abtn cs-abtn--go" data-rescan style="margin-bottom:12px">Rescan project</button>
    </div>
    <div class="cs-reveal" style="flex:1;display:flex;flex-direction:column">
      <div class="cs-app__split" style="flex:1">
        <div style="background:#ffffff;border-right:1px solid rgba(10,26,12,.12);display:flex;flex-direction:column" data-find-list></div>
        <div style="background:#ffffff;padding:28px 32px;display:flex;flex-direction:column;gap:16px" data-find-detail></div>
      </div>
    </div>
  </div>`;
}

function reportView() {
  const weeks = WEEKS.map((week, i) => {
    const hn = Math.round((week.n / 16) * 84);
    const hf = Math.round((week.f / 16) * 84);
    const on = i === 7;
    return `<button type="button" class="cs-wk" data-week="${i}" aria-pressed="${on ? "true" : "false"}" style="background:${on ? "#f4f8f4" : "transparent"};opacity:${on ? 1 : 0.6}"><span>${week.n}</span><span class="cs-wk__up"><i style="height:${hn}px;background:#e9b3a2"></i></span><span class="cs-wk__down"><i style="height:${hf}px;background:#2e7d0e"></i></span><span>${week.f}</span><span style="color:#0a1a0c">${week.w}</span></button>`;
  }).join("");
  const totalNew = WEEKS.reduce((sum, week) => sum + week.n, 0);
  const totalFixed = WEEKS.reduce((sum, week) => sum + week.f, 0);
  return `<div class="cs-view cs-reveal">
    <div class="cs-vhead"><div><h3 class="cs-vtitle">Organisation overview</h3><span class="cs-mono">3 projects · 23 assets · last 8 weeks</span></div><button type="button" class="cs-abtn" data-export>Export report</button></div>
    <div class="cs-cells" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))">
      <div class="cs-kpi"><span class="cs-eyebrow">Org risk score</span><div class="cs-kpi__v" style="color:#ae542a">54<i>/ 100</i></div><div class="cs-kpi__s">Up 0.4 vs last week</div></div>
      <div class="cs-kpi"><span class="cs-eyebrow">Critical open</span><div class="cs-kpi__v" style="color:#ae542a">7</div><div class="cs-kpi__s">1 past SLA · 2 due today</div></div>
      <div class="cs-kpi"><span class="cs-eyebrow">MTTR · critical</span><div class="cs-kpi__v">3.2<i>days</i></div><div class="cs-kpi__s">Target: 2 days or less</div></div>
      <div class="cs-kpi"><span class="cs-eyebrow">SLA compliance</span><div class="cs-kpi__v">87%</div><div class="cs-kpi__s">Goal 95% · 30 days</div></div>
      <div class="cs-kpi"><span class="cs-eyebrow">Asset coverage</span><div class="cs-kpi__v" style="color:#ae542a">18<i>/ 23 assets</i></div><div class="cs-kpi__s">5 not scanned in 30 days</div></div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:16px;flex:1;align-items:stretch">
      <div style="flex:2 1 480px;min-width:0;background:#ffffff;border:1px solid rgba(10,26,12,.12);border-radius:3px;padding:18px 20px">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px"><div><div style="font-size:16px;font-weight:600">Remediation velocity</div><div class="cs-mono">New findings against fixed, by week</div></div></div>
        <div style="margin-top:14px;display:flex;gap:6px">${weeks}</div>
      </div>
      <div style="flex:1 1 240px;min-width:0;background:#ffffff;border:1px solid rgba(10,26,12,.12);border-radius:3px;padding:18px 20px;display:flex;flex-direction:column;gap:14px" data-week-side>
        <div><span class="cs-eyebrow">Week <span data-week-label>W20</span></span><div class="cs-trio" style="margin-top:10px"><span><b style="color:#ae542a" data-week-new>7</b>New</span><span><b style="color:#256a0b" data-week-fixed>15</b>Fixed</span></div><div data-week-net style="margin-top:10px;font-size:14px;color:#4a6650">8 more fixed than found</div></div>
        <div style="margin-top:auto;padding-top:14px;border-top:1px solid rgba(10,26,12,.12)"><span class="cs-eyebrow">All 8 weeks</span><div class="cs-trio" style="margin-top:10px"><span><b>${totalNew}</b>New</span><span><b>${totalFixed}</b>Fixed</span></div></div>
      </div>
    </div>
  </div>`;
}

function paintAgent(root, index) {
  const tabs = [...root.querySelectorAll(".cs-ag__tab")];
  const panel = root.querySelector(".cs-ag__panel");
  const agent = AGENTS[index];
  if (!panel || !agent) return;
  tabs.forEach((tab, i) => {
    const on = i === index;
    tab.setAttribute("aria-pressed", on ? "true" : "false");
    tab.style.background = on ? "#0a1a0c" : "#ffffff";
    tab.style.color = on ? "#f4f8f4" : "#0a1a0c";
    tab.style.borderColor = on ? "#0a1a0c" : "rgba(10,26,12,.12)";
    const iconWrap = tab.querySelector(".cs-ag__tic");
    const icon = tab.querySelector("svg");
    if (iconWrap) iconWrap.style.background = on ? "rgba(168,255,69,.16)" : "#e1f1d9";
    if (icon) icon.style.stroke = on ? "#a8ff45" : "#2e7d0e";
  });
  panel.querySelector(".cs-ag__ic path")?.setAttribute("d", agent.icon);
  const name = panel.querySelector(".cs-ag__name");
  const copy = panel.querySelector(".cs-ag__d");
  if (name) name.textContent = agent.name;
  if (copy) copy.textContent = agent.d;
  const list = panel.querySelector(".cs-ag__list");
  if (list) list.innerHTML = agent.items.map(checkItem).join("");
}

function bindFilters(buttons, cards, read) {
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      buttons.forEach((other, otherIndex) => {
        const on = otherIndex === index;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const key = button.dataset.filter;
      cards.forEach((card) => {
        const kind = read(card);
        const show = !key || key === "all" || kind === "more" || kind.split(/\s+/).includes(key);
        card.classList.toggle("is-dim", !show);
      });
    });
  });
}

export function mountPlatformPage(root) {
  if (!root || root.dataset.platformReady) return;
  const top = root.querySelector("#top");
  const body = root.querySelector(".cs-tour__body");
  const crumb = root.querySelector(".cs-app__crumb");
  const steps = [...root.querySelectorAll(".cs-tstep")];
  if (!top || !body || steps.length !== 5) return;
  root.dataset.platformReady = "1";

  const launchHTML = body.innerHTML;
  let step = 0;
  let held = false;
  let idle = 0;
  let live = 38;
  let week = 7;
  let finding = 0;
  const status = FINDS.map(() => "open");
  const tickets = FINDS.map(() => false);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scanOptions = () => ({
    doneIdle: 42,
    onFindings: () => showStep(3, true),
    onDoneIdle: () => {
      if (!held && step === 0) showStep(1, false);
    },
  });

  const paintSteps = () => {
    steps.forEach((button, index) => {
      const on = index === step;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.style.background = on ? "#25482d" : "#1e3a24";
      button.style.boxShadow = on ? "rgb(244, 248, 244) 0px 2px 0px inset" : "transparent 0px 2px 0px inset";
    });
    if (crumb) crumb.textContent = CRUMBS[step];
  };

  const paintFinding = () => {
    const list = body.querySelector("[data-find-list]");
    const detail = body.querySelector("[data-find-detail]");
    if (!list || !detail) return;
    const item = FINDS[finding];
    const state = status[finding];
    const tone = SEV[item.sev];
    list.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid rgba(10,26,12,.12)"><span class="cs-eyebrow">Findings</span><span class="cs-eyebrow">Sorted by severity</span></div>
      ${FINDS.map((entry, index) => {
        const on = index === finding;
        const entryState = status[index];
        const entryTone = SEV[entry.sev];
        const label = entryState === "fixed" ? "Fixed" : entryState === "retesting" ? "Retesting" : "Open";
        return `<button type="button" class="cs-frow" data-find="${index}" aria-pressed="${on ? "true" : "false"}" style="background:${on ? "#f4f8f4" : "#ffffff"};box-shadow:inset 3px 0 0 ${on ? "#2e7d0e" : "transparent"}"><span style="font-size:16px;font-weight:600;line-height:1.3;color:#0a1a0c">${entry.t}</span><span style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-family:&quot;JetBrains Mono Variable&quot;, &quot;JetBrains Mono&quot;, ui-monospace, monospace;font-size:12px;color:#4a6650"><span class="cs-sev" style="color:${entryTone.fg};background:${entryTone.bg};border-color:${entryTone.border}">${entry.sev}</span><span>${entry.cwe}</span><span>Confidence <b style="color:#256a0b">${entry.conf}</b></span><span class="cs-st" style="margin-left:auto;color:${entryState === "fixed" ? "#f4f8f4" : "#4a6650"};background:${entryState === "fixed" ? "#2e7d0e" : "transparent"};border-color:${entryState === "fixed" ? "#2e7d0e" : "rgba(10,26,12,.2)"}">${label}</span></span></button>`;
      }).join("")}
      <div style="margin-top:auto;padding:16px 20px;font-size:13px;color:#4a6650">5 of 9 open issues shown</div>`;
    const evidence = item.ev.map((line) => `<li>${line}</li>`).concat([
      `<li class="${state === "fixed" ? "" : "is-result"}">${item.res}</li>`,
      `<li>${item.exp}</li>`,
      state === "fixed" ? `<li class="is-result">${item.re}</li>` : "",
    ]).join("");
    detail.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-family:&quot;JetBrains Mono Variable&quot;, &quot;JetBrains Mono&quot;, ui-monospace, monospace;font-size:12px;color:#4a6650"><span class="cs-sev" style="color:${tone.fg};background:${tone.bg};border-color:${tone.border}">${item.sev}</span><span>${item.cwe}</span><span>${item.ep}</span><span class="${state === "fixed" ? "cs-stamp cs-stamp--result" : "cs-stamp"}" style="margin-left:auto"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"></path></svg>${state === "fixed" ? "Retested" : "Validated"}</span></div>
      <h3 style="margin:0;font-family:&quot;Bricolage Grotesque Variable&quot;, &quot;Bricolage Grotesque&quot;, system-ui, sans-serif;font-weight:600;font-size:26px;line-height:1.14;letter-spacing:-0.02em">${item.t}</h3>
      <p style="margin:0;font-size:15.5px;line-height:1.6;color:#4a6650">${item.d}</p>
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span class="cs-eyebrow">Evidence</span><span style="font-family:&quot;JetBrains Mono Variable&quot;, &quot;JetBrains Mono&quot;, ui-monospace, monospace;font-size:12px;color:#4a6650">Confidence <b style="color:#256a0b">${item.conf}</b></span></div>
      <ol class="cs-evidence cs-evidence--ink" style="margin:0">${evidence}</ol>
      <div class="cs-bar" style="height:4px;opacity:${state === "retesting" ? 1 : 0}"><span class="${state === "retesting" ? "cs-fill" : ""}" style="width:${state === "retesting" ? "100%" : "0%"}"></span></div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:auto"><button type="button" class="${state === "fixed" ? "cs-abtn" : "cs-abtn cs-abtn--go"}" data-retest>${state === "fixed" ? "Reopen finding" : state === "retesting" ? "Retesting…" : "Retest issue"}</button><button type="button" class="cs-abtn" data-ticket>${tickets[finding] ? "Ticket created ✓" : "Create Jira ticket"}</button><span style="margin-left:auto;font-size:13.5px;color:${state === "fixed" ? "#256a0b" : "#4a6650"}">${state === "fixed" ? "Fixed · exploit no longer reproduces" : state === "retesting" ? "Replaying the exploit against the fix" : "Open · exploit reproduces"}</span></div>`;
    list.querySelectorAll("[data-find]").forEach((button) => {
      button.addEventListener("click", () => {
        held = true;
        finding = Number(button.dataset.find);
        paintFinding();
      });
    });
    detail.querySelector("[data-retest]")?.addEventListener("click", () => {
      held = true;
      if (status[finding] === "retesting") return;
      status[finding] = status[finding] === "fixed" ? "open" : "retesting";
      paintFinding();
      if (status[finding] === "retesting") {
        window.setTimeout(() => {
          if (status[finding] !== "retesting") return;
          status[finding] = "fixed";
          if (step === 3) paintFinding();
        }, 1900);
      }
    });
    detail.querySelector("[data-ticket]")?.addEventListener("click", () => {
      held = true;
      tickets[finding] = true;
      paintFinding();
    });
  };

  const paintWeek = () => {
    const current = WEEKS[week];
    const diff = current.f - current.n;
    body.querySelectorAll("[data-week]").forEach((button) => {
      const on = Number(button.dataset.week) === week;
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.style.background = on ? "#f4f8f4" : "transparent";
      button.style.opacity = on ? "1" : "0.6";
    });
    const label = body.querySelector("[data-week-label]");
    const fresh = body.querySelector("[data-week-new]");
    const fixed = body.querySelector("[data-week-fixed]");
    const net = body.querySelector("[data-week-net]");
    if (label) label.textContent = current.w;
    if (fresh) fresh.textContent = String(current.n);
    if (fixed) fixed.textContent = String(current.f);
    if (net) net.textContent = diff > 0 ? `${diff} more fixed than found` : diff < 0 ? `${-diff} more found than fixed` : "As many fixed as found";
  };

  const bindView = () => {
    body.querySelector("[data-open-project]")?.addEventListener("click", () => showStep(2, true));
    body.querySelector("[data-rescan]")?.addEventListener("click", () => {
      showStep(0, true);
      top.dispatchEvent(new CustomEvent("cs-start-scan"));
    });
    body.querySelectorAll("[data-tab]").forEach((tab) => {
      tab.addEventListener("click", () => showStep(tab.dataset.tab === "findings" ? 3 : 2, true));
    });
    body.querySelectorAll(".cs-fchip").forEach((chip) => {
      chip.addEventListener("click", () => {
        held = true;
        const key = chip.dataset.filter;
        body.querySelectorAll(".cs-fchip").forEach((other) => {
          const on = other === chip;
          other.setAttribute("aria-pressed", on ? "true" : "false");
          other.style.background = on ? "#0a1a0c" : "#ffffff";
          other.style.color = on ? "#f4f8f4" : "#0a1a0c";
          other.style.borderColor = on ? "#0a1a0c" : "rgba(10,26,12,.2)";
        });
        const rows = [...body.querySelectorAll(".cs-qrow")];
        rows.forEach((row) => {
          row.hidden = key !== "all" && row.dataset.k !== key;
        });
        const visible = rows.filter((row) => !row.hidden).length;
        const note = body.querySelector("[data-queue-note]");
        if (note) note.textContent = key === "all" ? "Showing 4 of 6 critical and high issues" : `Showing ${visible}`;
      });
    });
    body.querySelectorAll(".cs-qrow").forEach((row) => {
      row.addEventListener("click", () => {
        finding = Number(row.dataset.find);
        showStep(3, true);
      });
    });
    if (step === 3) paintFinding();
    body.querySelectorAll("[data-week]").forEach((button) => {
      button.addEventListener("click", () => {
        held = true;
        week = Number(button.dataset.week);
        paintWeek();
      });
    });
    body.querySelector("[data-export]")?.addEventListener("click", (event) => {
      held = true;
      event.currentTarget.textContent = "Report exported ✓";
    });
  };

  function showStep(next, fromUser, startScan = false) {
    if (fromUser) {
      held = true;
      top.dataset.scanHold = "1";
    }
    step = next;
    idle = 0;
    paintSteps();
    if (next === 0) {
      if (!body.querySelector(".cs-tgt")) {
        stopPlatformScan(top);
        body.innerHTML = launchHTML;
        mountPlatformScan(top, scanOptions());
      }
      if (startScan) top.dispatchEvent(new CustomEvent("cs-start-scan"));
      return;
    }
    stopPlatformScan(top);
    if (next === 1) {
      live = 38;
      body.innerHTML = trackView();
    } else if (next === 2) body.innerHTML = prioritiseView();
    else if (next === 3) body.innerHTML = findingsShell();
    else body.innerHTML = reportView();
    bindView();
  }

  steps.forEach((button, index) => {
    button.addEventListener("click", () => showStep(index, true));
  });
  root.querySelectorAll(".cs-surf").forEach((card, index) => {
    card.addEventListener("click", () => {
      showStep(0, true);
      top.dispatchEvent(new CustomEvent("cs-pick-target", { detail: index }));
    });
  });
  root.querySelectorAll(".cs-ag__tab").forEach((tab, index) => {
    tab.addEventListener("click", () => {
      held = true;
      paintAgent(root, index);
    });
  });

  const caseButtons = [...root.querySelectorAll('#cases [aria-label="Filter case studies"] .cs-gflt')];
  ["all", "appsec", "cloud", "web3", "mobile", "redteam"].forEach((key, index) => {
    if (caseButtons[index]) caseButtons[index].dataset.filter = key;
  });
  bindFilters(caseButtons, [...root.querySelectorAll("#cases .cs-guide")], (card) => card.dataset.cats || "more");

  const guideButtons = [...root.querySelectorAll('#guides [aria-label="Filter guides"] .cs-gflt')];
  ["all", "def", "comp"].forEach((key, index) => {
    if (guideButtons[index]) guideButtons[index].dataset.filter = key;
  });
  bindFilters(guideButtons, [...root.querySelectorAll("#guides .cs-guide")], (card) => card.dataset.kind || "more");

  root.querySelectorAll("#faq .cs-faq").forEach((button) => {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") === "true";
      root.querySelectorAll("#faq .cs-faq").forEach((other) => {
        const on = other === button && !open;
        other.setAttribute("aria-expanded", on ? "true" : "false");
        const marks = other.querySelectorAll(".sc-interp");
        const mark = marks[marks.length - 1];
        if (mark) mark.textContent = on ? "−" : "+";
        const panel = other.nextElementSibling;
        if (panel && panel.tagName === "P") panel.hidden = !on;
      });
    });
  });

  mountPlatformScan(top, scanOptions());
  paintSteps();

  window.setInterval(() => {
    if (step === 1) {
      live = live >= 100 ? 0 : live + 0.4;
      const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(live / (100 / STAGES.length)))];
      const label = body.querySelector("[data-live-stage]");
      const pct = body.querySelector("[data-live-pct]");
      const bar = body.querySelector("[data-live-bar]");
      if (label) label.textContent = stage;
      if (pct) pct.textContent = `${Math.round(live)}%`;
      if (bar) bar.style.width = `${live}%`;
    }
    if (held || reduced || step === 0) return;
    idle += 1;
    if (step === 3 && idle === 18 && status[finding] === "open") {
      status[finding] = "retesting";
      paintFinding();
    }
    if (step === 3 && idle === 34 && status[finding] === "retesting") {
      status[finding] = "fixed";
      paintFinding();
    }
    if (step === 4 && idle % 8 === 0) {
      week = (week + 1) % WEEKS.length;
      paintWeek();
    }
    if (idle > 58) showStep(step === 4 ? 0 : step + 1, false);
  }, 120);
}
