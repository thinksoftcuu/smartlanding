(function(){
  "use strict";
  var $ = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };

  /* ---------- Header: fondo al hacer scroll ---------- */
  var header = $("#siteHeader");
  function onScroll(){
    if (window.scrollY > 24) {
      header.style.background = document.documentElement.classList.contains("dark") ? "rgb(7 13 31 / .88)" : "rgb(255 255 255 / .88)";
      header.style.backdropFilter = "blur(12px)";
      header.style.boxShadow = "0 10px 30px -12px rgb(0 0 0 / .45)";
    } else {
      header.style.background = "transparent";
      header.style.backdropFilter = "none";
      header.style.boxShadow = "none";
    }
  }
  window.addEventListener("scroll", onScroll, { passive:true }); onScroll();

  /* ---------- Tema: claro por defecto, oscuro con el botón ---------- */
  var rootEl = document.documentElement;
  var themeBtn = $("#themeToggle");
  function syncThemeBtn(){
    if (!themeBtn) return;
    var dark = rootEl.classList.contains("dark");
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    var moon = $(".icon-moon", themeBtn), sun = $(".icon-sun", themeBtn);
    if (moon && sun) { moon.classList.toggle("hidden", dark); sun.classList.toggle("hidden", !dark); }
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function(){
      var dark = !rootEl.classList.contains("dark");
      rootEl.classList.toggle("dark", dark);
      rootEl.style.colorScheme = dark ? "dark" : "light";
      syncThemeBtn(); onScroll();
    });
    syncThemeBtn();
  }

  /* ---------- Slider del hero: cómo funciona, en imágenes ---------- */
  var slider = $("#heroSlider");
  if (slider) {
    var slides = $$("[data-slide]", slider);
    var dots = $$("[data-dot]", slider);
    var current = 0, timer = null;
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(n){
      current = (n + slides.length) % slides.length;
      slides.forEach(function(s, i){
        var on = i === current;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
      });
      dots.forEach(function(d, i){ d.classList.toggle("is-active", i === current); });
    }
    function stop(){ if (timer) { clearInterval(timer); timer = null; } }
    function play(){
      stop();
      if (!reducedMotion && slides.length > 1) { timer = setInterval(function(){ show(current + 1); }, 5200); }
    }
    var prevBtn = $("#slidePrev"), nextBtn = $("#slideNext");
    if (prevBtn) prevBtn.addEventListener("click", function(){ show(current - 1); play(); });
    if (nextBtn) nextBtn.addEventListener("click", function(){ show(current + 1); play(); });
    dots.forEach(function(d, i){ d.addEventListener("click", function(){ show(i); play(); }); });
    slider.addEventListener("pointerenter", stop);
    slider.addEventListener("pointerleave", play);
    slider.addEventListener("focusin", stop);
    slider.addEventListener("focusout", play);
    document.addEventListener("visibilitychange", function(){ if (document.hidden) { stop(); } else { play(); } });
    var touchX = null;
    slider.addEventListener("touchstart", function(e){ touchX = e.changedTouches[0].clientX; }, { passive:true });
    slider.addEventListener("touchend", function(e){
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 42) { show(current + (dx < 0 ? 1 : -1)); play(); }
      touchX = null;
    }, { passive:true });
    show(0); play();
  }

  /* ---------- Revelado al hacer scroll ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: .05, rootMargin: "0px 0px 240px 0px" });
    $$(".reveal").forEach(function(el){ io.observe(el); });
    setTimeout(function(){ $$(".reveal").forEach(function(el){ el.classList.add("in"); }); }, 2600);
  } else {
    $$(".reveal").forEach(function(el){ el.classList.add("in"); });
  }

})();


/* Navegación móvil accesible */
(function(){
  "use strict";
  var toggle=document.getElementById("mobileMenuToggle");
  var menu=document.getElementById("mobileNav");
  if(!toggle||!menu)return;
  var openIcon=toggle.querySelector(".menu-open");
  var closeIcon=toggle.querySelector(".menu-close");
  function setOpen(open){
    menu.hidden=!open;
    toggle.setAttribute("aria-expanded",open?"true":"false");
    toggle.setAttribute("aria-label",open?"Cerrar menú":"Abrir menú");
    if(openIcon)openIcon.classList.toggle("hidden",open);
    if(closeIcon)closeIcon.classList.toggle("hidden",!open);
  }
  toggle.addEventListener("click",function(){setOpen(toggle.getAttribute("aria-expanded")!=="true");});
  document.addEventListener("click",function(event){if(!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))setOpen(false);});
  menu.querySelectorAll("a").forEach(function(link){link.addEventListener("click",function(){setOpen(false);});});
  document.addEventListener("keydown",function(event){if(event.key==="Escape")setOpen(false);});
  var desktop=window.matchMedia("(min-width: 1280px)");
  function onBreakpointChange(event){if(event.matches)setOpen(false);}
  if(desktop.addEventListener)desktop.addEventListener("change",onBreakpointChange);
  else if(desktop.addListener)desktop.addListener(onBreakpointChange);
})();