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
    const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = reduceMotionQuery.matches;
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
    const activateTab = (tab, moveFocus = false, animate = true, swipe = null) => {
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
        prevPanel.style.removeProperty("--leave-x");
        prevPanel.style.removeProperty("--leave-extra");
        nextPanel.style.removeProperty("--enter-x");

        if (swipe && typeof swipe.offset === "number") {
          const swipeDirection =
            typeof swipe.direction === "number" ? swipe.direction : swipe.offset < 0 ? -1 : 1;
          prevPanel.style.setProperty("--leave-x", `${swipe.offset}px`);
          prevPanel.style.setProperty("--leave-extra", `${swipeDirection * 28}px`);
          nextPanel.style.setProperty("--enter-x", `${-swipeDirection * 28}px`);
        }

        prevPanel.classList.add("is-leaving");
        const clearOut = () => {
          prevPanel.classList.remove("is-leaving");
          prevPanel.style.removeProperty("--leave-x");
          prevPanel.style.removeProperty("--leave-extra");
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
          nextPanel.style.removeProperty("--enter-x");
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
      scheduleAutoRotate();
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

    /* Swipe/drag the text panel horizontally between tabs below 1024px ---- */
    const panelsRoot = document.querySelector(".about-panels");
    const smallViewport = window.matchMedia("(max-width: 63.99rem)");
    if (panelsRoot && smallViewport) {
      let drag = null;
      let suppressClickUntil = 0;
      const SWIPE_SLOP = 8;
      const SWIPE_THRESHOLD = 50;

      const clearDragStyles = (panel) => {
        panel.classList.remove("is-dragging", "is-snapping");
        panel.style.transform = "";
      };

      const snapBack = (panel) => {
        if (reduceMotion) {
          clearDragStyles(panel);
          return;
        }
        panel.classList.add("is-snapping");
        requestAnimationFrame(() => {
          panel.style.transform = "";
          window.setTimeout(() => panel.classList.remove("is-dragging", "is-snapping"), 220);
        });
      };

      panelsRoot.addEventListener("click", (event) => {
        if (performance.now() < suppressClickUntil) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);

      panelsRoot.addEventListener("pointerdown", (event) => {
        if (!smallViewport.matches || drag) return;
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (event.target.closest("a, button, input, textarea, select, label")) return;
        const panel = panelsRoot.querySelector(".about-tabpanel.is-active");
        if (!panel) return;
        drag = {
          id: event.pointerId,
          panel,
          startX: event.clientX,
          startY: event.clientY,
          startTime: performance.now(),
          offset: 0,
          horizontal: false,
          moved: false,
        };
      });

      panelsRoot.addEventListener("pointermove", (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.horizontal) {
          if (Math.abs(dx) < SWIPE_SLOP && Math.abs(dy) < SWIPE_SLOP) return;
          if (Math.abs(dy) >= Math.abs(dx)) {
            drag = null;
            return;
          }
          drag.horizontal = true;
          drag.panel.classList.add("is-dragging");
          try {
            panelsRoot.setPointerCapture(event.pointerId);
          } catch {
            /* synthetic or cancelled pointer */
          }
        }
        event.preventDefault();
        drag.moved = true;
        const currentIndex = tabs.indexOf(selectedTab());
        const atEdge =
          (currentIndex === 0 && dx > 0) ||
          (currentIndex === tabs.length - 1 && dx < 0);
        const resistance = atEdge ? 0.14 : 0.35;
        const offset = Math.max(-40, Math.min(40, dx * resistance));
        drag.offset = offset;
        if (!reduceMotion) {
          drag.panel.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
      });

      const finishDrag = (event, cancelled) => {
        if (!drag || event.pointerId !== drag.id) return;
        const state = drag;
        drag = null;
        if (!state.horizontal) return;

        const dx = event.clientX - state.startX;
        const elapsed = Math.max(1, performance.now() - state.startTime);
        const velocity = Math.abs(dx) / elapsed;
        if (state.moved) suppressClickUntil = performance.now() + 320;

        if (cancelled) {
          snapBack(state.panel);
          return;
        }

        const shouldSwitch =
          Math.abs(dx) >= SWIPE_THRESHOLD ||
          (Math.abs(dx) >= 24 && velocity > 0.45);
        const currentIndex = tabs.indexOf(selectedTab());
        const direction = dx < 0 ? 1 : -1;
        const nextTab = shouldSwitch ? tabs[currentIndex + direction] : null;

        if (nextTab) {
          const offset = state.offset;
          const swipeDirection = dx < 0 ? -1 : 1;
          clearDragStyles(state.panel);
          state.panel.style.transform = "";
          activateTab(nextTab, false, true, { offset, direction: swipeDirection });
        } else {
          snapBack(state.panel);
        }
      };

      panelsRoot.addEventListener("pointerup", (event) => finishDrag(event, false));
      panelsRoot.addEventListener("pointercancel", (event) => finishDrag(event, true));
    }

    /* Auto-rotate the four sections every 15 seconds ----------------------- */
    const aboutSection = document.getElementById("sobre-mi");
    const ROTATE_MS = 15000;
    let rotateTimer = null;
    let rotationHovered = false;
    let rotationKeyFocus = false;
    let rotationPointerDown = false;
    let rotationInView = false;

    const canAutoRotate = () =>
      tabs.length > 1 &&
      rotationInView &&
      !reduceMotion &&
      !rotationHovered &&
      !rotationKeyFocus &&
      !rotationPointerDown &&
      !document.hidden;

    const scheduleAutoRotate = () => {
      if (rotateTimer !== null) {
        window.clearTimeout(rotateTimer);
        rotateTimer = null;
      }
      if (!canAutoRotate()) return;
      rotateTimer = window.setTimeout(() => {
        rotateTimer = null;
        const currentIndex = tabs.indexOf(selectedTab());
        const nextTab = tabs[(currentIndex + 1) % tabs.length];
        activateTab(nextTab, false, true);
      }, ROTATE_MS);
    };

    if (aboutSection) {
      aboutSection.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        rotationHovered = true;
        scheduleAutoRotate();
      });
      aboutSection.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "touch") return;
        rotationHovered = false;
        scheduleAutoRotate();
      });

      aboutSection.addEventListener("pointerdown", () => {
        rotationPointerDown = true;
        scheduleAutoRotate();
      });
      const releasePointer = () => {
        if (!rotationPointerDown) return;
        rotationPointerDown = false;
        scheduleAutoRotate();
      };
      window.addEventListener("pointerup", releasePointer);
      window.addEventListener("pointercancel", releasePointer);

      aboutSection.addEventListener("focusin", (event) => {
        let keyboardFocus = true;
        try {
          keyboardFocus = event.target.matches(":focus-visible");
        } catch {
          /* :focus-visible unsupported: treat focus as keyboard focus */
        }
        if (!keyboardFocus) return;
        rotationKeyFocus = true;
        scheduleAutoRotate();
      });
      aboutSection.addEventListener("focusout", (event) => {
        if (!rotationKeyFocus || aboutSection.contains(event.relatedTarget)) return;
        rotationKeyFocus = false;
        scheduleAutoRotate();
      });

      document.addEventListener("visibilitychange", scheduleAutoRotate);
      reduceMotionQuery.addEventListener?.("change", (event) => {
        reduceMotion = event.matches;
        scheduleAutoRotate();
      });

      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            rotationInView = entries[0]?.isIntersecting ?? false;
            scheduleAutoRotate();
          },
          { threshold: 0.2 }
        );
        observer.observe(aboutSection);
      } else {
        rotationInView = true;
      }
    } else {
      rotationInView = true;
    }

    const initial = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    activateTab(initial || tabs[0], false, false);
    updateArrows();
    revealTab(selectedTab(), false);
  }

  /* Contact cards: match every card to the widest one (Email) -------------- */
  const contactList = document.querySelector(".contact-list");
  if (contactList) {
    const contactItems = Array.from(contactList.querySelectorAll(".contact-item"));
    const equalizeContactCards = () => {
      contactList.style.removeProperty("--contact-card-w");
      const maxWidth = Math.max(
        ...contactItems.map((item) => item.getBoundingClientRect().width)
      );
      if (maxWidth > 0) {
        contactList.style.setProperty("--contact-card-w", `${Math.ceil(maxWidth + 0.5)}px`);
      }
    };
    equalizeContactCards();
    window.addEventListener("resize", equalizeContactCards);
    document.fonts?.ready.then(equalizeContactCards);
  }

  /* Cal.com inline calendar: loaded immediately on page entry -------------- */
  const panel = document.querySelector(".booking-panel[data-cal-link]");
  const inlineEl = panel?.querySelector("#my-cal-inline-sesion");
  if (!panel || !inlineEl) return;

  const NAMESPACE = "sesion";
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
      elementOrSelector: "#my-cal-inline-sesion",
      config: { layout: "month_view", useSlotsViewOnSmallScreen: "true" },
      calLink,
    });
    window.Cal.ns[NAMESPACE]("ui", {
      theme: "light",
      styles: { branding: { brandColor: "#687656" } },
      hideEventTypeDetails: false,
      layout: "month_view",
    });

    /* Measurement signal only when a booking is completed: no booking or
       personal data is passed to dataLayer (see js/consent.js). */
    try {
      window.Cal.ns[NAMESPACE]("on", {
        action: "bookingSuccessful",
        callback: () => {
          if (!window.nachoMeasurementAllowed?.()) return;
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: "cal_turno_solicitado" });
        },
      });
    } catch {
      /* older embed without event support */
    }
  };

  initInline();
})();
