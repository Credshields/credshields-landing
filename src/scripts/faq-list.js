// "Questions teams ask first" (#faq).
// Each question keeps its own answer. Several can be open at once.
// The control above the list opens every answer, then closes them.

const ANSWERS = [
  "A pentest run by autonomous agents. They map the application, try to exploit it, rerun whatever worked, and report it with the evidence.",
  "A scanner matches known patterns and lists what might be wrong. CredShields One tries the exploit and marks the weaknesses it could reproduce.",
  "No. It gives a team a pentest whenever one is needed. A scoped engagement is still the right call when an audit asks for independent testing, or for a signed report on a fixed scope.",
  "Yes. The team sets the scope and the agents stay inside it. What happens to the results is the team’s decision too.",
  "Yes. Once a fix ships, a retest runs the same exploit again. If it no longer works, the finding closes.",
];

function answerPanel(text) {
  const panel = document.createElement("p");
  panel.className = "cs-reveal";
  panel.style.margin = "0";
  panel.style.padding = "0 12px 20px";
  panel.style.fontSize = "16px";
  panel.style.lineHeight = "1.6";
  panel.style.color = "rgb(74, 102, 80)";
  const slot = document.createElement("span");
  slot.textContent = text;
  panel.appendChild(slot);
  return panel;
}

function signOf(button) {
  const marks = button.querySelectorAll(".sc-interp");
  return marks[marks.length - 1] || button.lastElementChild;
}

export function mountFaqList(root) {
  const buttons = [...root.querySelectorAll(".cs-faq")];
  const allBtn = root.querySelector(".cs-textbtn");
  if (!buttons.length) return;

  const items = buttons.map((button, index) => {
    let panel = button.nextElementSibling;
    if (!panel || panel.tagName !== "P") {
      panel = answerPanel(ANSWERS[index] || "");
      button.insertAdjacentElement("afterend", panel);
    }
    return { button, panel };
  });

  function paint() {
    items.forEach(({ button, panel }) => {
      const open = button.getAttribute("aria-expanded") === "true";
      panel.hidden = !open;
      const sign = signOf(button);
      if (sign) sign.textContent = open ? "−" : "+";
    });
    if (!allBtn) return;
    const allOpen = items.every(({ button }) => button.getAttribute("aria-expanded") === "true");
    allBtn.setAttribute("aria-pressed", allOpen ? "true" : "false");
    const label = allBtn.querySelector(".sc-interp") || allBtn;
    label.textContent = allOpen ? "Close all answers" : `Open all ${items.length} answers`;
  }

  items.forEach(({ button }) => {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      paint();
    });
  });

  allBtn?.addEventListener("click", () => {
    const allOpen = items.every(({ button }) => button.getAttribute("aria-expanded") === "true");
    items.forEach(({ button }) => button.setAttribute("aria-expanded", allOpen ? "false" : "true"));
    paint();
  });

  paint();
}
