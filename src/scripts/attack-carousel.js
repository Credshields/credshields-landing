// "The agents attack the app" carousel (#how).
// The static export is one frozen frame (slide 02 active, no controls wired).
// Each slide keeps its own map; becoming active replays that slide's motion.

const STAMP = `<g class="cs-flag"><path d="M495 149 V95" stroke="#0a1a0c" stroke-width="2" stroke-linecap="round" fill="none"></path><rect x="427" y="66" width="122" height="30" rx="3" fill="#1e3a24"></rect><rect x="423" y="62" width="122" height="30" rx="3" fill="#2e7d0e"></rect><path d="M438 77 l5 5 l9 -10" fill="none" stroke="#f4f8f4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path><text x="461" y="81.5" fill="#f4f8f4" style="font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace; font-size: 11px; letter-spacing: .1em">VALIDATED</text></g>`;

function svgNode(markup) {
  const doc = new DOMParser().parseFromString(
    `<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,
    "image/svg+xml",
  );
  return doc.documentElement.firstElementChild;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ensureValidated(panel) {
  const svg = panel.querySelector("svg");
  if (!svg) return;
  const label = [...svg.querySelectorAll("text")].find((node) => node.textContent.trim() === "Admin access");
  const group = label?.parentElement;
  if (group && !group.querySelector(".cs-check")) {
    const check = document.createElementNS("http://www.w3.org/2000/svg", "path");
    check.setAttribute("class", "cs-check");
    check.setAttribute("d", "M487 149 l5.5 4.5 l10 -9");
    check.setAttribute("fill", "none");
    check.setAttribute("stroke", "#f4f8f4");
    check.setAttribute("stroke-width", "2.5");
    check.setAttribute("stroke-linecap", "round");
    check.setAttribute("stroke-linejoin", "round");
    group.insertBefore(check, label);
  }
  if (!svg.querySelector(".cs-flag")) svg.appendChild(svgNode(STAMP));
}

function clearMotion(panel) {
  panel.querySelectorAll(".cs-pop").forEach((node) => node.classList.remove("cs-pop"));
  panel.querySelectorAll(".cs-edge").forEach((edge) => edge.classList.remove("cs-draw", "cs-draw2"));
  panel.querySelector(".cs-check")?.classList.remove("cs-pop");
}

function replay(panel, index) {
  clearMotion(panel);
  if (index === 3) ensureValidated(panel);
  if (reducedMotion()) return;
  void panel.offsetWidth;
  if (index === 0) {
    panel.querySelectorAll(".cs-node").forEach((node) => node.classList.add("cs-pop"));
    panel.querySelectorAll(".cs-edge").forEach((edge) => edge.classList.add("cs-draw"));
  } else if (index === 2) {
    panel.querySelectorAll(".cs-edge").forEach((edge) => {
      if (edge.getAttribute("stroke") === "#2e7d0e") edge.classList.add("cs-draw2");
    });
  } else if (index === 3) {
    panel.querySelector(".cs-check")?.classList.add("cs-pop");
  }
}

function syncProbe(panels, index, walkerTemplate) {
  const probe = panels[1];
  const svg = probe?.querySelector("svg");
  if (!svg) return;
  svg.querySelector(".cs-walker")?.remove();
  if (index === 1 && walkerTemplate) {
    const walker = walkerTemplate.cloneNode(true);
    walker.classList.add("cs-walker");
    const firstNode = svg.querySelector(".cs-node");
    if (firstNode) firstNode.before(walker);
  }
  probe.querySelectorAll(".cs-ring").forEach((ring) => {
    if (index !== 1 || reducedMotion()) {
      ring.style.display = "none";
      return;
    }
    ring.style.display = "";
    ring.classList.remove("cs-ring");
    void ring.getBoundingClientRect();
    ring.classList.add("cs-ring");
  });
}

export function mountAttackCarousel(section) {
  if (!section || section.dataset.attackReady) return;
  const track = section.querySelector(".cs-track");
  const panels = [...section.querySelectorAll(".cs-panel")];
  const dots = [...section.querySelectorAll(".cs-dot")];
  const prev = section.querySelector('[aria-label="Previous step"]');
  const next = section.querySelector('[aria-label="Next step"]');
  if (!track || panels.length !== 4 || dots.length !== 4 || !prev || !next) return;

  section.dataset.attackReady = "1";
  const walkerSource = panels[1].querySelector("animateMotion")?.parentElement;
  const walkerTemplate = walkerSource?.cloneNode(true) ?? null;
  walkerSource?.remove();

  let cap = 0;
  let held = false;
  let scrolling = false;
  let scrollTimer = 0;
  let primed = false;

  const paintDots = (index) => {
    dots.forEach((dot, i) => {
      const on = i === index;
      dot.setAttribute("aria-pressed", on ? "true" : "false");
      dot.style.width = on ? "28px" : "8px";
      dot.style.background = on ? "#2e7d0e" : "rgba(10,26,12,.2)";
    });
  };

  const show = (index) => {
    cap = index;
    panels.forEach((panel, i) => {
      panel.style.opacity = i === index ? "1" : "0.5";
    });
    paintDots(index);
    replay(panels[index], index);
    syncProbe(panels, index, walkerTemplate);
  };

  const scrollTo = (index) => {
    scrolling = true;
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      scrolling = false;
    }, 900);
    track.scrollTo({
      left: index * (track.clientWidth + 24),
      behavior: primed ? "smooth" : "auto",
    });
    primed = true;
  };

  const go = (index, fromUser) => {
    if (fromUser) held = true;
    const nextIndex = (index + panels.length) % panels.length;
    show(nextIndex);
    scrollTo(nextIndex);
  };

  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => go(i, true));
  });
  prev.addEventListener("click", () => go(cap - 1, true));
  next.addEventListener("click", () => go(cap + 1, true));

  const hold = () => {
    held = true;
  };
  track.addEventListener("wheel", hold, { passive: true });
  track.addEventListener("pointerdown", hold);
  track.addEventListener("touchstart", hold, { passive: true });
  track.addEventListener("scroll", () => {
    if (scrolling) return;
    const index = Math.round(track.scrollLeft / (track.clientWidth + 24));
    if (index !== cap && index >= 0 && index < panels.length) show(index);
  });

  show(0);
  scrollTo(0);
  if (!reducedMotion()) {
    window.setInterval(() => {
      if (held) return;
      go(cap + 1, false);
    }, 4500);
  }
}
