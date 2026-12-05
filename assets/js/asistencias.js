(function(){
  "use strict";
  var $ = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };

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


  /* ---------- Hora actual ---------- */
  function nowTime(){
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    return (h<10?"0":"")+h+":"+(m<10?"0":"")+m;
  }


  /* ---------- Demo propio de Asistencias: checador (separado del demo de accesos) ---------- */
  var finger = $("#btnFinger2"), fingerMsg = $("#fingerMsg2"), checkFeed = $("#checkFeed2"), checking = false;
  finger.addEventListener("click", function(){
    if (checking) return;
    checking = true;
    finger.classList.add("scanning");
    fingerMsg.textContent = "Leyendo huella…";
    setTimeout(function(){
      finger.classList.remove("scanning");
      finger.classList.add("ok");
      fingerMsg.textContent = "✓ Huella verificada · entrada registrada";
      var li = document.createElement("li");
      li.className = "feed-item flex justify-between gap-3 rounded-xl bg-white/[.05] px-3.5 py-2.5";
      li.innerHTML = "<span></span><span class='text-brand-200/60 font-semibold shrink-0'></span>";
      li.children[0].textContent = "Tú (demo) · entrada con huella";
      li.children[1].textContent = nowTime();
      checkFeed.insertBefore(li, checkFeed.firstChild);
      setTimeout(function(){ finger.classList.remove("ok"); fingerMsg.textContent = "Toca para checar entrada"; checking = false; }, 2600);
    }, 1100);
  });

})();

/* Tema: claro por defecto, oscuro con el botón del encabezado */
(function(){
  var btn = document.getElementById("themeToggle");
  if (!btn) return;
  var root = document.documentElement;
  function sync(){
    var dark = root.classList.contains("dark");
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
    btn.setAttribute("aria-label", dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    btn.querySelector(".icon-moon").classList.toggle("hidden", dark);
    btn.querySelector(".icon-sun").classList.toggle("hidden", !dark);
  }
  btn.addEventListener("click", function(){
    var dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    sync();
  });
  sync();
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
  var desktop=window.matchMedia("(min-width: 1024px)");
  function onBreakpointChange(event){if(event.matches)setOpen(false);}
  if(desktop.addEventListener)desktop.addEventListener("change",onBreakpointChange);
  else if(desktop.addListener)desktop.addListener(onBreakpointChange);
})();