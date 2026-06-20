/* Bell'evento — interactions. Vanilla, guarded, reduced-motion aware. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---- Preloader (always resolves) ---- */
  function hidePreloader() {
    var p = $("#preloader");
    if (!p || p.classList.contains("hide")) return;
    p.classList.add("hide");
    setTimeout(function () { if (p) p.style.display = "none"; }, 550);
  }
  window.addEventListener("load", function () { setTimeout(hidePreloader, 350); });
  setTimeout(hidePreloader, 1200); // safety fallback

  document.addEventListener("DOMContentLoaded", function () {
    var y = $("#year"); if (y) y.textContent = new Date().getFullYear();

    /* ---- Header scrolled state ---- */
    var header = $("#header");
    var onScroll = function () {
      if (header) header.classList.toggle("scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    /* ---- Mobile menu (full-screen) ---- */
    var burger = $("#burger"), mMenu = $("#mMenu"), mClose = $("#mClose");
    function openMenu() {
      if (!mMenu) return;
      mMenu.classList.add("open");
      if (burger) burger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      var first = $(".m-links a", mMenu); if (first) first.focus();
    }
    function closeMenu() {
      if (!mMenu) return;
      mMenu.classList.remove("open");
      if (burger) { burger.setAttribute("aria-expanded", "false"); burger.focus(); }
      document.body.style.overflow = "";
    }
    if (burger) burger.addEventListener("click", openMenu);
    if (mClose) mClose.addEventListener("click", closeMenu);
    if (mMenu) $$(".m-links a", mMenu).forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeMenu(); closeLightbox(); }
    });

    /* ---- Scroll reveal (IntersectionObserver + fallback) ---- */
    var reveals = $$(".reveal");
    if (reduce || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      reveals.forEach(function (el) { io.observe(el); });
      // safety: ensure everything shows after 2.5s
      setTimeout(function () { reveals.forEach(function (el) { el.classList.add("in"); }); }, 2500);
    }

    /* ---- Count-up ---- */
    function countUp(el) {
      var to = parseFloat(el.getAttribute("data-to")) || 0;
      var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
      if (reduce) { el.textContent = to.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ","); return; }
      var start = null, dur = 1400;
      function step(ts) {
        if (!start) start = ts;
        var prog = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - prog, 3);
        var val = (to * eased).toFixed(dec);
        el.textContent = (dec ? val : Math.round(to * eased)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        if (prog < 1) requestAnimationFrame(step);
        else el.textContent = to.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      }
      requestAnimationFrame(step);
    }
    var counts = $$(".countup");
    if ("IntersectionObserver" in window && !reduce) {
      var cio = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
      counts.forEach(function (el) { cio.observe(el); });
    } else {
      counts.forEach(countUp);
    }

    /* ---- Hero parallax (pointer + scroll, capped, off touch) ---- */
    if (fine && !reduce) {
      var glow = $(".hero-glow"), sig = $(".signature"), heroBg = $(".hero-bg img");
      var hero = $(".hero");
      if (hero) {
        hero.addEventListener("pointermove", function (e) {
          var r = hero.getBoundingClientRect();
          var dx = (e.clientX - r.left) / r.width - 0.5;
          var dy = (e.clientY - r.top) / r.height - 0.5;
          if (sig) sig.style.transform = "translate(" + (dx * 12) + "px," + (dy * 12) + "px)";
          if (glow) glow.style.transform = "translate(" + (dx * -10) + "px," + (dy * -10) + "px)";
          if (heroBg) heroBg.style.transform = "scale(1.06) translate(" + (dx * -8) + "px," + (dy * -8) + "px)";
        });
        hero.addEventListener("pointerleave", function () {
          if (sig) sig.style.transform = "";
          if (glow) glow.style.transform = "";
          if (heroBg) heroBg.style.transform = "scale(1.06)";
        });
        if (heroBg) heroBg.style.transform = "scale(1.06)";
      }
    }

    /* ---- Magnetic buttons ---- */
    if (fine && !reduce) {
      $$(".btn--gold, .btn--accent").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          var mx = (e.clientX - r.left - r.width / 2) / r.width;
          var my = (e.clientY - r.top - r.height / 2) / r.height;
          btn.style.transform = "translate(" + (mx * 6) + "px," + (my * 6) + "px)";
        });
        btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
      });
    }

    /* ---- Lightbox ---- */
    var lb = $("#lightbox"), lbImg = $("#lbImg"), lbClose = $("#lbClose"),
        lbPrev = $("#lbPrev"), lbNext = $("#lbNext");
    var gItems = $$("#gallery .gitem");
    var sources = gItems.map(function (g) {
      return { src: g.getAttribute("data-src"), alt: ($("img", g) || {}).alt || "" };
    });
    var current = 0;
    function openLightbox(i) {
      current = i;
      if (!lb || !lbImg) return;
      lbImg.src = sources[i].src; lbImg.alt = sources[i].alt;
      lb.classList.add("open"); document.body.style.overflow = "hidden";
      if (lbClose) lbClose.focus();
    }
    function closeLightbox() {
      if (!lb || !lb.classList.contains("open")) return;
      lb.classList.remove("open"); document.body.style.overflow = "";
    }
    function step(d) {
      current = (current + d + sources.length) % sources.length;
      if (lbImg) { lbImg.src = sources[current].src; lbImg.alt = sources[current].alt; }
    }
    gItems.forEach(function (g, i) { g.addEventListener("click", function () { openLightbox(i); }); });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { step(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { step(1); });
    if (lb) lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
    document.addEventListener("keydown", function (e) {
      if (!lb || !lb.classList.contains("open")) return;
      if (e.key === "ArrowRight") step(1);   // RTL: visual next
      if (e.key === "ArrowLeft") step(-1);
    });
    window.closeLightbox = closeLightbox;

    /* ---- Reservation form → WhatsApp + localStorage + toast ---- */
    var form = $("#reserveForm");
    function showErr(id, msg) { var e = $("#err-" + id); if (e) e.textContent = msg || ""; }
    function toast(msg) {
      var t = $("#toast"), m = $("#toastMsg");
      if (!t) return;
      if (m && msg) m.textContent = msg;
      t.classList.add("show");
      setTimeout(function () { t.classList.remove("show"); }, 4000);
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = $("#name"), phone = $("#phone"), guests = $("#guests"),
            date = $("#date"), note = $("#note");
        var ok = true;
        showErr("name"); showErr("phone"); showErr("guests");
        if (!name.value.trim()) { showErr("name", "فضلًا اكتب اسمك."); ok = false; }
        var pv = phone.value.replace(/\s|-/g, "");
        if (!/^(05\d{8}|\+?9665\d{8})$/.test(pv)) { showErr("phone", "أدخل رقم جوال سعودي صحيح."); ok = false; }
        if (!guests.value) { showErr("guests", "اختر عدد الضيوف."); ok = false; }
        if (!ok) {
          var firstErr = form.querySelector(".err:not(:empty)");
          if (firstErr) { var f = firstErr.closest(".field").querySelector("input,select"); if (f) f.focus(); }
          return;
        }
        var data = {
          name: name.value.trim(), phone: pv, guests: guests.value,
          date: date.value.trim(), note: note.value.trim(), at: new Date().toISOString()
        };
        try {
          var all = JSON.parse(localStorage.getItem("be_reservations") || "[]");
          all.push(data); localStorage.setItem("be_reservations", JSON.stringify(all));
        } catch (err) {}

        var msg = "السلام عليكم، أرغب بحجز طاولة في بيل إيفينتو 🌿\n" +
          "الاسم: " + data.name + "\n" +
          "الجوال: " + data.phone + "\n" +
          "عدد الضيوف: " + data.guests + "\n" +
          (data.date ? "الوقت المفضّل: " + data.date + "\n" : "") +
          (data.note ? "ملاحظات: " + data.note + "\n" : "");
        var url = "https://wa.me/966535800027?text=" + encodeURIComponent(msg);

        toast("تم تجهيز حجزك! يفتح واتساب الآن.");
        form.reset();
        setTimeout(function () { window.open(url, "_blank"); }, 600);
      });
    }
  });
})();
