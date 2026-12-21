function sectionId(link) {
  const raw = link.getAttribute("href") || "";
  const hashAt = raw.indexOf("#");
  if (hashAt < 0) return "";
  const id = raw.slice(hashAt + 1);
  if (!id) return "";
  if (raw.startsWith("#")) return id;
  try {
    const url = new URL(link.href, window.location.href);
    const here = window.location.pathname.replace(/\/+$/, "");
    const there = url.pathname.replace(/\/+$/, "");
    return here === there ? id : "";
  } catch {
    return "";
  }
}

function mountScrollSpy(root) {
  const nav = (root || document).querySelector('nav[aria-label="On this page"]');
  const pairs = nav
    ? [...nav.querySelectorAll("a[href*='#']")]
        .map((link) => [link, document.getElementById(sectionId(link))])
        .filter(([, section]) => section)
    : [];
  const links = pairs.map(([link]) => link);
  const sections = pairs.map(([, section]) => section);
  if (!nav || !sections.length) return;
  const mark = () => {
    const line = window.scrollY + 180;
    let current = null;
    for (const section of sections) {
      if (section.offsetTop <= line) current = section;
    }
    const doc = document.documentElement;
    const read = doc.scrollHeight <= window.innerHeight ? 1 : window.scrollY / (doc.scrollHeight - window.innerHeight);
    nav.style.setProperty("--read", String(Math.min(1, Math.max(0, read))));
    links.forEach((link, index) => link.classList.toggle("is-here", sections[index] === current));
  };
  mark();
  document.addEventListener("scroll", mark, { passive: true });
}

function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  } catch {
    /* clipboard can be unavailable */
  }
}

function stamp(label) {
  const mark = document.createElement("span");
  mark.className = "cs-stamp cs-stamp--result";
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 16 16");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M3.5 8.5l3 3 6-7");
  icon.append(path);
  mark.append(icon, document.createTextNode(label));
  return mark;
}

function mountRequestForm(form, options) {
  const sent = document.createElement("div");
  sent.className = "cs-reveal";
  sent.hidden = true;
  sent.style.cssText = "display:none;flex-direction:column;align-items:flex-start;gap:14px;margin-top:6px";
  const note = document.createElement("p");
  note.style.cssText = "font-size:15.5px;line-height:1.6;color:#0a1a0c;margin:0";
  const again = document.createElement("button");
  again.type = "button";
  again.className = "rs-chip";
  again.style.cssText = "cursor:pointer;font-family:'Figtree Variable',system-ui,sans-serif";
  again.textContent = options.again;
  sent.append(stamp(options.stamp), note, again);
  form.insertAdjacentElement("afterend", sent);

  const showForm = () => {
    form.hidden = false;
    sent.hidden = true;
    sent.style.display = "none";
  };
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = String(new FormData(form).get("email") || "");
    note.textContent = options.message(email);
    form.hidden = true;
    sent.hidden = false;
    sent.style.display = "flex";
  });
  again.addEventListener("click", () => {
    form.reset();
    showForm();
  });
  return showForm;
}

function mountResourceLibrary(root) {
  const buttons = [...root.querySelectorAll("button.rs-asset")];
  const card = root.querySelector("aside.rs-side .rs-card");
  const form = card?.querySelector("form");
  if (!buttons.length || !card || !form) return;
  const heading = card.querySelector("h3");
  const meta = heading?.nextElementSibling;
  const showForm = mountRequestForm(form, {
    stamp: "On its way",
    again: "Request another asset",
    message: () => "It should reach the inbox within a few minutes. Nothing else follows unless it is asked for.",
  });

  const select = (button) => {
    for (const other of buttons) {
      const on = other === button;
      other.setAttribute("aria-pressed", on ? "true" : "false");
      other.style.background = on ? "#e1f1d9" : "#ffffff";
      other.style.border = on ? "1px solid #2e7d0e" : "1px solid rgba(10, 26, 12, 0.12)";
      const more = other.querySelector(".rs-more");
      if (more) more.textContent = on ? "Selected · fill in the form" : "Request by email →";
    }
    const kind = button.querySelector(".cs-eyebrow");
    const metaBits = kind?.parentElement?.lastElementChild;
    if (heading) heading.textContent = button.children[1]?.textContent.trim() || "";
    if (meta) meta.textContent = `${kind?.textContent.trim() || ""} · ${metaBits?.textContent.trim() || ""}`;
    showForm();
  };

  buttons.forEach((button) => button.addEventListener("click", () => select(button)));
}

