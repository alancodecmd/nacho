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

  /* Cal.com inline calendar: auto-load as the section nears the viewport ---- */
  const panel = document.querySelector(".booking-panel[data-cal-link]");
  const inlineEl = panel?.querySelector("#my-cal-inline-60min");
  if (!panel || !inlineEl) return;

  const NAMESPACE = "60min";
  const calLink = panel.dataset.calLink;
  const errorEl = panel.querySelector(".booking-error");
  let started = false;

  // Cal.com's official loader stub. It only queues calls; the remote embed.js
  // is not requested until the first Cal(...) call inside initInline().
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

  const fail = () => {
    panel.classList.remove("is-pending", "is-loading", "is-live");
    panel.classList.add("is-error");
    panel.removeAttribute("aria-busy");
    const script = document.querySelector('script[src^="https://app.cal.com/embed/embed.js"]');
    if (script) script.remove();
    try {
      delete window.Cal;
    } catch {
      window.Cal = undefined;
    }
    if (errorEl) errorEl.hidden = false;
  };

  const initInline = () => {
    if (started) return;
    started = true;

    panel.classList.remove("is-pending");
    panel.classList.add("is-live", "is-loading");
    panel.setAttribute("aria-busy", "true");

    installCalLoader();
    window.Cal("init", NAMESPACE, { origin: "https://app.cal.com" });
    window.Cal.config = window.Cal.config || {};
    window.Cal.config.forwardQueryParams = true;

    const script = document.querySelector('script[src^="https://app.cal.com/embed/embed.js"]');
    let settled = false;
    let timeout = 0;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (!ok) {
        fail();
        return;
      }
      panel.classList.remove("is-loading");
      panel.removeAttribute("aria-busy");
    };

    if (script) {
      script.addEventListener("load", () => finish(true));
      script.addEventListener("error", () => finish(false));
    }
    timeout = window.setTimeout(() => finish(false), 12000);

    window.Cal.ns[NAMESPACE]("inline", {
      elementOrSelector: "#my-cal-inline-60min",
      config: { layout: "month_view", useSlotsViewOnSmallScreen: "true" },
      calLink,
    });
    window.Cal.ns[NAMESPACE]("ui", {
      theme: "light",
      styles: { branding: { brandColor: "#687656" } },
      hideEventTypeDetails: false,
      layout: "month_view",
    });
  };

  panel.classList.add("is-pending");

  if (!("IntersectionObserver" in window)) {
    initInline();
    return;
  }

  const bookingObserver = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          obs.disconnect();
          initInline();
        }
      }
    },
    { rootMargin: "300px 0px 300px 0px", threshold: 0 }
  );
  bookingObserver.observe(panel);
})();
