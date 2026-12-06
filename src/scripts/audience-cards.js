// "Who uses it" (#teams).
// Each card already carries its own headline and paragraph. Selecting one expands it
// and reveals that copy. Until someone clicks, the selection advances on its own.

export function mountAudienceCards(root) {
  const cards = [...root.querySelectorAll(".cs-aud__p")];
  if (cards.length < 2) return;

  let index = Math.max(0, cards.findIndex((card) => card.classList.contains("is-on")));
  let held = false;

  function paint() {
    cards.forEach((card, i) => {
      const on = i === index;
      card.classList.toggle("is-on", on);
      card.setAttribute("aria-pressed", on ? "true" : "false");
      card.style.flexGrow = on ? "7" : "1";
    });
  }

  cards.forEach((card, i) => {
    card.addEventListener("click", () => {
      held = true;
      index = i;
      paint();
    });
  });

  const timer = window.setInterval(() => {
    if (held) return;
    index = (index + 1) % cards.length;
    paint();
  }, 3500);

  paint();

  return () => clearInterval(timer);
}
