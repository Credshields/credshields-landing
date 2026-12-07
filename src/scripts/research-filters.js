// Kind filter on the research hub. Non-matching work cards dim in place.

const KINDS = ["all", "standards", "disclosures", "data", "guides"];

export function mountResearchFilters(root) {
  if (!root || root.dataset.researchReady) return;
  const chips = [...root.querySelectorAll('[aria-label="Filter by kind of work"] .rs-flt')];
  const cards = [...root.querySelectorAll(".rs-work")];
  if (chips.length !== KINDS.length || cards.length !== 5) return;
  if (chips.some((chip) => !KINDS.includes(chip.dataset.kind))) return;
  if (cards.some((card) => !KINDS.includes(card.dataset.kind))) return;

  root.dataset.researchReady = "1";

  const apply = (kind) => {
    chips.forEach((chip) => {
      const on = chip.dataset.kind === kind;
      chip.classList.toggle("is-on", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });
    cards.forEach((card) => {
      card.classList.toggle("is-dim", kind !== "all" && card.dataset.kind !== kind);
    });
  };

  chips.forEach((chip) => {
    chip.addEventListener("click", () => apply(chip.dataset.kind));
  });
}
