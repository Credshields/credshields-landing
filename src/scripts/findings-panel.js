// "Proven findings arrive with the exploit attached" (#proof).
// Each finding is its own tab: title, evidence, and retest state stay with that row.
// Until someone clicks, the selection advances on its own, as in the handoff prototype.

const FINDS = [
  {
    t: "Forged HS256 session cookie grants administrative access",
    sev: "Critical",
    cwe: "CWE-347",
    conf: "100%",
    ep: "/api/admin/metrics",
    d: "The JWT signing secret exposed by /api/debug is accepted by the application. A locally forged session cookie carrying an admin role returned the privileged metrics response.",
    ev: [
      "GET /api/admin/metrics · cookie: forged HS256, role: admin",
      "200 OK · privileged metrics object returned",
    ],
    res: "Observed: forged cookie accepted, admin access granted",
    exp: "Expected: 401 or 403 for a token the login service did not issue",
    re: "Retest: forged cookie rejected · 401",
  },
  {
    t: "Hardcoded HS256 JWT secret permits forged administrative sessions",
    sev: "Critical",
    cwe: "CWE-321",
    conf: "96%",
    ep: "/api/admin/config",
    d: "The signing secret is static, so any role claim can be signed offline and presented as a valid session.",
    ev: [
      "Token signed offline with the disclosed secret · role: admin",
      "GET /api/admin/config · 200 OK",
    ],
    res: "Observed: offline signed token accepted as an admin session",
    exp: "Expected: rotated signing keys held outside the application",
    re: "Retest: offline signed token rejected · 401",
  },
  {
    t: "Unauthenticated /api/debug endpoint discloses the JWT signing secret",
    sev: "Critical",
    cwe: "CWE-862",
    conf: "92%",
    ep: "/api/debug",
    d: "The debug endpoint answers without a session and returns the JWT signing secret together with internal credentials.",
    ev: [
      "GET /api/debug · no session",
      "200 OK · signing secret and internal credentials in body",
    ],
    res: "Observed: secrets readable without authentication",
    exp: "Expected: 401 for unauthenticated requests",
    re: "Retest: /api/debug returns 404",
  },
  {
    t: "Authenticated server side request forgery in /api/fetch",
    sev: "High",
    cwe: "CWE-918",
    conf: "96%",
    ep: "/api/fetch",
    d: "A signed in user can make the server request an internal address and read the response.",
    ev: [
      "POST /api/fetch · url: internal metadata address",
      "200 OK · internal response returned to the caller",
    ],
    res: "Observed: server fetched an internal address on request",
    exp: "Expected: requests limited to an allow list of external hosts",
    re: "Retest: internal address refused · 400",
  },
];

const SEV = {
  Critical: { fg: "#ae542a", bg: "#fcf0ea", border: "#f0d2c6" },
  High: { fg: "#a85e0c", bg: "#fcf3e4", border: "#f0dcb8" },
};

function textOf(node, value) {
  const slot = node.querySelector(".sc-interp") || node;
  slot.textContent = value;
}

function evidenceItem(text, result) {
  const item = document.createElement("li");
  if (result) item.className = "is-result";
  const slot = document.createElement("span");
  slot.textContent = text;
  item.appendChild(slot);
  return item;
}

