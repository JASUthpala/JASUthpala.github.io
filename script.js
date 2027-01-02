const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.textContent = isOpen ? "✕" : "☰";
});

document.querySelectorAll("#navLinks a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.textContent = "☰";
  });
});

document.querySelectorAll("[data-skill-card]").forEach((card) => {
  const flipCard = () => {
    const isFlipped = card.classList.toggle("is-flipped");
    card.setAttribute("aria-pressed", String(isFlipped));
  };

  card.addEventListener("click", flipCard);
  card.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    flipCard();
  });
});

const sectionLinks = [...navLinks.querySelectorAll('a[href^="#"]')];
const linkedSections = sectionLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

document.querySelectorAll(".gallery-carousel").forEach((carousel) => {
  const gallery = carousel.querySelector(".industrial-gallery");
  const slides = [...gallery.querySelectorAll("figure")];
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  const nextButton = carousel.querySelector(".carousel-next");
  if (!nextButton) return;

  slides.forEach((slide, index) => {
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
  });

  slides.forEach((slide) => {
    const clone = slide.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("role");
    clone.removeAttribute("aria-roledescription");
    clone.removeAttribute("aria-label");
    gallery.append(clone);
  });

  const getCycleWidth = () => {
    const slideWidth = slides[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(gallery).columnGap);
    return slides.length * (slideWidth + gap);
  };

  let animationFrame;

  const cancelGalleryAnimation = () => {
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = undefined;
    }
    gallery.style.removeProperty("scroll-snap-type");
  };

  const animateGalleryForward = (distance, onComplete) => {
    cancelGalleryAnimation();

    const startLeft = gallery.scrollLeft;
    const targetLeft = startLeft + distance;
    const duration = 1400;
    const startTime = performance.now();

    gallery.style.scrollSnapType = "none";

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      gallery.scrollLeft =
        startLeft + (targetLeft - startLeft) * easedProgress;

      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(animate);
      } else {
        animationFrame = undefined;
        gallery.style.removeProperty("scroll-snap-type");
        onComplete?.();
      }
    };

    animationFrame = window.requestAnimationFrame(animate);
  };

  const resetLoopPosition = () => {
    const cycleWidth = getCycleWidth();
    if (gallery.scrollLeft < cycleWidth - 1) return;

    gallery.scrollTo({
      left: gallery.scrollLeft - cycleWidth,
      behavior: "instant",
    });
  };

  let loopResetTimer;
  gallery.addEventListener("scrollend", resetLoopPosition);
  gallery.addEventListener(
    "scroll",
    () => {
      window.clearTimeout(loopResetTimer);
      loopResetTimer = window.setTimeout(resetLoopPosition, 350);
    },
    { passive: true },
  );

  const moveGalleryForward = (onComplete) => {
    const slideWidth = slides[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(gallery).columnGap);
    const distance = slideWidth + gap;

    if (prefersReducedMotion.matches) {
      gallery.scrollLeft += distance;
      return;
    }

    animateGalleryForward(distance, onComplete);
  };

  let isVisible = false;
  let isAutoplayRunning = false;

  const stopAutoplay = () => {
    isAutoplayRunning = false;
    cancelGalleryAnimation();
  };

  const startAutoplay = () => {
    if (
      !isVisible ||
      prefersReducedMotion.matches ||
      isAutoplayRunning
    ) {
      return;
    }

    isAutoplayRunning = true;

    const scheduleNextSlide = () => {
      if (
        !isAutoplayRunning ||
        !isVisible ||
        prefersReducedMotion.matches
      ) {
        stopAutoplay();
        return;
      }

      moveGalleryForward(() => {
        resetLoopPosition();
        scheduleNextSlide();
      });
    };

    scheduleNextSlide();
  };

  nextButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    stopAutoplay();
    const slideWidth = slides[0].getBoundingClientRect().width;
    const gap = Number.parseFloat(getComputedStyle(gallery).columnGap) || 0;
    gallery.scrollTo({
      left: gallery.scrollLeft + slideWidth + gap,
      behavior: prefersReducedMotion.matches ? "instant" : "smooth",
    });

    window.setTimeout(() => {
      resetLoopPosition();
      if (isVisible) startAutoplay();
    }, prefersReducedMotion.matches ? 0 : 500);
  });

  const visibilityObserver = new IntersectionObserver(
    ([entry]) => {
      isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      if (isVisible) {
        startAutoplay();
      } else {
        stopAutoplay();
      }
    },
    { threshold: 0.15 },
  );

  prefersReducedMotion.addEventListener("change", () => {
    if (prefersReducedMotion.matches) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });
  visibilityObserver.observe(carousel);
});

