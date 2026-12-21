// Security-gap stack from the handoff prototype (#problem).
// The static export is one frozen frame (3 releases, none covered).
// This replays the live loop: a release every 1200ms, then a pentest, then a reset.

const EASE = "cubic-bezier(.2, .8, .2, 1)";
const LABELS = [
  "New feature",
  "New endpoint",
  "Permission change",
  "Dependency update",
  "Database migration",
  "New API",
  "Auth change",
  "Cloud config change",
  "New integration",
  "Role added",
  "Payment flow",
  "Hotfix",
];

function csRed(n) {
  const u = Math.pow((Math.max(1, Math.min(12, n)) - 1) / 11, 0.6);
  const l = 94 - 54 * u;
  return {
    top: `hsl(6, 78%, ${l.toFixed(1)}%)`,
    left: `hsl(6, 70%, ${(l - 7).toFixed(1)}%)`,
    right: `hsl(6, 64%, ${(l - 14).toFixed(1)}%)`,
    line: `hsla(6, 60%, ${Math.max(18, l - 30).toFixed(1)}%, .55)`,
  };
}

function lineFor(rel, un) {
  if (rel === 0) return "Pentest complete · everything shipped so far is covered";
  if (un === 0) return `Pentest run after release ${rel} · all ${rel} covered`;
  const label = LABELS[rel - 1];
  return `Release ${rel} shipped: ${label} · ${un} not covered by a pentest`;
}

