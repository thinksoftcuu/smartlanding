(function () {
        "use strict";
        var $ = function (s, c) { return (c || document).querySelector(s); };
        var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

        /* ---------- Clocks ---------- */
        function pad(n) { return (n < 10 ? "0" : "") + n; }
        function nowTime(sec) {
          var d = new Date();
          var t = pad(d.getHours()) + ":" + pad(d.getMinutes());
          return sec ? t + ":" + pad(d.getSeconds()) : t;
        }
        function tickClocks() {
          $("#phoneClock").textContent = nowTime(false);
          $("#termClock").textContent = nowTime(false);
          var d = new Date();
          try {
            $("#termDate").textContent = d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
          } catch (e) { $("#termDate").textContent = ""; }
        }
        tickClocks();
        setInterval(tickClocks, 1000);

        /* ---------- View toggle ---------- */
        var tabA = $("#tabAccesos"), tabB = $("#tabAsistencias"), tabC = $("#tabAdmin");
        function setView(which) {
          /* Al cambiar de vista se cierran las hojas del teléfono y se
             libera el scroll que bloquean al abrirse. */
          var qs = $("#qrSheet"), psx = $("#paySheet");
          if (qs) qs.hidden = true;
          if (psx) psx.hidden = true;
          $$(".page-modal").forEach(function (m) { m.hidden = true; });
          document.body.classList.remove("sheet-open");
          $("#viewAccesos").hidden = which !== "accesos";
          $("#viewAsistencias").hidden = which !== "asistencias";
          $("#viewAdmin").hidden = which !== "admin";
          tabA.setAttribute("aria-pressed", which === "accesos" ? "true" : "false");
          tabB.setAttribute("aria-pressed", which === "asistencias" ? "true" : "false");
          tabC.setAttribute("aria-pressed", which === "admin" ? "true" : "false");
          /* Transición suave de entrada para la vista recién mostrada */
          var view = which === "accesos" ? $("#viewAccesos") : which === "asistencias" ? $("#viewAsistencias") : $("#viewAdmin");
          view.classList.remove("view-enter");
          void view.offsetWidth;
          view.classList.add("view-enter");
        }
        tabA.addEventListener("click", function () { setView("accesos"); });
        tabB.addEventListener("click", function () { setView("asistencias"); });
        tabC.addEventListener("click", function () { setView("admin"); });

        /* ---------- Activity log ---------- */
        var logList = $("#logList");
        function addLog(text, kind) {
          var li = document.createElement("li");
          var dot = document.createElement("span");
          dot.className = "log-dot" + (kind ? " " + kind : "");
          var body = document.createElement("span");
          body.className = "log-text";
          body.textContent = text;
          var time = document.createElement("span");
          time.className = "log-time";
          time.textContent = "Hoy · " + nowTime(true);
          body.appendChild(time);
          li.appendChild(dot); li.appendChild(body);
          logList.insertBefore(li, logList.firstChild);
          while (logList.children.length > 8) logList.removeChild(logList.lastChild);
        }
        addLog("Panel de caseta conectado · Todos los accesos en línea", "green");

        /* ---------- Toast inside phone ---------- */
        var toast = $("#toast"), toastTimer = null;
        function showToast(msg) {
          toast.textContent = msg;
          toast.hidden = false;
          clearTimeout(toastTimer);
          toastTimer = setTimeout(function () { toast.hidden = true; }, 2600);
        }

        /* ---------- Gate scene ---------- */
        var arm = $("#armGroup"), pedGate = $("#pedGate"), car = $("#car"), walker = $("#walker");

        /* En móvil la escena se acerca a la zona de la pluma para que se aprecie
           la animación; los ejes de rotación se compensan por el nuevo origen. */
        var sceneSvg = $(".scene-wrap svg");
        var mqMobile = window.matchMedia("(max-width: 900px)");
        function fitScene() {
          if (!sceneSvg) return;
          if (mqMobile.matches) {
            sceneSvg.setAttribute("viewBox", "84 30 556 330");
            arm.style.transformOrigin = "368px 166px";
            pedGate.style.transformOrigin = "304px 183px";
          } else {
            sceneSvg.setAttribute("viewBox", "0 0 640 360");
            arm.style.transformOrigin = "";
            pedGate.style.transformOrigin = "";
          }
        }
        fitScene();
        if (mqMobile.addEventListener) mqMobile.addEventListener("change", fitScene);
        else if (mqMobile.addListener) mqMobile.addListener(fitScene);
        var tlRed = $("#tlRed"), tlGreen = $("#tlGreen");
        var sceneStatus = $("#sceneStatus"), sceneStatusText = $("#sceneStatusText");
        var anyOpen = false;

        function setTrafficLight(open) {
          tlRed.setAttribute("fill", open ? "#39507c" : "#ff5a4e");
          tlGreen.setAttribute("fill", open ? "#2ee59d" : "#39507c");
        }
        function passCar() {
          try {
            car.setAttribute("opacity", "1");
            var anim = car.animate(
              [{ transform: "translate(18px, 252px)" }, { transform: "translate(330px, 252px)", offset: .55 }, { transform: "translate(600px, 252px)", opacity: 0 }],
              { duration: 2300, easing: "ease-in-out", fill: "forwards" }
            );
            anim.onfinish = function () { car.setAttribute("opacity", "0"); };
          } catch (e) { car.setAttribute("opacity", "0"); }
        }
        /* Flujo VISITAS: el auto entra y se detiene frente a la pluma… */
        function driveCarToGate() {
          try {
            car.setAttribute("opacity", "1");
            if (car.getAnimations) car.getAnimations().forEach(function (a) { a.cancel(); });
            car.animate(
              [{ transform: "translate(18px, 252px)" }, { transform: "translate(330px, 252px)" }],
              { duration: 1200, easing: "ease-out", fill: "forwards" }
            );
          } catch (e) {}
        }
        /* …y cruza solo después de que el QR se verifica */
        function driveCarThrough() {
          try {
            if (car.getAnimations) car.getAnimations().forEach(function (a) { a.cancel(); });
            var anim = car.animate(
              [{ transform: "translate(330px, 252px)", opacity: 1 }, { transform: "translate(600px, 252px)", opacity: 0 }],
              { duration: 1400, easing: "ease-in", fill: "forwards" }
            );
            anim.onfinish = function () { car.setAttribute("opacity", "0"); };
          } catch (e) { car.setAttribute("opacity", "0"); }
        }
        /* Ciclo de caminata del peatón: piernas y brazos se balancean en
           contrafase y el cuerpo sube y baja un poco con cada paso, para que
           camine paso a paso en vez de deslizarse. */
        var legF = $("#legFront"), legB = $("#legBack"), armF = $("#armFront"), armB = $("#armBack"), walkerBody = $("#walkerBody");
        var walkCycle = [];
        function startWalkCycle() {
          stopWalkCycle();
          if (!legF || !legF.animate) return;
          var swing = { duration: 340, easing: "ease-in-out", iterations: Infinity, direction: "alternate" };
          walkCycle.push(legF.animate([{ transform: "rotate(26deg)" }, { transform: "rotate(-26deg)" }], swing));
          walkCycle.push(legB.animate([{ transform: "rotate(-26deg)" }, { transform: "rotate(26deg)" }], swing));
          walkCycle.push(armF.animate([{ transform: "rotate(-20deg)" }, { transform: "rotate(20deg)" }], swing));
          walkCycle.push(armB.animate([{ transform: "rotate(20deg)" }, { transform: "rotate(-20deg)" }], swing));
          walkCycle.push(walkerBody.animate(
            [{ transform: "translateY(0px)" }, { transform: "translateY(-2.4px)" }],
            { duration: 170, easing: "ease-in-out", iterations: Infinity, direction: "alternate" }
          ));
        }
        function stopWalkCycle() {
          walkCycle.forEach(function (a) { try { a.cancel(); } catch (e) {} });
          walkCycle = [];
        }
        /* Flujo PEATONAL: la persona camina hasta la reja peatonal junto a la caseta… */
        function walkPersonToGate() {
          try {
            walker.setAttribute("opacity", "1");
            if (walker.getAnimations) walker.getAnimations().forEach(function (a) { a.cancel(); });
            startWalkCycle();
            walker.animate(
              [{ transform: "translate(300px, 254px)" }, { transform: "translate(372px, 254px)" }],
              { duration: 1800, easing: "ease-in-out", fill: "forwards" }
            );
          } catch (e) {}
        }
        /* …espera frente a la reja y cruza caminando una vez que esta se abre,
           alejándose hacia adentro; la pluma no se mueve */
        function walkPersonThrough() {
          try {
            if (walker.getAnimations) walker.getAnimations().forEach(function (a) { a.cancel(); });
            startWalkCycle();
            var anim = walker.animate(
              [
                { transform: "translate(372px, 254px) scale(1)", opacity: 1 },
                { transform: "translate(486px, 241px) scale(.88)", opacity: 1, offset: .78 },
                { transform: "translate(502px, 239px) scale(.86)", opacity: 0 }
              ],
              { duration: 1750, easing: "ease-in-out", fill: "forwards" }
            );
            anim.onfinish = function () { walker.setAttribute("opacity", "0"); stopWalkCycle(); };
          } catch (e) { walker.setAttribute("opacity", "0"); stopWalkCycle(); }
        }

        /* ---------- Open access ---------- */
        var cards = $$(".access-card");
        var qrFloat = $("#qrFloat"), qrCheck = $("#qrCheck"), qrFloatSvg = $("#qrFloatSvg");
        cards.forEach(function (card) {
          var btn = $(".open-btn", card);
          var badge = $(".badge", card);
          var badgeText = $(".badge-text", card);
          var name = card.getAttribute("data-access");
          var kind = card.getAttribute("data-kind");

          function closeBarrier() {
            arm.classList.remove("open");
            pedGate.classList.remove("open");
            setTrafficLight(false);
            sceneStatus.classList.remove("open");
            sceneStatusText.textContent = "Pluma cerrada · Todo en orden";
          }
          function resetCard() {
            card.classList.remove("is-open");
            badge.classList.remove("open");
            badgeText.textContent = "En línea";
            btn.disabled = false;
            btn.firstChild.textContent = "Abrir ";
            anyOpen = false;
            addLog(kind === "walk" ? "Puerta peatonal cerrada · Acceso " + name + " en línea" : "Acceso " + name + " cerrado · Pluma en su lugar", "");
          }

          btn.addEventListener("click", function () {
            if (anyOpen) { showToast("Espera a que cierre el acceso anterior"); return; }
            anyOpen = true;
            /* En móvil la escena ya no está fija: se sube a la vista para
               ver la pluma o la reja mientras corre la animación. */
            scrollSceneIntoView();
            card.classList.add("is-open");
            btn.disabled = true;

            if (name === "VISITAS") {
              /* Flujo con QR: el auto se detiene frente a la pluma, la visita
                 muestra su QR, se escanea y se verifica; solo entonces abre. */
              badgeText.textContent = "Verificando…";
              btn.firstChild.textContent = "Verificando ";
              sceneStatusText.textContent = "Visita frente a la pluma · Mostrando su QR";
              addLog("Visita llegó a la caseta · Acceso VISITAS", "");
              driveCarToGate();
              setTimeout(function () {
                drawQr(qrFloatSvg, Date.now() % 100000);
                qrFloat.classList.add("show", "scanning");
              }, 1250);
              setTimeout(function () {
                qrFloat.classList.remove("scanning");
                qrCheck.classList.add("show");
                badge.classList.add("open");
                badgeText.textContent = "Abierto";
                btn.firstChild.textContent = "Abierto ";
                sceneStatus.classList.add("open");
                sceneStatusText.textContent = "QR verificado · Acceso VISITAS abierto";
                addLog("QR verificado · Invitación válida, acceso VISITAS", "green");
              }, 2800);
              setTimeout(function () {
                arm.classList.add("open");
                setTrafficLight(true);
              }, 3100);
              setTimeout(function () {
                qrFloat.classList.remove("show");
                qrCheck.classList.remove("show");
                driveCarThrough();
              }, 3800);
              setTimeout(closeBarrier, 5500);
              setTimeout(resetCard, 6700);
              return;
            }

            if (kind === "walk") {
              /* PEATONAL: la persona camina hasta la reja, espera un instante
                 mientras se abre, cruza caminando y se aleja. Solo se abre la
                 reja peatonal; la pluma vehicular se queda abajo. */
              badgeText.textContent = "Abriendo…";
              btn.firstChild.textContent = "Abriendo ";
              sceneStatusText.textContent = "Persona caminando a la puerta peatonal";
              addLog("Apertura de puerta peatonal desde la app · La pluma vehicular se queda abajo", "green");
              walkPersonToGate();
              setTimeout(function () {
                stopWalkCycle();
                sceneStatusText.textContent = "La persona espera · La reja se está abriendo";
              }, 1850);
              setTimeout(function () {
                pedGate.classList.add("open");
                badge.classList.add("open");
                badgeText.textContent = "Abierto";
                btn.firstChild.textContent = "Abierto ";
                sceneStatus.classList.add("open");
                sceneStatusText.textContent = "Puerta peatonal abierta · La persona cruza";
              }, 2050);
              setTimeout(walkPersonThrough, 2750);
              setTimeout(function () { stopWalkCycle(); closeBarrier(); }, 4650);
              setTimeout(resetCard, 5750);
              return;
            }

            /* RESIDENTES: flujo directo, sin QR */
            badge.classList.add("open");
            badgeText.textContent = "Abierto";
            btn.firstChild.textContent = "Abierto ";
            arm.classList.add("open");
            setTrafficLight(true);
            sceneStatus.classList.add("open");
            sceneStatusText.textContent = "Pluma abierta · Acceso " + name;
            addLog("Apertura de acceso " + name + " desde la app", "green");
            setTimeout(passCar, 900);
            setTimeout(closeBarrier, 3400);
            setTimeout(resetCard, 4700);
          });
        });

        /* ---------- Emergency: press & hold 3s ---------- */
        var eBtn = $("#emergencyBtn"), ringFg = $("#ringFg"), eHint = $("#eHint");
        var CIRC = 163.4, HOLD_MS = 3000;
        var holdStart = 0, holdRaf = null, holding = false, alertActive = false;

        function setRing(frac) {
          ringFg.style.strokeDashoffset = String(CIRC * (1 - frac));
        }
        function holdTick() {
          var frac = (Date.now() - holdStart) / HOLD_MS;
          if (frac >= 1) { setRing(1); finishHold(); return; }
          setRing(frac);
          eHint.textContent = "Mantén… " + Math.ceil(3 - frac * 3) + " s";
          holdRaf = requestAnimationFrame(holdTick);
        }
        function startHold(ev) {
          if (alertActive) return;
          if (ev.type === "pointerdown") { try { eBtn.setPointerCapture(ev.pointerId); } catch (e) {} }
          holding = true;
          holdStart = Date.now();
          cancelAnimationFrame(holdRaf);
          holdRaf = requestAnimationFrame(holdTick);
        }
        function cancelHold() {
          if (!holding) return;
          holding = false;
          cancelAnimationFrame(holdRaf);
          setRing(0);
          if (!alertActive) eHint.textContent = "Mantén presionado 3 s";
        }
        function finishHold() {
          holding = false;
          setRing(0);
          triggerAlert();
        }
        eBtn.addEventListener("pointerdown", startHold);
        eBtn.addEventListener("pointerup", cancelHold);
        eBtn.addEventListener("pointercancel", cancelHold);
        eBtn.addEventListener("lostpointercapture", cancelHold);
        eBtn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
        eBtn.addEventListener("keydown", function (e) {
          if ((e.key === " " || e.key === "Enter") && !e.repeat && !holding) { e.preventDefault(); startHold(e); }
        });
        eBtn.addEventListener("keyup", function (e) {
          if (e.key === " " || e.key === "Enter") { e.preventDefault(); cancelHold(); }
        });

        var appAlert = $("#appAlert"), phone = $("#phone"), sceneCard = $("#sceneCard"), beacon = $("#beaconLight");
        var alertTimer = null;
        function triggerAlert() {
          alertActive = true;
          eHint.textContent = "Alerta enviada";
          appAlert.hidden = false;
          phone.classList.add("alerting");
          sceneCard.classList.add("alerting");
          beacon.setAttribute("fill", "#ff3b30");
          beacon.classList.add("flashing");
          addLog("Alerta de emergencia enviada a residentes y administración", "red");
          clearTimeout(alertTimer);
          alertTimer = setTimeout(stopAlert, 9000);
        }
        function stopAlert() {
          alertActive = false;
          appAlert.hidden = true;
          phone.classList.remove("alerting");
          sceneCard.classList.remove("alerting");
          beacon.setAttribute("fill", "#ffb020");
          beacon.classList.remove("flashing");
          eHint.textContent = "Mantén presionado 3 s";
        }
        appAlert.addEventListener("click", stopAlert);

        /* ---------- Quick actions ---------- */
        var qrSheet = $("#qrSheet"), qrSvg = $("#qrSvg"), qrCode = $("#qrCode");
        /* Hojas QR y de pago: son modales a nivel de página (fuera del
           teléfono). Abrir/cerrar muestra u oculta la hoja junto con su capa
           .page-modal de fondo oscurecido, y bloquea/libera el scroll. */
        function showSheet(el) {
          el.hidden = false;
          var modal = el.closest ? el.closest(".page-modal") : null;
          if (modal) modal.hidden = false;
          document.body.classList.add("sheet-open");
        }
        function hideSheet(el) {
          el.hidden = true;
          var modal = el.closest ? el.closest(".page-modal") : null;
          if (modal) modal.hidden = true;
          document.body.classList.remove("sheet-open");
        }
        function scrollSceneIntoView() {
          if (!window.matchMedia("(max-width: 900px)").matches) return;
          var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          sceneCard.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        }
        function drawQr(svgEl, seed) {
          var n = 25, cell = 1, out = "", x, y, v;
          function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
          function finder(cx, cy) {
            var s = "";
            s += '<rect x="' + cx + '" y="' + cy + '" width="7" height="7" fill="#0d1b33"/>';
            s += '<rect x="' + (cx + 1) + '" y="' + (cy + 1) + '" width="5" height="5" fill="#ffffff"/>';
            s += '<rect x="' + (cx + 2) + '" y="' + (cy + 2) + '" width="3" height="3" fill="#0d1b33"/>';
            return s;
          }
          out += '<rect x="0" y="0" width="25" height="25" fill="#ffffff"/>';
          for (y = 0; y < n; y++) {
            for (x = 0; x < n; x++) {
              var inF = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
              if (inF) continue;
              v = rnd();
              if (v > 0.52) out += '<rect x="' + x * cell + '" y="' + y * cell + '" width="1" height="1" fill="#0d1b33"/>';
            }
          }
          out += finder(0, 0) + finder(18, 0) + finder(0, 18);
          svgEl.innerHTML = out;
        }
        $("#qaQr").addEventListener("click", function () {
          var ps = $("#paySheet"); if (ps) hideSheet(ps);
          var code = "SA-" + pad(Math.floor(Math.random() * 90) + 10) + pad(Math.floor(Math.random() * 90) + 10);
          qrCode.textContent = code;
          drawQr(qrSvg, Date.now() % 100000);
          showSheet(qrSheet);
          addLog("Invitación QR generada (" + code + ") · Acceso VISITAS", "");
        });
        $("#qrClose").addEventListener("click", function () { hideSheet(qrSheet); });
        $("#qrUse").addEventListener("click", function () {
          /* Cierra la hoja y dispara exactamente el mismo flujo de apertura
             de la tarjeta VISITAS: se reutiliza su botón «Abrir». */
          hideSheet(qrSheet);
          var visitasBtn = $('.access-card[data-access="VISITAS"] .open-btn');
          if (visitasBtn) visitasBtn.click();
        });
        $("#qaReports").addEventListener("click", function () {
          showToast("Reporte del día generado");
          addLog("Reporte de accesos del día generado", "amber");
        });
        $("#qaUsers").addEventListener("click", function () {
          showToast("Usuarios y permisos al día");
          addLog("Consulta de usuarios y permisos", "");
        });

        /* ---------- Asistencias: biometric check ---------- */
        var checkBtn = $("#checkBtn"), fingerZone = $("#fingerZone"), termStatus = $("#termStatus");
        var recordList = $("#recordList"), statOnSite = $("#statOnSite"), statChecks = $("#statChecks");
        var nextIsEntry = true, scanning = false, checkCount = 2, onSite = 2;
        var roles = ["Guardia de caseta", "Personal de mantenimiento", "Personal de limpieza", "Administración"];
        var roleIdx = 0;

        checkBtn.addEventListener("click", function () {
          if (scanning) return;
          scanning = true;
          checkBtn.disabled = true;
          checkBtn.textContent = "Verificando huella…";
          fingerZone.classList.remove("done");
          fingerZone.classList.add("scanning");
          termStatus.classList.remove("ok");
          termStatus.textContent = "Escaneando huella…";
          setTimeout(function () {
            fingerZone.classList.remove("scanning");
            fingerZone.classList.add("done");
            var t = nowTime(false);
            var isEntry = nextIsEntry;
            var role = roles[roleIdx % roles.length]; roleIdx++;
            termStatus.classList.add("ok");
            termStatus.textContent = (isEntry ? "Entrada" : "Salida") + " registrada · " + t;
            var li = document.createElement("li");
            var icon = document.createElement("span");
            icon.className = "rec-icon " + (isEntry ? "in" : "out");
            icon.innerHTML = isEntry
              ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13M13 6l6 6-6 6"/></svg>'
              : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H7M11 6l-6 6 6 6"/></svg>';
            var main = document.createElement("div");
            main.className = "rec-main";
            var strong = document.createElement("strong");
            strong.textContent = (isEntry ? "Entrada" : "Salida") + " registrada";
            var span = document.createElement("span");
            span.textContent = role + " · Huella verificada";
            main.appendChild(strong); main.appendChild(span);
            var time = document.createElement("span");
            time.className = "rec-time";
            time.textContent = t;
            li.appendChild(icon); li.appendChild(main); li.appendChild(time);
            recordList.insertBefore(li, recordList.firstChild);
            checkCount++; statChecks.textContent = String(checkCount);
            onSite = Math.max(0, onSite + (isEntry ? 1 : -1));
            statOnSite.textContent = String(onSite);
            nextIsEntry = !nextIsEntry;
            checkBtn.textContent = nextIsEntry ? "Checar entrada" : "Checar salida";
            scanning = false;
            setTimeout(function () {
              checkBtn.disabled = false;
              fingerZone.classList.remove("done");
              termStatus.classList.remove("ok");
              termStatus.textContent = "Listo para checar";
            }, 2400);
          }, 1700);
        });

        /* ---------- Administrador: tablero, pagos y reporte ---------- */
        var adminState = { corriente: 96, pendientes: 8, bloqueadas: 3, accesos: 214, recibidos: 342, morosos: 24 };
        var payments = [
          { concept: "Cuota de mantenimiento", detail: "Casa 12 · Hoy", amount: 850, status: "pendiente" },
          { concept: "Cuota de mantenimiento", detail: "Casa 27 · Hoy", amount: 850, status: "pagado" },
          { concept: "Tarjeta de acceso", detail: "Casa 8 · Ayer", amount: 500, status: "pagado" },
          { concept: "Cuota de mantenimiento", detail: "Casa 45 · Ayer", amount: 850, status: "pendiente" },
          { concept: "Cuota de mantenimiento", detail: "Casa 63 · Hace 2 días", amount: 850, status: "pagado" },
          { concept: "Cuota de mantenimiento", detail: "Casa 31 · Hace 2 días", amount: 850, status: "pendiente" }
        ];
        var payList = $("#payList");

        function fmtMoney(n) { return "$" + n.toLocaleString("es-MX"); }

        /* Pagos del mes: cuota genérica de $850 por residencia (120 casas) */
        var CUOTA = 850;
        var monthState = {
          total: 102000, cobrado: 81600, pendiente: 20400,
          methods: { tarjeta: 42500, transferencia: 28300, efectivo: 10800 }
        };

        function renderMonth() {
          var pct = Math.round(monthState.cobrado / monthState.total * 100);
          $("#mCobrado").textContent = fmtMoney(monthState.cobrado);
          $("#mPendiente").textContent = fmtMoney(monthState.pendiente);
          $("#mTotal").textContent = fmtMoney(monthState.total);
          $("#mFill").style.width = pct + "%";
          $("#mPct").textContent = pct + "% de cobranza";
          $("#mCasas").textContent = adminState.corriente + " de 120 casas al corriente";
          var m = monthState.methods;
          var rows = [
            ["Tarjeta", m.tarjeta, "#mTarjeta", "#mbTarjeta", "#mpTarjeta"],
            ["Transferencia", m.transferencia, "#mTransferencia", "#mbTransferencia", "#mpTransferencia"],
            ["Efectivo", m.efectivo, "#mEfectivo", "#mbEfectivo", "#mpEfectivo"]
          ];
          rows.forEach(function (r) {
            var share = monthState.cobrado > 0 ? Math.round(r[1] / monthState.cobrado * 100) : 0;
            $(r[2]).textContent = fmtMoney(r[1]);
            $(r[3]).style.width = share + "%";
            $(r[4]).textContent = share + "%";
          });
        }

        /* Cartera vencida: casas con mayor adeudo y recordatorio */
        var debtors = [
          { casa: "Casa 19", monto: 5100, dias: 96 },
          { casa: "Casa 7", monto: 4250, dias: 74 },
          { casa: "Casa 21", monto: 3400, dias: 68 },
          { casa: "Casa 52", monto: 2550, dias: 47 }
        ];
        var debtList = $("#debtList");
        debtors.forEach(function (d) {
          var li = document.createElement("li");
          li.className = "debt-row";
          var main = document.createElement("span");
          main.className = "debt-main";
          var strong = document.createElement("strong");
          strong.textContent = d.casa;
          var sub = document.createElement("span");
          sub.textContent = "Vencido hace " + d.dias + " días";
          main.appendChild(strong); main.appendChild(sub);
          var amt = document.createElement("span");
          amt.className = "debt-amount";
          amt.textContent = fmtMoney(d.monto);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "remind-btn";
          btn.textContent = "Recordar pago";
          btn.setAttribute("aria-label", "Enviar recordatorio de pago a " + d.casa);
          btn.addEventListener("click", function () {
            if (btn.classList.contains("sent")) return;
            btn.classList.add("sent");
            btn.disabled = true;
            btn.textContent = "Recordatorio enviado";
            addLog("Recordatorio de pago enviado a " + d.casa + " · Adeudo " + fmtMoney(d.monto), "amber");
          });
          li.appendChild(main); li.appendChild(amt); li.appendChild(btn);
          debtList.appendChild(li);
        });

        /* Próximos vencimientos: siguientes cargos programados */
        var charges = [
          { dia: 5, concept: "Cuota de mantenimiento", detail: "120 cargos programados", monto: 102000 },
          { dia: 10, concept: "Tarjetas de acceso", detail: "6 cargos por reposición", monto: 3000 },
          { dia: 15, concept: "Fondo de reserva", detail: "120 cargos programados", monto: 12000 }
        ];
        function nextChargeDate(day) {
          var now = new Date();
          var d = new Date(now.getFullYear(), now.getMonth(), day);
          var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          if (d < today) d = new Date(now.getFullYear(), now.getMonth() + 1, day);
          return d;
        }
        var dueList = $("#dueList");
        charges.forEach(function (c) {
          var d = nextChargeDate(c.dia);
          var monthShort = "";
          try { monthShort = d.toLocaleDateString("es-MX", { month: "short" }).replace(".", ""); } catch (e) { monthShort = ""; }
          var li = document.createElement("li");
          li.className = "due-row";
          var dateBox = document.createElement("span");
          dateBox.className = "due-date";
          var dStrong = document.createElement("strong");
          dStrong.textContent = String(d.getDate());
          var dSpan = document.createElement("span");
          dSpan.textContent = monthShort;
          dateBox.appendChild(dStrong); dateBox.appendChild(dSpan);
          var main = document.createElement("span");
          main.className = "due-main";
          var strong = document.createElement("strong");
          strong.textContent = c.concept;
          var sub = document.createElement("span");
          sub.textContent = c.detail;
          main.appendChild(strong); main.appendChild(sub);
          var amt = document.createElement("span");
          amt.className = "due-amount";
          amt.textContent = fmtMoney(c.monto);
          li.appendChild(dateBox); li.appendChild(main); li.appendChild(amt);
          dueList.appendChild(li);
        });

        function bumpKpi(card) {
          if (!card) return;
          card.classList.remove("bump");
          void card.offsetWidth;
          card.classList.add("bump");
          setTimeout(function () { card.classList.remove("bump"); }, 500);
        }

        function renderAdmin() {
          $("#kpiCorriente").textContent = String(adminState.corriente);
          $("#kpiPendientes").textContent = String(adminState.pendientes);
          $("#kpiBloqueadas").textContent = String(adminState.bloqueadas);
          $("#kpiAccesos").textContent = String(adminState.accesos);
          $("#repRecibidos").textContent = String(adminState.recibidos);
          $("#repMorosos").textContent = String(adminState.morosos);
          $("#repBloqueadas").textContent = String(adminState.bloqueadas);
          $("#repAccesos").textContent = String(adminState.accesos);
          renderMonth();

          payList.innerHTML = "";
          payments.forEach(function (p, idx) {
            var li = document.createElement("li");
            var row = document.createElement("div");
            row.className = "pay-row";
            var main = document.createElement("span");
            main.className = "pay-main";
            var strong = document.createElement("strong");
            strong.textContent = p.concept;
            var sub = document.createElement("span");
            sub.textContent = p.detail;
            main.appendChild(strong); main.appendChild(sub);
            var amt = document.createElement("span");
            amt.className = "pay-amount";
            amt.textContent = fmtMoney(p.amount);
            var pill = document.createElement("span");
            var isPaid = p.status === "pagado";
            pill.className = "pill " + (isPaid ? "paid" : "pending");
            var dot = document.createElement("i");
            pill.appendChild(dot);
            pill.appendChild(document.createTextNode(isPaid ? "Pagado" : "Pendiente"));
            row.appendChild(main);
            row.appendChild(amt);
            row.appendChild(pill);
            if (!isPaid) {
              var payBtn = document.createElement("button");
              payBtn.type = "button";
              payBtn.className = "pay-btn";
              payBtn.textContent = "Pagar";
              payBtn.setAttribute("aria-label", "Pagar " + p.concept + " de " + p.detail + " por " + fmtMoney(p.amount));
              payBtn.addEventListener("click", function () { openAdminPay(idx); });
              row.appendChild(payBtn);
            }
            li.appendChild(row);
            payList.appendChild(li);
          });
        }

        function markPaid(idx, method) {
          if (payments[idx].status !== "pendiente") return;
          payments[idx].status = "pagado";
          var amount = payments[idx].amount || CUOTA;
          adminState.pendientes = Math.max(0, adminState.pendientes - 1);
          adminState.corriente += 1;
          adminState.recibidos += 1;
          adminState.morosos = Math.max(0, adminState.morosos - 1);
          monthState.cobrado = Math.min(monthState.total, monthState.cobrado + amount);
          monthState.pendiente = Math.max(0, monthState.pendiente - amount);
          monthState.methods[method || "tarjeta"] += amount;
          renderAdmin();
          bumpKpi($("#kpiCardCorriente"));
          bumpKpi($("#kpiCardPendientes"));
        }
        renderAdmin();

        /* ---------- Hoja de pago del administrador ---------- */
        var adminPayOverlay = $("#adminPayOverlay");
        var adminPayBusy = false, currentPayIdx = -1;
        function openAdminPay(idx) {
          if (payments[idx].status !== "pendiente") return;
          currentPayIdx = idx;
          var p = payments[idx];
          $("#adminPayConcept").textContent = p.concept;
          $("#adminPayDetail").textContent = p.detail;
          $("#adminPayAmount").textContent = fmtMoney(p.amount);
          $("#adminPayBody").hidden = false;
          $("#adminPaySuccess").hidden = true;
          var btn = $("#adminPayNow");
          btn.disabled = false;
          btn.textContent = "Pagar ahora";
          adminPayOverlay.hidden = false;
        }
        function closeAdminPay() { if (!adminPayBusy) adminPayOverlay.hidden = true; }
        $("#adminPayClose").addEventListener("click", closeAdminPay);
        adminPayOverlay.addEventListener("click", function (e) { if (e.target === adminPayOverlay) closeAdminPay(); });
        $("#adminPayNow").addEventListener("click", function () {
          var idx = currentPayIdx;
          if (idx < 0 || adminPayBusy) return;
          adminPayBusy = true;
          var btn = this;
          btn.disabled = true;
          btn.innerHTML = "";
          var sp = document.createElement("span");
          sp.className = "spinner";
          btn.appendChild(sp);
          btn.appendChild(document.createTextNode("Procesando…"));
          setTimeout(function () {
            var p = payments[idx];
            $("#adminPayBody").hidden = true;
            $("#adminPaySuccessSub").textContent = p.concept + " · " + p.detail + " · " + fmtMoney(p.amount) + " con tarjeta";
            $("#adminPaySuccess").hidden = false;
            markPaid(idx, "tarjeta");
            addLog("Pago con tarjeta registrado · " + p.concept + " (" + p.detail + ") · " + fmtMoney(p.amount), "green");
            setTimeout(function () {
              adminPayOverlay.hidden = true;
              adminPayBusy = false;
            }, 1700);
          }, 1300);
        });

        /* ---------- Pago de cuota desde el teléfono del residente ---------- */
        var paySheet = $("#paySheet"), residentPayIdx = -1, residentPayBusy = false;
        /* Tocar el fondo oscurecido del modal, fuera de la hoja, también la cierra */
        [qrSheet, paySheet].forEach(function (sh) {
          var modal = sh.closest ? sh.closest(".page-modal") : null;
          if (!modal) return;
          modal.addEventListener("click", function (e) {
            if (e.target !== modal) return;
            if (sh === paySheet && residentPayBusy) return;
            hideSheet(sh);
          });
        });
        function firstPendingIdx() {
          for (var i = 0; i < payments.length; i++) if (payments[i].status === "pendiente") return i;
          return -1;
        }
        $("#qaPay").addEventListener("click", function () {
          hideSheet(qrSheet);
          residentPayIdx = firstPendingIdx();
          var p = residentPayIdx >= 0 ? payments[residentPayIdx] : { concept: "Cuota de mantenimiento", amount: CUOTA };
          $("#paySheetConcept").textContent = p.concept;
          $("#paySheetAmount").textContent = fmtMoney(p.amount);
          $("#paySheetBody").hidden = false;
          $("#paySheetSuccess").hidden = true;
          var btn = $("#payNowBtn");
          btn.disabled = false;
          btn.textContent = "Pagar ahora";
          showSheet(paySheet);
        });
        $("#payCancelBtn").addEventListener("click", function () { if (!residentPayBusy) hideSheet(paySheet); });
        $("#payNowBtn").addEventListener("click", function () {
          if (residentPayBusy) return;
          residentPayBusy = true;
          var btn = this;
          btn.disabled = true;
          btn.innerHTML = "";
          var sp = document.createElement("span");
          sp.className = "spinner";
          btn.appendChild(sp);
          btn.appendChild(document.createTextNode("Procesando…"));
          setTimeout(function () {
            $("#paySheetBody").hidden = true;
            $("#paySheetSuccess").hidden = false;
            if (residentPayIdx >= 0) {
              var p = payments[residentPayIdx];
              addLog("Pago de cuota con tarjeta desde la app del residente · " + p.detail + " · " + fmtMoney(p.amount), "green");
              markPaid(residentPayIdx, "tarjeta");
            } else {
              addLog("Pago de cuota con tarjeta desde la app del residente · " + fmtMoney(CUOTA), "green");
            }
            showToast("Pago registrado · Cuota al corriente");
            setTimeout(function () {
              hideSheet(paySheet);
              residentPayBusy = false;
            }, 1800);
          }, 1300);
        });

        try {
          var monthName = new Date().toLocaleDateString("es-MX", { month: "long", year: "numeric" });
          monthName = monthName.charAt(0).toUpperCase() + monthName.slice(1);
          $("#reportMonth").textContent = monthName;
          $$(".js-month").forEach(function (el) { el.textContent = monthName; });
        } catch (e) { $("#reportMonth").textContent = ""; }

        var reportBtn = $("#reportBtn"), reportCard = $("#reportCard"), reportBtnText = $("#reportBtnText");
        reportBtn.addEventListener("click", function () {
          var show = reportCard.hidden;
          reportCard.hidden = !show;
          reportBtn.setAttribute("aria-expanded", show ? "true" : "false");
          reportBtnText.textContent = show ? "Ocultar reporte" : "Ver reporte";
        });
      })();