let scrollUpdateScheduled = false;

const updateActiveSection = () => {
  const activationPoint = document.querySelector(".site-header").offsetHeight + 1;
  const currentSection = linkedSections.find((section) => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= activationPoint && bounds.bottom > activationPoint;
  });
  const isAtPageBottom =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const activeSection =
    currentSection || (isAtPageBottom ? linkedSections[linkedSections.length - 1] : null);

  sectionLinks.forEach((link) => {
    const isActive = activeSection
      ? link.getAttribute("href") === `#${activeSection.id}`
      : false;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
};

const scheduleActiveSectionUpdate = () => {
  if (scrollUpdateScheduled) return;
  scrollUpdateScheduled = true;
  window.requestAnimationFrame(() => {
    updateActiveSection();
    scrollUpdateScheduled = false;
  });
};

window.addEventListener("scroll", scheduleActiveSectionUpdate, { passive: true });
window.addEventListener("resize", scheduleActiveSectionUpdate);
updateActiveSection();

const conferenceTopics = [
  ...document.querySelectorAll(".conference-topic"),
];

conferenceTopics.forEach((topic) => {
  topic.addEventListener("toggle", () => {
    if (!topic.open) return;

    conferenceTopics.forEach((otherTopic) => {
      if (otherTopic !== topic) {
        otherTopic.open = false;
      }
    });
  });
});

document.addEventListener("click", (event) => {
  if (event.target.closest(".conference-topic")) return;

  conferenceTopics.forEach((topic) => {
    topic.open = false;
  });
});

const timelineItems = [
  ...document.querySelectorAll("#experience .timeline-item"),
];

if (
  timelineItems.length &&
  "IntersectionObserver" in window &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  timelineItems.forEach((item, index) => {
    item.classList.add("timeline-reveal-ready");
    item.style.setProperty(
      "--timeline-reveal-delay",
      `${index * 140}ms`,
    );
  });

  const timelineObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("timeline-reveal-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
  );

  timelineItems.forEach((item) => timelineObserver.observe(item));
}

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealTargets = [
    ...document.querySelectorAll("main > section:not(#home)"),
  ];
  let lastRevealScrollY = window.scrollY;
  let isScrollingDown = false;
  let revealUpdateScheduled = false;

  window.addEventListener(
    "scroll",
    () => {
      const currentScrollY = window.scrollY;
      isScrollingDown = currentScrollY > lastRevealScrollY;
      lastRevealScrollY = currentScrollY;
      if (!isScrollingDown || revealUpdateScheduled) return;

      revealUpdateScheduled = true;
      window.requestAnimationFrame(() => {
        if (!isScrollingDown) {
          revealUpdateScheduled = false;
          return;
        }

        revealTargets.forEach((target) => {
          if (target.dataset.scrollRevealed) return;

          const bounds = target.getBoundingClientRect();
          if (bounds.top >= window.innerHeight || bounds.bottom <= 0) return;

          target.dataset.scrollRevealed = "true";
          target.animate(
            [
              { opacity: 0, transform: "translateY(32px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 700,
              delay: 100,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "both",
            },
          );
        });
        revealUpdateScheduled = false;
      });
    },
    { passive: true },
  );
}

document.getElementById("year").textContent = new Date().getFullYear();