export function mountSecurityGap(root) {
  if (!root || root.dataset.gapReady) return;

  const slabs = [...root.querySelectorAll(".cs-slab")];
  const svg = root.querySelector("svg.cs-stack");
  const note = svg?.querySelector(".cs-stack__note");
  const noteGroup = note?.parentElement;
  const markGroup = svg?.querySelector(".cs-stack__mark")?.parentElement;
  const check = noteGroup?.querySelector("path");
  const status = root.querySelector(".cs-caret")?.nextElementSibling;
  const side = root.querySelector(".cs-gapside");
  const num = side?.querySelector('span[style*="112px"]');
  const sub = num?.nextElementSibling;
  const facts = [...(side?.querySelectorAll(".cs-fact b") ?? [])];
  const range = root.querySelector(".cs-range2");
  const fill = root.querySelector(".cs-rangebox__fill");
  const ticks = [...root.querySelectorAll(".cs-ticks i")];
  const [ship, test, reset] = [...(side?.querySelectorAll("button") ?? [])];
  if (slabs.length !== 12 || !noteGroup || !markGroup || !num || !sub || !range || !fill || ticks.length !== 13 || !ship || !test || !reset) return;
  root.dataset.gapReady = "1";

  let rel = 0;
  let base = 0;
  let held = false;
  let rest = 0;

  const paint = (instant) => {
    const cov = Math.min(base, rel);
    const un = rel - cov;
    const coveredAll = un === 0;

    slabs.forEach((slab, i) => {
      const k = i + 1;
      const on = k <= rel;
      const tested = k <= cov;
      const delay = tested ? k * 45 : 0;
      const red = csRed(k - cov);
      const polys = [...slab.querySelectorAll("polygon")];
      const label = slab.querySelector(".cs-stack__lab");
      const colors = tested
        ? { left: "#256a0b", right: "#1e3a24", top: "#2e7d0e", line: "rgba(10,26,12,0)", lab: "#256a0b" }
        : { left: red.left, right: red.right, top: red.top, line: red.line, lab: "#4a6650" };
      slab.style.transition = instant ? "none" : `opacity 280ms ease, transform 460ms ${EASE}`;
      slab.style.opacity = on ? "1" : "0";
      slab.style.transform = on ? "translateY(0px)" : "translateY(-28px)";
      slab.style.pointerEvents = on ? "auto" : "none";
      polys.forEach((poly, p) => {
        const fillColor = p === 0 ? colors.left : p === 1 ? colors.right : colors.top;
        poly.style.transition = instant ? "none" : `fill 320ms ease ${delay}ms, stroke 320ms ease ${delay}ms`;
        poly.setAttribute("fill", fillColor);
        poly.setAttribute("stroke", colors.line);
      });
      if (label) {
        label.style.transition = instant ? "none" : `fill 320ms ease ${delay}ms`;
        label.setAttribute("fill", colors.lab);
      }
    });

    noteGroup.style.transition = instant ? "none" : `transform 460ms ${EASE}`;
    noteGroup.style.transform = `translateY(${-18 * rel}px)`;
    if (check) {
      check.style.transition = instant ? "none" : `opacity 300ms ease ${coveredAll && rel > 0 ? rel * 45 : 0}ms`;
      check.style.opacity = coveredAll ? "1" : "0";
    }
    if (note) {
      note.style.transition = instant ? "none" : "opacity 200ms ease, fill 320ms ease";
      note.style.opacity = coveredAll ? "0" : "1";
      note.setAttribute("fill", un >= 8 ? "#ffffff" : "rgba(10,26,12,.72)");
    }
    markGroup.style.transition = instant ? "none" : `transform 700ms ${EASE}`;
    markGroup.style.transform = `translateY(${-18 * cov}px)`;

    if (status) status.textContent = lineFor(rel, un);
    num.style.transition = instant ? "none" : "color 300ms ease";
    num.style.color = coveredAll ? "#2e7d0e" : "#0a1a0c";
    num.textContent = String(un);
    if (sub) {
      sub.style.color = coveredAll ? "#256a0b" : "#0a1a0c";
      sub.textContent = coveredAll ? "everything is tested" : un === 1 ? "release untested" : "releases untested";
    }
    if (facts[0]) facts[0].textContent = String(rel);
    if (facts[1]) facts[1].textContent = rel === 0 ? "Nothing yet" : LABELS[rel - 1];
    if (facts[2]) facts[2].textContent = rel === 0 ? "Everything" : `${cov} of ${rel}`;

    range.value = String(rel);
    fill.style.transition = instant ? "none" : "";
    fill.style.width = `calc(13px + (100% - 26px) * ${(rel / 12).toFixed(4)})`;
    ticks.forEach((tick, i) => {
      tick.style.transition = instant ? "none" : "";
      tick.style.background = i > rel ? "rgba(10,26,12,.16)" : i <= cov ? "#2e7d0e" : "#0a1a0c";
    });

    const shipOff = rel >= 12;
    const testOff = coveredAll;
    ship.style.opacity = shipOff ? "0.45" : "1";
    ship.setAttribute("aria-disabled", shipOff ? "true" : "false");
    test.style.opacity = testOff ? "0.45" : "1";
    test.setAttribute("aria-disabled", testOff ? "true" : "false");

    if (instant) {
      root.getBoundingClientRect();
      requestAnimationFrame(() => paint(false));
    }
  };

  const commit = (nextRel, nextBase, fromUser) => {
    if (fromUser) held = true;
    rel = nextRel;
    base = nextBase;
    paint(false);
  };

  paint(true);

  slabs.forEach((slab, i) => {
    slab.addEventListener("click", () => commit(i + 1, Math.min(base, i + 1), true));
  });
  range.addEventListener("input", () => {
    const value = Number(range.value);
    commit(value, Math.min(base, value), true);
  });
  ship.addEventListener("click", () => commit(Math.min(12, rel + 1), base, true));
  test.addEventListener("click", () => commit(rel, rel, true));
  reset.addEventListener("click", () => commit(0, 0, true));

  const timer = window.setInterval(() => {
    if (held) return;
    if (rel < 12) commit(rel + 1, base, false);
    else if (base < 12) commit(rel, 12, false);
    else {
      rest += 1;
      if (rest < 3) return;
      rest = 0;
      commit(0, 0, false);
    }
  }, 1200);
  root.dataset.gapTimer = String(timer);
}