export function mountFindingsPanel(root) {
  const rows = [...root.querySelectorAll(".cs-frow")];
  const detail = root.querySelector(".cs-app__split")?.children[1];
  if (!detail || rows.length !== FINDS.length) return;

  const meta = detail.children[0];
  const sev = meta.querySelector(".cs-sev");
  const metaBits = [...meta.children].filter((node) => node !== sev && !node.classList.contains("cs-stamp"));
  const stamp = meta.querySelector(".cs-stamp");
  const title = detail.querySelector("h3");
  const desc = detail.querySelector(":scope > p");
  const confidence = detail.querySelector("b");
  const list = detail.querySelector("ol");
  const bar = detail.querySelector(".cs-bar");
  const barFill = bar.querySelector("span");
  const retestBtn = detail.querySelector(".cs-abtn--go") || detail.querySelector(".cs-abtn");
  const ticketBtn = [...detail.querySelectorAll(".cs-abtn")].find((button) => button !== retestBtn);
  const note = retestBtn.parentElement.querySelector(":scope > span");

  let index = Math.max(0, rows.findIndex((row) => row.getAttribute("aria-pressed") === "true"));
  const status = FINDS.map(() => "open");
  const ticketed = FINDS.map(() => false);
  let held = false;
  let retestTimer = 0;

  function paint() {
    const finding = FINDS[index];
    const tone = SEV[finding.sev];
    const state = status[index];

    rows.forEach((row, i) => {
      const on = i === index;
      const rowState = status[i];
      row.setAttribute("aria-pressed", on ? "true" : "false");
      row.style.background = on ? "#f4f8f4" : "#ffffff";
      row.style.boxShadow = `inset 3px 0 0 ${on ? "#2e7d0e" : "transparent"}`;
      const pill = row.querySelector(".cs-st");
      const label = rowState === "fixed" ? "Fixed" : rowState === "retesting" ? "Retesting" : "Open";
      textOf(pill, label);
      pill.style.color = rowState === "fixed" ? "#f4f8f4" : "#4a6650";
      pill.style.background = rowState === "fixed" ? "#2e7d0e" : "transparent";
      pill.style.borderColor = rowState === "fixed" ? "#2e7d0e" : "rgba(10,26,12,.2)";
    });

    sev.style.color = tone.fg;
    sev.style.background = tone.bg;
    sev.style.borderColor = tone.border;
    textOf(sev, finding.sev);
    textOf(metaBits[0], finding.cwe);
    textOf(metaBits[1], finding.ep);
    stamp.className = state === "fixed" ? "cs-stamp cs-stamp--result" : "cs-stamp";
    stamp.style.marginLeft = "auto";
    textOf(stamp, state === "fixed" ? "Retested" : "Validated");
    textOf(title, finding.t);
    textOf(desc, finding.d);
    textOf(confidence, finding.conf);

    list.replaceChildren(
      ...finding.ev.map((line) => evidenceItem(line, false)),
      evidenceItem(finding.res, state !== "fixed"),
      evidenceItem(finding.exp, false),
      ...(state === "fixed" ? [evidenceItem(finding.re, true)] : []),
    );

    bar.style.opacity = state === "retesting" ? "1" : "0";
    barFill.classList.toggle("cs-fill", state === "retesting");
    barFill.style.width = state === "retesting" ? "100%" : "0%";

    retestBtn.className = state === "fixed" ? "cs-abtn" : "cs-abtn cs-abtn--go";
    textOf(retestBtn, state === "fixed" ? "Reopen finding" : state === "retesting" ? "Retesting…" : "Retest issue");
    textOf(ticketBtn, ticketed[index] ? "Ticket created ✓" : "Create Jira ticket");
    note.style.color = state === "fixed" ? "#256a0b" : "#4a6650";
    textOf(
      note,
      state === "fixed"
        ? "Fixed · exploit no longer reproduces"
        : state === "retesting"
          ? "Replaying the exploit against the fix"
          : "Open · exploit reproduces",
    );
  }

  function select(next) {
    held = true;
    index = next;
    paint();
  }

  rows.forEach((row, i) => {
    row.addEventListener("click", () => select(i));
  });

  retestBtn.addEventListener("click", () => {
    held = true;
    const current = status[index];
    if (current === "retesting") return;
    if (current === "fixed") {
      status[index] = "open";
      paint();
      return;
    }
    const target = index;
    status[target] = "retesting";
    clearTimeout(retestTimer);
    paint();
    retestTimer = window.setTimeout(() => {
      status[target] = "fixed";
      paint();
    }, 1900);
  });

  ticketBtn.addEventListener("click", () => {
    held = true;
    ticketed[index] = true;
    paint();
  });

  const timer = window.setInterval(() => {
    if (held) return;
    index = (index + 1) % FINDS.length;
    paint();
  }, 5200);

  paint();

  return () => {
    clearInterval(timer);
    clearTimeout(retestTimer);
  };
}
