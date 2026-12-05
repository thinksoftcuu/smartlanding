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


  /* ---------- Asistente: respuestas de ejemplo ---------- */
  var answers = {
    pago: "Ese pago entró el martes a las 6:42 p. m. con tarjeta, por la cuota del mes, y ya está aplicado a la cuenta. El folio y la referencia quedaron en el historial de la casa, listos para el reporte del mes.",
    bloqueada: "La cuenta está bloqueada por adeudo de dos meses de cuota. En cuanto se registra el pago, se reactiva sola; si el residente ya pagó por otro medio, la administración puede reactivarla manualmente y el motivo queda en el historial.",
    inactivo: "El pago sí entró, pero quedó aplicado a la tarjeta de acceso y no a la cuota, por eso la cuenta sigue inactiva. Lo muevo a la cuota correcta y la cuenta queda activa en este momento.",
    tarjetas: "Este mes se cobraron $18,600 en tarjetas de acceso: 24 tarjetas nuevas y renovaciones. El detalle por casa está en el reporte de pagos, filtrado por concepto «tarjeta» y fecha de pago."
  };
  var chatLog = $("#chatLog");
  $$(".ask-chip").forEach(function(chip){
    chip.addEventListener("click", function(){
      var q = chip.textContent.trim();
      var key = chip.getAttribute("data-q");
      var mine = document.createElement("div");
      mine.className = "bubble-in ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-brand-500 text-white px-4 py-3 text-[15px] leading-relaxed shadow-sm w-fit";
      mine.textContent = q;
      chatLog.appendChild(mine);
      var typing = document.createElement("div");
      typing.className = "bubble-in max-w-[85%] rounded-2xl rounded-tl-md bg-card border border-line px-4 py-3 text-[15px] text-muted shadow-sm w-fit";
      typing.textContent = "Consultando los datos de tu fraccionamiento…";
      chatLog.appendChild(typing);
      setTimeout(function(){
        typing.textContent = answers[key];
        typing.classList.remove("text-muted");
      }, 850);
    });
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