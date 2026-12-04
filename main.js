document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const themeToggles = document.querySelectorAll("[data-theme-toggle]");
  const themeIcons = document.querySelectorAll("[data-theme-icon]");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  // Theme toggle with safe storage persistence
  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    const isDark = theme === "dark";

    themeIcons.forEach((icon) => {
      icon.className = isDark ? "bi bi-sun" : "bi bi-moon";
    });

    themeToggles.forEach((button) => {
      button.setAttribute(
        "aria-label",
        isDark ? "Switch to light theme" : "Switch to dark theme",
      );
    });

    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#0b0d13" : "#f8f9fc");
    }

    try {
      localStorage.setItem("submission-theme", theme);
    } catch (_) {
      // Theme still works when browser storage is unavailable.
    }
  }

  let savedTheme = "light";
  try {
    savedTheme = localStorage.getItem("submission-theme") || "light";
  } catch (_) {}
  setTheme(savedTheme === "dark" ? "dark" : "light");

  themeToggles.forEach((button) => {
    button.addEventListener("click", () => {
      setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  });

  // Floating pill navbar scrolled elevation
  const siteHeader = document.querySelector(".site-header");
  function updateHeaderState() {
    if (!siteHeader) return;
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 16);
  }
  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });

  // Active section scroll-spy
  const navLinks = Array.from(
    document.querySelectorAll("#portfolioNav .nav-link-item"),
  );
  const trackedSections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function setActiveNav(sectionId) {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${sectionId}`;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  if ("IntersectionObserver" in window && trackedSections.length > 0) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-38% 0px -52% 0px",
        threshold: 0,
      },
    );

    trackedSections.forEach((section) => navObserver.observe(section));
  }

  // Dynamic year
  const year = new Date().getFullYear();
  ["currentYear", "footerYear"].forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.textContent = year;
  });

  // Close mobile nav on link click
  const navCollapse = document.getElementById("portfolioNav");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href")?.slice(1);
      if (targetId) setActiveNav(targetId);

      if (
        window.bootstrap &&
        navCollapse &&
        navCollapse.classList.contains("show")
      ) {
        window.bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
      }
    });
  });

  // Search, multi-category filtering, and sorting
  const grid = document.getElementById("submissionGrid");
  const search = document.getElementById("submissionSearch");
  const sortSelect = document.getElementById("submissionSort");
  const filterButtons = document.querySelectorAll("[data-filter]");
  const countBadges = document.querySelectorAll("[data-count-for]");
  const items = Array.from(document.querySelectorAll(".submission-item"));
  const emptyState = document.getElementById("emptyState");
  const resetFiltersBtn = document.getElementById("resetFilters");
  let activeFilter = "all";

  function getItemCategories(item) {
    return (item.dataset.category || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function itemMatchesSearch(item, query) {
    if (!query) return true;
    const searchableText =
      `${item.dataset.search || ""} ${item.textContent || ""}`.toLowerCase();
    return searchableText.includes(query);
  }

  function updateCategoryCounts(query) {
    countBadges.forEach((badge) => {
      const filterKey = badge.dataset.countFor || "all";
      const count = items.filter((item) => {
        if (!itemMatchesSearch(item, query)) return false;
        return (
          filterKey === "all" || getItemCategories(item).includes(filterKey)
        );
      }).length;
      badge.textContent = String(count);
    });
  }

  function sortSubmissions() {
    if (!grid) return;
    const mode = sortSelect?.value || "asc";

    const sorted = [...items].sort((a, b) => {
      const orderA = Number(a.dataset.order || 0);
      const orderB = Number(b.dataset.order || 0);
      const titleA = (
        a.dataset.title ||
        a.querySelector("h3")?.textContent ||
        ""
      )
        .trim()
        .toLowerCase();
      const titleB = (
        b.dataset.title ||
        b.querySelector("h3")?.textContent ||
        ""
      )
        .trim()
        .toLowerCase();

      if (mode === "desc") return orderB - orderA;
      if (mode === "title") return titleA.localeCompare(titleB);
      return orderA - orderB;
    });

    sorted.forEach((item) => grid.appendChild(item));
  }

  function updateSubmissions() {
    const query = (search?.value || "").trim().toLowerCase();
    let visibleCount = 0;

    sortSubmissions();
    updateCategoryCounts(query);

    items.forEach((item) => {
      const categories = getItemCategories(item);
      const matchesCategory =
        activeFilter === "all" || categories.includes(activeFilter);
      const visible = matchesCategory && itemMatchesSearch(item, query);
      item.classList.toggle("d-none", !visible);
      if (visible) visibleCount += 1;
    });

    if (grid) grid.classList.add("is-visible");
    if (emptyState) emptyState.classList.toggle("d-none", visibleCount > 0);
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter || "all";
      filterButtons.forEach((candidate) => {
        const selected = candidate === button;
        candidate.classList.toggle("active", selected);
        candidate.setAttribute("aria-pressed", String(selected));
      });
      updateSubmissions();
    });
  });

  if (search) search.addEventListener("input", updateSubmissions);
  if (sortSelect) sortSelect.addEventListener("change", updateSubmissions);

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      if (search) search.value = "";
      if (sortSelect) sortSelect.value = "asc";
      activeFilter = "all";
      filterButtons.forEach((button) => {
        const isAll = button.dataset.filter === "all";
        button.classList.toggle("active", isAll);
        button.setAttribute("aria-pressed", String(isAll));
      });
      updateSubmissions();
    });
  }

  updateCategoryCounts("");

  // Gentle scroll reveal
  const revealItems = document.querySelectorAll(".reveal");
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px -30px 0px",
        threshold: 0.01,
      },
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }
});
