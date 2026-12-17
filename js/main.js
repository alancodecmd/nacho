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

  /* Cal.com popup, loaded lazily on first click ---------------------------- */
  const panel = document.querySelector(".booking-panel[data-cal-link]");
  const popupLink = panel?.querySelector("[data-cal-popup]");
  if (!panel || !popupLink) return;

  const calLink = panel.dataset.calLink;
  const popupConfig = {
    layout: "month_view",
    useSlotsViewOnSmallScreen: "true",
  };
  const label = popupLink.querySelector("[data-cal-label]");
  const errorEl = panel.querySelector(".booking-error");
  const defaultLabel = label ? label.textContent : "";
  let loading = false;
  let ready = false;
  let attempt = 0;

  // Cal.com's official loader stub. It only queues calls; the remote embed.js
  // is not requested until the first Cal(...) call below.
  const installCalLoader = () => {
    if (typeof window.Cal === "function") return;
    (function (C, A, L) {
      let p = function (a, ar) {
        a.q.push(ar);
      };
      let d = C.document;
      C.Cal =
        C.Cal ||
        function () {
          let cal = C.Cal;
          let ar = arguments;
          if (!cal.loaded) {
            cal.ns = {};
            cal.q = cal.q || [];
            d.head.appendChild(d.createElement("script")).src = A;
            cal.loaded = true;
          }
          if (ar[0] === L) {
            const api = function () {
              p(api, arguments);
            };
            const namespace = ar[1];
            api.q = api.q || [];
            if (typeof namespace === "string") {
              cal.ns[namespace] = cal.ns[namespace] || api;
              p(cal.ns[namespace], ar);
              p(cal, ["initNamespace", namespace]);
            } else p(cal, ar);
            return;
          }
          p(cal, ar);
        };
    })(window, "https://app.cal.com/embed/embed.js", "init");
  };

  const applyUi = () => {
    window.Cal("ui", {
      theme: "light",
      styles: { branding: { brandColor: "#687656" } },
      layout: "month_view",
      hideEventTypeDetails: false,
    });
  };

  const openPopup = () => {
    if (typeof window.Cal !== "function") return false;
    try {
      window.Cal("modal", { calLink, config: popupConfig });
      return true;
    } catch {
      return false;
    }
  };

  const setLoading = (state) => {
    loading = state;
    if (label) label.textContent = state ? "Cargando agenda…" : defaultLabel;
    if (state) popupLink.setAttribute("aria-busy", "true");
    else popupLink.removeAttribute("aria-busy");
  };

  const fail = () => {
    attempt += 1;
    setLoading(false);
    const script = document.querySelector('script[src^="https://app.cal.com/embed/embed.js"]');
    if (script) script.remove();
    try {
      delete window.Cal;
    } catch {
      window.Cal = undefined;
    }
    ready = false;
    if (errorEl) errorEl.hidden = false;
  };

  const loadCal = () => {
    const id = attempt;
    installCalLoader();
    window.Cal("init", { origin: "https://app.cal.com" });
    window.Cal.config = window.Cal.config || {};
    window.Cal.config.forwardQueryParams = true;

    const script = document.querySelector('script[src^="https://app.cal.com/embed/embed.js"]');
    const timeout = window.setTimeout(() => {
      if (id === attempt && !ready) fail();
    }, 12000);

    if (script) {
      script.addEventListener("load", () => {
        window.clearTimeout(timeout);
        if (id !== attempt) return;
        ready = true;
        setLoading(false);
      });
      script.addEventListener("error", () => {
        window.clearTimeout(timeout);
        if (id === attempt) fail();
      });
    }

    applyUi();
    openPopup();
  };

  popupLink.addEventListener("click", (event) => {
    if (event.defaultPrevented || loading) return;
    event.preventDefault();
    if (errorEl) errorEl.hidden = true;

    if (ready) {
      if (!openPopup()) fail();
      return;
    }

    setLoading(true);
    loadCal();
  });
})();