function mountSampleReport(root) {
  const tabs = [...root.querySelectorAll(".sr-tab")];
  const panels = [...root.querySelectorAll(".sr-panel")];
  if (!tabs.length) return;
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      tabs.forEach((other, otherIndex) => {
        const on = otherIndex === index;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      panels.forEach((panel, panelIndex) => panel.classList.toggle("is-on", panelIndex === index));
    });
  });

  const form = root.querySelector("aside.rs-side form");
  if (!form) return;
  mountRequestForm(form, {
    stamp: "Request received",
    again: "Send it to another address",
    message: (email) => {
      const sentTo = email ? `to ${email}` : "to the address given";
      return `A person at CredShields reviews each request and sends the report ${sentTo}. Nothing else follows unless it is asked for.`;
    },
  });
}

function mountMetrics(root) {
  const cells = [...root.querySelectorAll(".cv-cell")];
  const why = root.querySelector(".cv-why");
  if (!cells.length || !why) return;
  cells.forEach((cell) => {
    cell.addEventListener("click", () => {
      cells.forEach((other) => {
        const on = other === cell;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (cell.dataset.why) why.textContent = cell.dataset.why;
    });
  });
}

function mountBrandKit(root) {
  root.querySelectorAll(".bk-sw").forEach((button) => {
    const code = button.querySelector("code");
    if (!code) return;
    const hex = code.textContent.trim();
    let timer = 0;
    button.addEventListener("click", () => {
      copyText(hex);
      code.textContent = "Copied";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        code.textContent = hex;
      }, 1600);
    });
  });

  const copyButton = root.querySelector(".bk-copy");
  const boilerplate = root.querySelector("#boilerplate p");
  if (copyButton && boilerplate) {
    const label = copyButton.textContent.trim();
    const text = boilerplate.textContent.trim();
    let timer = 0;
    copyButton.addEventListener("click", () => {
      copyText(text);
      copyButton.textContent = "Copied";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        copyButton.textContent = label;
      }, 1600);
    });
  }

  const input = root.querySelector(".bk-try input");
  const samples = [...root.querySelectorAll(".bk-type")].map((row) => row.lastElementChild).filter(Boolean);
  if (!input || !samples.length) return;
  const defaults = samples.map((sample) => sample.textContent.trim());
  input.addEventListener("input", () => {
    const typed = input.value.trim();
    samples.forEach((sample, index) => {
      sample.textContent = typed || defaults[index];
    });
  });
}

function mountSecurityAccordion(root) {
  const items = [...root.querySelectorAll(".sv-acc__i")];
  if (items.length !== 4 || root.dataset.securityReady) return;
  root.dataset.securityReady = "1";

  const select = (index) => {
    items.forEach((item, itemIndex) => {
      const on = itemIndex === index;
      item.classList.toggle("is-on", on);
      const button = item.querySelector("button");
      if (button) button.setAttribute("aria-expanded", on ? "true" : "false");
    });
  };

  items.forEach((item, index) => {
    item.addEventListener("click", () => select(index));
  });
}

function mountFindingPicker(root) {
  root.querySelectorAll(".sv-app").forEach((app) => {
    if (app.dataset.findingsReady) return;
    const finds = [...app.querySelectorAll(".sv-find")];
    const views = [...app.querySelectorAll(".sv-fd")];
    if (!finds.length || finds.length !== views.length) return;
    app.dataset.findingsReady = "1";

    const select = (index) => {
      finds.forEach((button, buttonIndex) => {
        const on = buttonIndex === index;
        button.classList.toggle("is-on", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      views.forEach((view, viewIndex) => view.classList.toggle("is-on", viewIndex === index));
    };

    finds.forEach((button, index) => {
      button.addEventListener("click", () => select(index));
    });
  });
}

function mountEngagementSteps(root) {
  const track = root.querySelector(".sv-track");
  const panels = root.querySelector(".sv-panels");
  if (!track || !panels || root.dataset.stepsReady) return;
  const steps = [...track.querySelectorAll(".sv-step")];
  const views = [...panels.querySelectorAll(".sv-panel")];
  const marks = [...root.querySelectorAll(".sv-share i")];
  if (!steps.length || steps.length !== views.length) return;
  root.dataset.stepsReady = "1";

  const select = (index) => {
    steps.forEach((step, stepIndex) => {
      const on = stepIndex === index;
      step.classList.toggle("is-on", on);
      step.setAttribute("aria-pressed", on ? "true" : "false");
    });
    views.forEach((view, viewIndex) => view.classList.toggle("is-on", viewIndex === index));
    marks.forEach((mark, markIndex) => mark.classList.toggle("is-on", markIndex === index));
  };

  steps.forEach((step, index) => {
    step.addEventListener("click", () => select(index));
  });
}

export function mountReadingPage(root) {
  mountScrollSpy(root);
  mountResourceLibrary(root);
  mountSampleReport(root);
  mountMetrics(root);
  mountBrandKit(root);
  mountSecurityAccordion(root);
  mountEngagementSteps(root);
  mountFindingPicker(root);
}
