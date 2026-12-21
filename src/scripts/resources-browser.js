// Resources index. Filter chips and the search box show or hide each card.

const FILTERS = {
  All: "all",
  Research: "research",
  Tools: "tools",
  Definitions: "definitions",
  Compliance: "compliance",
  Comparisons: "compare",
};

export function mountResourcesBrowser(root) {
  const buttons = [...root.querySelectorAll('[aria-label="Filter by kind of resource"] .rs-flt')];
  const sections = [...root.querySelectorAll("section.rs-sec")];
  const input = root.querySelector(".rc-search input");
  const empty = root.querySelector(".rc-none");
  const clear = root.querySelector(".rc-clear");
  if (!buttons.length || !sections.length) return;

  let filter = "all";

  function paint() {
    const words = (input?.value || "").toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    sections.forEach((section) => {
      let count = 0;
      section.querySelectorAll(".rs-card").forEach((card) => {
        const text = card.textContent.toLowerCase();
        const matches =
          (filter === "all" || filter === section.id) && words.every((word) => text.includes(word));
        card.classList.toggle("is-off", !matches);
        if (matches) count += 1;
      });
      section.classList.toggle("is-off", count === 0);
      shown += count;
    });
    empty?.classList.toggle("is-off", shown > 0);
    buttons.forEach((button) => {
      const on = FILTERS[button.textContent.trim()] === filter;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      filter = FILTERS[button.textContent.trim()] || "all";
      paint();
    });
  });
  input?.addEventListener("input", paint);
  clear?.addEventListener("click", () => {
    filter = "all";
    if (input) input.value = "";
    paint();
  });
  paint();
}
