(function () {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  let lastScroll = window.scrollY;
  let restoreMenuFocus = null;
  const background = [document.querySelector("main"), document.querySelector("footer"),
    ...document.querySelectorAll(".desktop-nav, .brand, .social-links")].filter(Boolean);

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    const wasOpen = menuToggle.getAttribute("aria-expanded") === "true";
    if (open === wasOpen) return;
    if (open) restoreMenuFocus = document.activeElement;
    document.body.classList.toggle("menu-open", open);
    mobileMenu.classList.toggle("is-open", open);
    mobileMenu.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.inert = !open;
    background.forEach((node) => { node.inert = open; });
    if (open) {
      header?.classList.remove("header-hidden");
      // Wait for the overlay to become visible before moving keyboard focus.
      setTimeout(() => {
        if (menuToggle.getAttribute("aria-expanded") === "true") mobileMenu.querySelector("a[href]")?.focus();
      }, 300);
    } else {
      const target = window.matchMedia("(min-width: 1061px)").matches
        ? document.querySelector(".desktop-nav a[href]") || menuToggle
        : restoreMenuFocus instanceof HTMLElement && restoreMenuFocus.isConnected
        ? restoreMenuFocus : menuToggle;
      target.focus();
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") !== "true";
      setMenu(open);
    });

    mobileMenu.addEventListener("click", (event) => {
      if (event.target instanceof HTMLAnchorElement) {
        setMenu(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (menuToggle.getAttribute("aria-expanded") !== "true") return;
      if (event.key === "Escape") { event.preventDefault(); setMenu(false); }
      if (event.key === "Tab") {
        const links = Array.from(mobileMenu.querySelectorAll("a[href]"));
        const allowed = [menuToggle, ...links];
        const index = allowed.indexOf(document.activeElement);
        const next = event.shiftKey ? (index <= 0 ? allowed.length - 1 : index - 1)
          : (index + 1) % allowed.length;
        event.preventDefault();
        allowed[next].focus();
      }
    });
    window.matchMedia("(min-width: 1061px)").addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  function updateHeader() {
    if (!header) return;
    const current = window.scrollY;
    const scrollingDown = current > lastScroll && current > 120;
    header.classList.toggle("header-hidden", scrollingDown && !document.body.classList.contains("menu-open"));
    header.classList.toggle("header-scrolled", current > 12);
    lastScroll = Math.max(current, 0);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  document.querySelectorAll(".hero").forEach((hero) => {
    hero.addEventListener("pointermove", (event) => {
      if (prefersReduced) return;
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      hero.style.setProperty("--pointer-x", `${Math.round(x * 100)}%`);
      hero.style.setProperty("--pointer-y", `${Math.round(y * 100)}%`);
      hero.style.setProperty("--pointer-x-num", x.toFixed(3));
    });
  });

  const reveals = document.querySelectorAll(".reveal");
  document.documentElement.classList.add("js");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((node) => revealObserver.observe(node));
  } else {
    reveals.forEach((node) => node.classList.add("is-visible"));
  }

  const counters = document.querySelectorAll("[data-counter]");
  function animateCounter(counter) {
    if (counter.dataset.counted === "true") return;
    counter.dataset.counted = "true";
    const target = Number(counter.dataset.target || "0");
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }

    if (prefersReduced) {
      counter.textContent = String(target);
    } else {
      requestAnimationFrame(tick);
    }
  }

  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.45 }
    );
    counters.forEach((counter) => counterObserver.observe(counter));
  } else {
    counters.forEach(animateCounter);
  }

  function validateForm(form) {
    const status = form.querySelector(".form-status");
    const fields = Array.from(form.querySelectorAll("input, textarea"));
    let valid = true;

    fields.forEach((field) => {
      field.classList.remove("is-invalid");
      const requiredEmpty = field.hasAttribute("required") && !field.value.trim();
      const fieldInvalid = !field.validity.valid;

      if (requiredEmpty || fieldInvalid) {
        valid = false;
        field.classList.add("is-invalid");
        field.setAttribute("aria-invalid", "true");
      } else {
        field.removeAttribute("aria-invalid");
      }
    });

    if (!status) return valid;
    status.classList.toggle("is-error", !valid);
    status.textContent = valid ? "" : "Please complete the required fields.";
    return valid;
  }

  document.querySelectorAll(".js-contact-form").forEach((form) => {
    let pending = false;
    const button = form.querySelector('button[type="submit"]');
    const originalLabel = button?.textContent;
    function restoreForm() {
      pending = false;
      form.removeAttribute("aria-busy");
      if (button) { button.disabled = false; button.textContent = originalLabel; }
      const status = form.querySelector(".form-status");
      if (status) status.textContent = "";
    }
    window.addEventListener("pageshow", restoreForm);
    form.addEventListener("submit", (event) => {
      if (pending) { event.preventDefault(); return; }
      if (!validateForm(form)) {
        event.preventDefault();
        form.querySelector(".is-invalid")?.focus();
        return;
      }
      if (form.elements.namedItem("_honey")?.value) { event.preventDefault(); return; }
      // Let the browser POST to FormSubmit so its server can perform CAPTCHA
      // verification. Only the provider decides whether a submission succeeded.
      pending = true;
      form.setAttribute("aria-busy", "true");
      if (button) { button.disabled = true; button.textContent = "Opening verification…"; }
      const status = form.querySelector(".form-status");
      if (status) {
        status.classList.remove("is-error");
        status.textContent = "Continue on the verification page to send your message.";
      }
    });

    form.addEventListener("input", (event) => {
      if (event.target instanceof HTMLElement) {
        event.target.classList.remove("is-invalid");
        event.target.removeAttribute("aria-invalid");
      }
    });
  });

  const videos = document.querySelectorAll("video");
  if (videos.length && "IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (!(video instanceof HTMLVideoElement)) return;
          if (entry.isIntersecting && !prefersReduced) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.35 }
    );
    videos.forEach((video) => videoObserver.observe(video));
  }

  const canvas = document.querySelector("[data-particle-canvas]");
  if (canvas instanceof HTMLCanvasElement && !prefersReduced) {
    const context = canvas.getContext("2d");
    const particles = [];
    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let visible = false;
    let lastFrameTime = 0;

    function resizeCanvas() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      if (context) context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const targetCount = width < 780 ? 20 : Math.min(48, Math.max(24, Math.floor(width / 30)));
      particles.length = 0;
      for (let index = 0; index < targetCount; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.18,
          r: Math.random() * 1.7 + 0.55,
          alpha: Math.random() * 0.45 + 0.18
        });
      }
    }

    function draw(now) {
      if (!context || !visible || document.hidden) { animationFrame = 0; return; }
      animationFrame = requestAnimationFrame(draw);
      if (now - lastFrameTime < 1000 / 30) return;
      const step = Math.min((now - lastFrameTime) / (1000 / 60), 3);
      lastFrameTime = now;
      context.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx * step;
        p.y += p.vy * step;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        context.beginPath();
        context.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        context.fillStyle = `rgba(123, 246, 255, ${p.alpha})`;
        context.fill();

        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < 14400) {
            const distance = Math.sqrt(distanceSquared);
            context.beginPath();
            context.moveTo(p.x, p.y);
            context.lineTo(q.x, q.y);
            context.strokeStyle = `rgba(80, 180, 255, ${(1 - distance / 120) * 0.16})`;
            context.lineWidth = 1;
            context.stroke();
          }
        }
      }

    }

    function syncAnimation() {
      if (visible && !document.hidden && context) {
        if (!animationFrame) { lastFrameTime = performance.now(); animationFrame = requestAnimationFrame(draw); }
      } else {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    }
    resizeCanvas();
    if ("IntersectionObserver" in window) {
      const canvasObserver = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        syncAnimation();
      });
      canvasObserver.observe(canvas);
    } else { visible = true; syncAnimation(); }
    document.addEventListener("visibilitychange", syncAnimation);
    window.addEventListener("resize", resizeCanvas, { passive: true });
    window.addEventListener("pagehide", () => { cancelAnimationFrame(animationFrame); animationFrame = 0; });
    window.addEventListener("pageshow", syncAnimation);
  }
})();
