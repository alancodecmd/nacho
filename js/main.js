/* Small progressive enhancements only. The page is fully usable without JS. */
(() => {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Scroll reveal ---------------------------------------------------------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reveals = document.querySelectorAll(".reveal");
  const root = document.documentElement;

  const initReveal = () => {
    if (!reveals.length || reduceMotion.matches || !("IntersectionObserver" in window)) {
      return;
    }

    root.classList.add("has-js");

    const reveal = (el) => el.classList.add("is-visible");
    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            obs.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    reveals.forEach((el) => observer.observe(el));

    // Safety net: never leave content hidden if the preference changes mid-visit.
    reduceMotion.addEventListener?.("change", (event) => {
      if (event.matches) {
        observer.disconnect();
        root.classList.remove("has-js");
        reveals.forEach(reveal);
      }
    });
  };
  initReveal();

  /* Calendly click-to-load ------------------------------------------------ */
  const panel = document.querySelector(".booking-panel[data-calendly-url]");
  const trigger = panel?.querySelector("[data-calendly-trigger]");
  if (!panel || !trigger) return;

  const url = panel.dataset.calendlyUrl;
  const placeholder = panel.querySelector(".booking-inner");
  const errorEl = panel.querySelector(".booking-error");
  let loading = false;

  const showError = () => {
    loading = false;
    panel.classList.remove("is-loading", "is-live");
    panel.removeAttribute("aria-busy");
    panel.replaceChildren(placeholder);
    if (errorEl) {
      errorEl.textContent =
        "No se pudo cargar la agenda. Intentá abrirla en una pestaña nueva.";
      errorEl.hidden = false;
    }
  };

  trigger.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      loading
    ) {
      return;
    }

    event.preventDefault();
    loading = true;
    if (errorEl) errorEl.hidden = true;

    const widget = document.createElement("div");
    widget.className = "calendly-inline-widget";
    widget.dataset.url = url;

    panel.replaceChildren(widget);
    panel.classList.add("is-live", "is-loading");
    panel.setAttribute("aria-busy", "true");

    const script = document.createElement("script");
    script.src = "https://assets.calendly.com/assets/external/widget.js";
    script.async = true;
    script.dataset.calendlyLoader = "true";
    script.addEventListener("load", () => {
      panel.classList.remove("is-loading");
      panel.removeAttribute("aria-busy");
      loading = false;
    });
    script.addEventListener("error", () => {
      script.remove();
      showError();
    });
    document.head.append(script);
  });
})();
