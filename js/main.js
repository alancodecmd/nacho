/* Small progressive enhancements only. The page is fully usable without JS. */
(() => {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Sobre mí tabs ---------------------------------------------------------- */
  const tabs = Array.from(document.querySelectorAll(".about-tab"));
  if (tabs.length) {
    const strip = tabs[0].parentElement;
    const wrap = strip?.parentElement;
    const prevArrow = wrap?.querySelector(".about-tabs-arrow--prev");
    const nextArrow = wrap?.querySelector(".about-tabs-arrow--next");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panelFor = (tab) => document.getElementById(tab.getAttribute("aria-controls"));
    const selectedTab = () =>
      tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];

    const centerTarget = (tab) => {
      const stripRect = strip.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      return (
        strip.scrollLeft +
        (tabRect.left - stripRect.left) -
        (stripRect.width - tabRect.width) / 2
      );
    };

    const isScrollable = () => {
      if (!strip) return false;
      const gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
      const natural =
        tabs.reduce((sum, tab) => sum + tab.getBoundingClientRect().width, 0) +
        gap * (tabs.length - 1);
      return natural > strip.clientWidth + 1;
    };

    const scrollBounds = () => {
      const min = Math.max(0, centerTarget(tabs[0]));
      const max = Math.max(min, centerTarget(tabs[tabs.length - 1]));
      return { min, max };
    };

    const updateArrows = () => {
      if (!strip || !wrap || !prevArrow || !nextArrow) return;
      const scrollable = isScrollable();
      wrap.classList.toggle("is-scrollable", scrollable);
      if (!scrollable) {
        strip.scrollLeft = 0;
        prevArrow.disabled = true;
        nextArrow.disabled = true;
        return;
      }
      const { min, max } = scrollBounds();
      prevArrow.disabled = strip.scrollLeft <= min + 1;
      nextArrow.disabled = strip.scrollLeft >= max - 1;
    };

    const scrollTabs = (direction) => {
      if (!strip || !wrap?.classList.contains("is-scrollable")) return;
      const { min, max } = scrollBounds();
      const amount = Math.max(strip.clientWidth * 0.75, 160);
      const target = Math.min(max, Math.max(min, strip.scrollLeft + direction * amount));
      strip.scrollTo({
        left: target,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    };

    prevArrow?.addEventListener("click", () => scrollTabs(-1));
    nextArrow?.addEventListener("click", () => scrollTabs(1));
    strip?.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", () => {
      updateArrows();
      revealTab(selectedTab(), false);
    });
    document.fonts?.ready.then(() => {
      updateArrows();
      revealTab(selectedTab(), false);
    });

    const revealTab = (tab, smooth = true) => {
      if (!strip || !wrap?.classList.contains("is-scrollable")) return;
      const maxLeft = strip.scrollWidth - strip.clientWidth;
      const target = Math.max(0, Math.min(maxLeft, centerTarget(tab)));
      strip.scrollTo({
        left: target,
        behavior: reduceMotion || !smooth ? "auto" : "smooth",
      });
    };
    const activateTab = (tab, moveFocus = false, animate = true) => {
      const nextPanel = panelFor(tab);
      const prevPanel = document.querySelector(".about-tabpanel.is-active");

      document
        .querySelectorAll(".about-tabpanel.is-leaving, .about-tabpanel.is-entering")
        .forEach((panel) => panel.classList.remove("is-leaving", "is-entering"));

      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
        const panel = panelFor(item);
        if (!panel) return;
        panel.classList.toggle("is-active", selected);
        panel.inert = !selected;
      });

      if (animate && !reduceMotion && prevPanel && nextPanel && prevPanel !== nextPanel) {
        prevPanel.classList.remove("is-active");
        prevPanel.inert = true;
        prevPanel.classList.add("is-leaving");
        const clearOut = () => {
          prevPanel.classList.remove("is-leaving");
          prevPanel.removeEventListener("animationend", onOutEnd);
        };
        const onOutEnd = (event) => {
          if (event.target === prevPanel) clearOut();
        };
        prevPanel.addEventListener("animationend", onOutEnd);
        window.setTimeout(clearOut, 300);

        nextPanel.classList.remove("is-entering");
        void nextPanel.offsetWidth;
        nextPanel.classList.add("is-entering");
        const clearIn = () => {
          nextPanel.classList.remove("is-entering");
          nextPanel.removeEventListener("animationend", onInEnd);
        };
        const onInEnd = (event) => {
          if (event.target === nextPanel) clearIn();
        };
        nextPanel.addEventListener("animationend", onInEnd);
        window.setTimeout(clearIn, 440);
      }

      if (moveFocus) tab.focus({ preventScroll: true });
      revealTab(tab);
    };

    tabs.forEach((tab) => tab.addEventListener("click", () => activateTab(tab)));

    strip?.addEventListener("keydown", (event) => {
      const current = tabs.indexOf(document.activeElement);
      if (current === -1) return;
      let next = null;
      if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      activateTab(tabs[next], true);
    });

    const initial = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    activateTab(initial || tabs[0], false, false);
    updateArrows();
    revealTab(selectedTab(), false);
  }

  /* Cal.com inline calendar: loaded immediately on page entry -------------- */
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
    panel.classList.remove("is-loading", "is-live");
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

  initInline();
})();
