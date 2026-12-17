/* Small progressive enhancements only. The page is fully usable without JS. */
(() => {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reveals = document.querySelectorAll(".reveal");
  const root = document.documentElement;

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
})();
