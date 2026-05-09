(() => {
  const loader = document.querySelector(".loader");
  window.addEventListener(
    "load",
    () => {
      if (loader instanceof HTMLElement) loader.classList.add("is-hidden");
    },
    { once: true }
  );

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const topbar = document.querySelector(".topbar");
  const navToggle = document.querySelector(".navToggle");
  const nav = document.getElementById("siteNav");

  const setNavOpen = (open) => {
    if (!navToggle || !nav) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      setNavOpen(!nav.classList.contains("is-open"));
    });

    nav.addEventListener("click", (e) => {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (a) setNavOpen(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNavOpen(false);
    });

    document.addEventListener("click", (e) => {
      if (!(e.target instanceof Node)) return;
      const clickedInside = nav.contains(e.target) || navToggle.contains(e.target);
      if (!clickedInside) setNavOpen(false);
    });
  }

  // Smooth scroll with sticky header offset
  const headerOffset = () => (topbar instanceof HTMLElement ? topbar.getBoundingClientRect().height : 72);
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[href^=\"#\"]") : null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href === "#" || href === "#top") return;
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const y = window.scrollY + target.getBoundingClientRect().top - headerOffset() - 10;
    window.scrollTo({ top: y, behavior: "smooth" });
    history.pushState(null, "", href);
  });

  // Navbar scroll behavior + active section highlighting
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (topbar instanceof HTMLElement) {
      topbar.classList.toggle("is-scrolled", y > 8);
      const goingDown = y > lastY;
      topbar.classList.toggle("is-hidden", goingDown && y > 220 && !nav?.classList.contains("is-open"));
    }
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const navLinks = Array.from(document.querySelectorAll(".nav__link[href^=\"#\"]"));
  const sections = navLinks
    .map((l) => (l.getAttribute("href") ? document.querySelector(l.getAttribute("href")) : null))
    .filter((el) => el instanceof HTMLElement);

  if ("IntersectionObserver" in window && navLinks.length) {
    const linkById = new Map(
      navLinks
        .map((l) => [String(l.getAttribute("href") || "").slice(1), l])
        .filter(([id]) => Boolean(id))
    );
    const ioNav = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e2) => e2.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0];
        if (!visible || !(visible.target instanceof HTMLElement)) return;
        const id = visible.target.id;
        navLinks.forEach((l) => l.classList.remove("is-active"));
        const link = linkById.get(id);
        if (link) link.classList.add("is-active");
      },
      { rootMargin: `-${headerOffset() + 20}px 0px -60% 0px`, threshold: [0.12, 0.18, 0.25] }
    );
    sections.forEach((s) => ioNav.observe(s));
  }

  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // Phone inputs: digits only (US length), validate + shake on invalid
  const normalizePhoneDigits = (raw) => String(raw ?? "").replace(/\D/g, "").slice(0, 11);

  const isPhoneValidStrict = (digitsOnly) => {
    const digits = normalizePhoneDigits(digitsOnly);
    // US: 10 digits, or 11 digits starting with 1
    if (digits.length === 10) return true;
    if (digits.length === 11 && digits.startsWith("1")) return true;
    return false;
  };

  const pulseShake = (el) => {
    if (!(el instanceof HTMLElement)) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
    window.setTimeout(() => el.classList.remove("is-shaking"), 450);
  };

  const setPhoneError = (input, msg) => {
    if (!(input instanceof HTMLInputElement)) return;
    const errId = input.getAttribute("aria-describedby") || "";
    const errEl = errId ? document.getElementById(errId) : null;

    const hasError = Boolean(msg);
    input.classList.toggle("is-invalid", hasError);
    input.setAttribute("aria-invalid", hasError ? "true" : "false");
    if (errEl) errEl.textContent = msg || "";
    if (hasError) pulseShake(input);
  };

  const phoneInputs = Array.from(document.querySelectorAll("input[data-phone]"));
  phoneInputs.forEach((input) => {
    if (!(input instanceof HTMLInputElement)) return;

    input.addEventListener("input", () => {
      const next = normalizePhoneDigits(input.value);
      if (next !== input.value) {
        const pos = input.selectionStart;
        input.value = next;
        if (typeof pos === "number") input.setSelectionRange(pos, pos);
      }

      // live feedback only after user touched the field
      const touched = input.dataset.touched === "1";
      if (!touched) return;
      const digits = normalizePhoneDigits(input.value);
      if (isPhoneValidStrict(digits)) {
        setPhoneError(input, "");
      } else if (digits.length >= 7) {
        // don't shake on every keypress from the first digit
        setPhoneError(input, "Введите номер телефона");
      } else {
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        const errId = input.getAttribute("aria-describedby") || "";
        const errEl = errId ? document.getElementById(errId) : null;
        if (errEl) errEl.textContent = "Введите номер телефона";
      }
    });

    input.addEventListener("blur", () => {
      input.dataset.touched = "1";
      setPhoneError(input, isPhoneValidStrict(input.value) ? "" : "Введите номер телефона");
    });
  });

  // Testimonials slider
  const slider = document.querySelector("[data-ts-viewport]");
  const track = document.querySelector("[data-ts-track]");
  const slides = Array.from(document.querySelectorAll("[data-ts-slide]"));
  const dotsWrap = document.querySelector("[data-ts-dots]");
  const prevBtn = document.querySelector("[data-ts-prev]");
  const nextBtn = document.querySelector("[data-ts-next]");

  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  let active = 0;
  let dragStartX = null;
  let dragDx = 0;

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  const setActive = (idx) => {
    if (!track || slides.length === 0) return;
    active = clamp(idx, 0, slides.length - 1);
    const slideWidth = slides[0].getBoundingClientRect().width + 12; // gap
    track.style.transition = prefersReduced ? "none" : "";
    track.style.transform = `translateX(${-active * slideWidth}px)`;

    if (dotsWrap) {
      const dots = Array.from(dotsWrap.querySelectorAll("button"));
      dots.forEach((d, i) => d.setAttribute("aria-current", i === active ? "true" : "false"));
    }
    prevBtn?.toggleAttribute("disabled", active === 0);
    nextBtn?.toggleAttribute("disabled", active === slides.length - 1);
  };

  if (dotsWrap && slides.length) {
    dotsWrap.innerHTML = slides
      .map((_, i) => `<button class="dotBtn" type="button" aria-label="Go to testimonial ${i + 1}" aria-current="${i === 0 ? "true" : "false"}"></button>`)
      .join("");
    dotsWrap.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest("button") : null;
      if (!btn) return;
      const dots = Array.from(dotsWrap.querySelectorAll("button"));
      const idx = dots.indexOf(btn);
      if (idx >= 0) setActive(idx);
    });
  }

  prevBtn?.addEventListener("click", () => setActive(active - 1));
  nextBtn?.addEventListener("click", () => setActive(active + 1));

  const syncOnResize = () => setActive(active);
  window.addEventListener("resize", syncOnResize, { passive: true });

  if (slider && track && slides.length) {
    // prevent page from scrolling horizontally while swiping
    slider.style.touchAction = "pan-y";

    const onDown = (clientX) => {
      dragStartX = clientX;
      dragDx = 0;
      track.style.transition = "none";
    };
    const onMove = (clientX) => {
      if (dragStartX === null) return;
      dragDx = clientX - dragStartX;
      const slideWidth = slides[0].getBoundingClientRect().width + 12;
      track.style.transform = `translateX(${(-active * slideWidth) + dragDx}px)`;
    };
    const onUp = () => {
      if (dragStartX === null) return;
      const threshold = 50;
      if (dragDx > threshold) setActive(active - 1);
      else if (dragDx < -threshold) setActive(active + 1);
      else setActive(active);
      dragStartX = null;
      dragDx = 0;
    };

    slider.addEventListener("pointerdown", (e) => {
      if (!(e instanceof PointerEvent)) return;
      onDown(e.clientX);
      slider.setPointerCapture?.(e.pointerId);
    });
    slider.addEventListener("pointermove", (e) => {
      if (!(e instanceof PointerEvent)) return;
      onMove(e.clientX);
    });
    slider.addEventListener("pointerup", onUp);
    slider.addEventListener("pointercancel", onUp);
    slider.addEventListener("pointerleave", onUp);

    setActive(0);
  }

  // Contact form (frontend demo)
  const contactForm = document.getElementById("contactForm");
  const contactStatus = document.getElementById("contactStatus");
  if (contactForm instanceof HTMLFormElement) {
    const isPhoneValid = (raw) => {
      const digits = String(raw ?? "").replace(/\D/g, "");
      if (digits.length === 10) return true;
      if (digits.length === 11 && digits.startsWith("1")) return true;
      return false;
    };

    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(contactForm);
      const name = String(fd.get("name") ?? "").trim();
      const phone = String(fd.get("phone") ?? "").trim();
      const message = String(fd.get("message") ?? "").trim();

      if (!name || !phone || !message) {
        if (contactStatus) contactStatus.textContent = "Please fill in all fields.";
        return;
      }
      if (!isPhoneValid(phone)) {
        const phoneInput = contactForm.querySelector("input[name=\"phone\"]");
        setPhoneError(phoneInput, "Введите номер телефона");
        if (phoneInput instanceof HTMLInputElement) {
          phoneInput.dataset.touched = "1";
          phoneInput.focus();
        }
        if (contactStatus) contactStatus.textContent = "";
        return;
      }

      if (contactStatus) contactStatus.textContent = "Message sent. We’ll get back to you shortly.";
      contactForm.reset();
    });
  }

  // Booking form (client-side functional demo)
  const bookingForm = document.getElementById("bookingForm");
  const bookingStatus = document.getElementById("bookingStatus");
  const bookingResult = document.getElementById("bookingResult");
  const bookingRef = document.getElementById("bookingRef");
  const bookingWhen = document.getElementById("bookingWhen");
  const bookingService = document.getElementById("bookingService");
  const bookingBarber = document.getElementById("bookingBarber");
  const bookingIcs = document.getElementById("bookingIcs");
  const bookingNew = document.getElementById("bookingNew");

  const pad2 = (n) => String(n).padStart(2, "0");
  const toIcsDate = (d) =>
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}00Z`;

  const makeIcs = ({ start, end, title, description, location, uid }) => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Aurum Barbers//Booking//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(start)}`,
      `DTEND:${toIcsDate(end)}`,
      `SUMMARY:${title.replaceAll("\n", " ")}`,
      `DESCRIPTION:${description.replaceAll("\n", "\\n")}`,
      `LOCATION:${location.replaceAll("\n", " ")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    return lines.join("\r\n");
  };

  const setBookingResult = (data) => {
    if (!(bookingResult instanceof HTMLElement)) return;
    bookingResult.hidden = false;
    if (bookingRef) bookingRef.textContent = data.ref;
    if (bookingWhen) bookingWhen.textContent = data.whenText;
    if (bookingService) bookingService.textContent = data.service;
    if (bookingBarber) bookingBarber.textContent = data.barber;
    if (bookingIcs instanceof HTMLAnchorElement) bookingIcs.href = data.icsUrl;
  };

  const resetBooking = () => {
    if (bookingForm instanceof HTMLFormElement) bookingForm.reset();
    if (bookingResult instanceof HTMLElement) bookingResult.hidden = true;
    if (bookingStatus) bookingStatus.textContent = "";
  };

  bookingNew?.addEventListener("click", resetBooking);

  if (bookingForm instanceof HTMLFormElement) {
    const isPhoneValid = (raw) => {
      const digits = String(raw ?? "").replace(/\D/g, "");
      if (digits.length === 10) return true;
      if (digits.length === 11 && digits.startsWith("1")) return true;
      return false;
    };

    // set minimum date to today
    const dateInput = bookingForm.querySelector("input[name=\"date\"]");
    if (dateInput instanceof HTMLInputElement) {
      const today = new Date();
      dateInput.min = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;
    }

    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(bookingForm);
      const service = String(fd.get("service") ?? "").trim();
      const barber = String(fd.get("barber") ?? "").trim();
      const date = String(fd.get("date") ?? "").trim();
      const time = String(fd.get("time") ?? "").trim();
      const name = String(fd.get("name") ?? "").trim();
      const phone = String(fd.get("phone") ?? "").trim();
      const notes = String(fd.get("notes") ?? "").trim();

      if (!service || !barber || !date || !time || !name || !phone) {
        if (bookingStatus) bookingStatus.textContent = "Please complete all required fields.";
        return;
      }
      if (!isPhoneValid(phone)) {
        const phoneInput = bookingForm.querySelector("input[name=\"phone\"]");
        setPhoneError(phoneInput, "Введите номер телефона");
        if (phoneInput instanceof HTMLInputElement) {
          phoneInput.dataset.touched = "1";
          phoneInput.focus();
        }
        if (bookingStatus) bookingStatus.textContent = "";
        return;
      }

      const startLocal = new Date(`${date}T${time}:00`);
      if (Number.isNaN(startLocal.getTime())) {
        if (bookingStatus) bookingStatus.textContent = "Please choose a valid date and time.";
        return;
      }

      // Duration estimate by service
      const mins =
        service.toLowerCase().includes("fade") ? 50 :
        service.toLowerCase().includes("beard") ? 40 :
        service.toLowerCase().includes("line") ? 15 :
        service.toLowerCase().includes("kids") ? 30 :
        40;
      const endLocal = new Date(startLocal.getTime() + mins * 60 * 1000);

      const ref = Math.random().toString(36).slice(2, 8).toUpperCase();
      const uid = `${ref}@aurumbarbers.local`;
      const whenText = `${startLocal.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} • ${startLocal.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;

      const title = `Aurum Barbers — ${service}`;
      const description = `Client: ${name}\nPhone: ${phone}\nBarber: ${barber}\nNotes: ${notes || "—"}\nRef: ${ref}`;
      const location = "Aurum Barbers, 225 W 29th St, New York, NY";
      const ics = makeIcs({ start: startLocal, end: endLocal, title, description, location, uid });
      const icsUrl = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));

      const booking = {
        ref,
        service,
        barber,
        date,
        time,
        name,
        phone,
        notes,
        createdAt: new Date().toISOString(),
      };

      try {
        const prev = JSON.parse(localStorage.getItem("aurum_bookings") || "[]");
        const next = Array.isArray(prev) ? [booking, ...prev].slice(0, 20) : [booking];
        localStorage.setItem("aurum_bookings", JSON.stringify(next));
      } catch {
        // ignore storage issues
      }

      if (bookingStatus) bookingStatus.textContent = "Confirmed. See details below.";
      setBookingResult({ ref, service, barber, whenText, icsUrl });
    });
  }
})();