/* Encabezado compartido: tema y navegación móvil */
(function(){
 "use strict";
 var root=document.documentElement,theme=document.getElementById("themeToggle");
 if(theme){
  function sync(){var dark=root.classList.contains("dark");theme.setAttribute("aria-pressed",dark?"true":"false");theme.setAttribute("aria-label",dark?"Cambiar a modo claro":"Cambiar a modo oscuro");var m=theme.querySelector(".icon-moon"),s=theme.querySelector(".icon-sun");if(m&&s){m.classList.toggle("hidden",dark);s.classList.toggle("hidden",!dark);}}
  theme.addEventListener("click",function(){var dark=!root.classList.contains("dark");root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";sync();});sync();
 }
 var toggle=document.getElementById("mobileMenuToggle"),menu=document.getElementById("mobileNav");
 if(toggle&&menu){
  var openIcon=toggle.querySelector(".menu-open"),closeIcon=toggle.querySelector(".menu-close");
  function setOpen(open){menu.hidden=!open;toggle.setAttribute("aria-expanded",open?"true":"false");toggle.setAttribute("aria-label",open?"Cerrar menú":"Abrir menú");if(openIcon)openIcon.classList.toggle("hidden",open);if(closeIcon)closeIcon.classList.toggle("hidden",!open);}
  toggle.addEventListener("click",function(){setOpen(toggle.getAttribute("aria-expanded")!=="true");});
  document.addEventListener("click",function(e){if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))setOpen(false);});
  menu.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){setOpen(false);});});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")setOpen(false);});
 }
})();
