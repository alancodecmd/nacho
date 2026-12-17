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

  /* Calendly inline widget: auto-load as the section nears the viewport ---- */
  const panel = document.querySelector(".booking-panel[data-calendly-url]");
  if (!panel) return;

  const url = panel.dataset.calendlyUrl;
  const errorEl = panel.querySelector(".booking-error");
  let started = false;

  const showError = () => {
    panel.classList.remove("is-pending", "is-loading", "is-live");
    panel.classList.add("is-error");
    panel.removeAttribute("aria-busy");
    const widget = panel.querySelector(".calendly-inline-widget");
    if (widget) widget.remove();
    if (errorEl) errorEl.hidden = false;
  };

  const loadWidget = () => {
    if (started) return;
    started = true;

    const widget = document.createElement("div");
    widget.className = "calendly-inline-widget";
    widget.dataset.url = url;

    panel.classList.remove("is-pending");
    panel.classList.add("is-live", "is-loading");
    panel.setAttribute("aria-busy", "true");
    panel.prepend(widget);

    const script = document.createElement("script");
    script.src = "https://assets.calendly.com/assets/external/widget.js";
    script.async = true;
    script.dataset.calendlyLoader = "true";
    script.addEventListener("load", () => {
      panel.classList.remove("is-loading");
      panel.removeAttribute("aria-busy");
    });
    script.addEventListener("error", () => {
      script.remove();
      showError();
    });
    document.head.append(script);
  };

  panel.classList.add("is-pending");

  if (!("IntersectionObserver" in window)) {
    loadWidget();
    return;
  }

  const bookingObserver = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          obs.disconnect();
          loadWidget();
        }
      }
    },
    { rootMargin: "300px 0px 300px 0px", threshold: 0 }
  );
  bookingObserver.observe(panel);
})();
