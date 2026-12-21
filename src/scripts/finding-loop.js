// "A finding closes when the exploit stops working" (#fix).
// Five steps share one loop. The marker travels to the active step,
// and that step's copy fades up. The export is frozen on the last step.

const LOOPFR = [0, 0.2177, 0.3744, 0.6256, 0.7823];
const STATUS = [
  "Exploit found",
  "Exploit reproduced",
  "Reported with evidence",
  "Fix shipped",
  "Closed: the exploit no longer works",
];

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function paintStation(station, index, node) {
  const on = index === node;
  const done = index < node;
  const height = on ? 16 : done ? 9 : 6;
  const side = on ? "#1e3a24" : done ? "#2e7d0e" : "#d3dcd4";
  const top = on ? "#2e7d0e" : done ? "#e1f1d9" : "#ffffff";
  const line = on ? "#1e3a24" : done ? "#2e7d0e" : "#4a6650";
  const ellipses = station.querySelectorAll("ellipse");
  ellipses[1]?.setAttribute("fill", side);
  const wall = station.querySelector(".cs-stn__wall");
  if (wall) {
    wall.setAttribute("fill", side);
    wall.style.transform = `scaleY(${(height / 16).toFixed(3)})`;
  }
  const lift = station.querySelector("g");
  if (lift) lift.style.transform = `translateY(${-height}px)`;
  const cap = lift?.querySelector("ellipse");
  cap?.setAttribute("fill", top);
  cap?.setAttribute("stroke", line);
  const mark = lift?.querySelector("text");
  if (mark) {
    mark.textContent = on ? "" : done ? "✓" : String(index + 1);
    mark.setAttribute("fill", done ? "#256a0b" : "#4a6650");
  }
  const label = station.querySelector(":scope > text");
  label?.setAttribute("fill", on ? "#0a1a0c" : done ? "#256a0b" : "#4a6650");
}

export function mountFindingLoop(section) {
  if (!section || section.dataset.fixReady) return;
  const panels = [...section.querySelectorAll(".cs-fixd__p")];
  const dots = [...section.querySelectorAll(".cs-dot")];
  const stations = [...section.querySelectorAll(".cs-stn")];
  const svg = section.querySelector("svg");
  const prev = section.querySelector('[aria-label="Previous step"]');
  const next = section.querySelector('[aria-label="Next step"]');
  const arc = svg?.querySelector('path[pathLength="100"]');
  const status = svg?.querySelector('text[y="228"]');
  const flag = svg?.querySelector(".cs-flag");
  const rotators = svg ? [...svg.querySelectorAll('[style*="rotate"]')] : [];
  if (
    panels.length !== 5 ||
    dots.length !== 5 ||
    stations.length !== 5 ||
    !svg ||
    !arc ||
    !status ||
    !flag ||
    rotators.length !== 4 ||
    !prev ||
    !next
  ) {
    return;
  }

  section.dataset.fixReady = "1";
  let node = 0;
  let lap = 0;
  let held = false;

  const paint = (index, lapValue, animateCopy) => {
    node = index;
    lap = lapValue;
    const turn = index + 5 * lapValue;
    const deg = -90 + 72 * turn;
    rotators.forEach((el, i) => {
      el.style.transform = `rotate(${i % 2 === 0 ? deg : -deg}deg)`;
    });
    arc.style.strokeDasharray = `${(LOOPFR[index] * 100).toFixed(2)} 100`;
    arc.style.opacity = index === 0 ? "0" : "1";
    status.textContent = STATUS[index];
    status.setAttribute("fill", index >= 3 ? "#256a0b" : "#4a6650");
    stations.forEach((station, i) => paintStation(station, i, index));
    panels.forEach((panel, i) => {
      if (!animateCopy && i === index) return;
      panel.classList.toggle("is-on", i === index);
    });
    if (!animateCopy) panels.forEach((panel) => panel.classList.remove("is-on"));
    dots.forEach((dot, i) => {
      const on = i === index;
      dot.setAttribute("aria-pressed", on ? "true" : "false");
      dot.style.width = on ? "28px" : "8px";
      dot.style.background = on ? "#2e7d0e" : "rgba(10,26,12,.2)";
    });
    const showFlag = index === 4;
    flag.style.display = showFlag ? "" : "none";
    if (showFlag && !reducedMotion()) {
      flag.classList.remove("cs-flag");
      void flag.getBoundingClientRect();
      flag.classList.add("cs-flag");
    }
  };

  const go = (index, fromUser) => {
    if (fromUser) held = true;
    let nextNode = index;
    let nextLap = lap;
    if (index > 4) {
      nextNode = 0;
      nextLap += 1;
    } else if (index < 0) {
      nextNode = 4;
      nextLap -= 1;
    }
    paint(nextNode, nextLap, true);
  };

  dots.forEach((dot, i) => dot.addEventListener("click", () => go(i, true)));
  stations.forEach((station, i) => station.addEventListener("click", () => go(i, true)));
  prev.addEventListener("click", () => go(node - 1, true));
  next.addEventListener("click", () => go(node + 1, true));

  const motion = rotators
    .map((el) => el.style.transition)
    .concat([arc.style.transition, status.style.transition]);
  if (!reducedMotion()) {
    rotators.forEach((el) => {
      el.style.transition = "none";
    });
    arc.style.transition = "none";
    status.style.transition = "none";
  }
  paint(0, 0, false);
  requestAnimationFrame(() => {
    if (!reducedMotion()) {
      rotators.forEach((el, i) => {
        el.style.transition = motion[i];
      });
      arc.style.transition = motion[4];
      status.style.transition = motion[5];
    }
    panels[0].classList.add("is-on");
  });

  if (!reducedMotion()) {
    window.setInterval(() => {
      if (held) return;
      go(node + 1, false);
    }, 3400);
  }
}
