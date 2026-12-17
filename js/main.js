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

  /* Calendly popup widget, loaded lazily on first click ------------------- */
  const panel = document.querySelector(".booking-panel[data-calendly-url]");
  const popupLink = panel?.querySelector("[data-calendly-popup]");
  if (!panel || !popupLink) return;

  const WIDGET_CSS = "https://assets.calendly.com/assets/external/widget.css";
  const WIDGET_JS = "https://assets.calendly.com/assets/external/widget.js";
  const url = `${panel.dataset.calendlyUrl}?hide_gdpr_banner=1`;
  const label = popupLink.querySelector("[data-calendly-label]");
  const errorEl = panel.querySelector(".booking-error");
  const defaultLabel = label ? label.textContent : "";
  let loading = false;
  let ready = false;

  const openPopup = () => {
    if (!window.Calendly || typeof window.Calendly.initPopupWidget !== "function") {
      return false;
    }
    window.Calendly.initPopupWidget({ url });
    return true;
  };

  const setLoading = (state) => {
    loading = state;
    if (label) label.textContent = state ? "Cargando agenda…" : defaultLabel;
    if (state) popupLink.setAttribute("aria-busy", "true");
    else popupLink.removeAttribute("aria-busy");
  };

  const fail = () => {
    setLoading(false);
    const script = document.querySelector("script[data-calendly-loader]");
    if (script) script.remove();
    const css = document.querySelector('link[data-calendly-loader]');
    if (css) css.remove();
    ready = false;
    if (errorEl) errorEl.hidden = false;
  };

  const loadWidget = () => {
    if (!document.querySelector('link[data-calendly-loader]')) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = WIDGET_CSS;
      css.dataset.calendlyLoader = "true";
      document.head.append(css);
    }

    const script = document.createElement("script");
    script.src = WIDGET_JS;
    script.async = true;
    script.dataset.calendlyLoader = "true";
    script.addEventListener("load", () => {
      ready = true;
      if (!openPopup()) {
        fail();
        return;
      }
      setLoading(false);
    });
    script.addEventListener("error", () => {
      fail();
    });
    document.head.append(script);
  };

  popupLink.addEventListener("click", (event) => {
    if (event.defaultPrevented || loading) {
      return;
    }
    event.preventDefault();
    if (errorEl) errorEl.hidden = true;

    if (ready && openPopup()) {
      return;
    }

    setLoading(true);
    loadWidget();
  });
})();
