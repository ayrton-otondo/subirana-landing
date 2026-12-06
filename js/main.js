/* ==========================================================================
   Subirana & Asociados — comportamiento de la página
   ========================================================================== */

/* ---------------------------------------------------------------------------
   ÚNICO LUGAR donde se cambia el número de WhatsApp.
   Formato internacional, solo dígitos, sin "+" ni espacios.
   Ejemplo para Bolivia: "59171234567"
   Mientras esté vacío, los botones abren WhatsApp con el mensaje listo para
   elegir contacto, y la página muestra los avisos de "por confirmar".
   --------------------------------------------------------------------------- */
const WHATSAPP_NUMBER = "";

(function () {
  "use strict";

  var configured = /^\d{8,15}$/.test(WHATSAPP_NUMBER);

  function waUrl(text) {
    var base = "https://wa.me/" + (configured ? WHATSAPP_NUMBER : "");
    return text ? base + "?text=" + encodeURIComponent(text) : base;
  }

  /* --- Estado según número confirmado ------------------------------------- */
  document.querySelectorAll("[data-when-unconfigured]").forEach(function (el) { el.hidden = configured; });
  document.querySelectorAll("[data-when-configured]").forEach(function (el) { el.hidden = !configured; });

  document.querySelectorAll("[data-wa-display]").forEach(function (el) {
    if (configured) {
      // Presentación simple: +591 7123 4567 → "+" + dígitos agrupados de a 4 desde el final
      el.textContent = "+" + WHATSAPP_NUMBER.replace(/(\d{3})(\d+)/, function (_, cc, rest) {
        return cc + " " + rest.replace(/(\d{4})(?=\d)/g, "$1 ");
      });
    }
  });

  /* --- Todos los CTA llevan a WhatsApp ----------------------------------- */
  document.querySelectorAll("a[data-wa]").forEach(function (a) {
    a.href = waUrl(a.getAttribute("data-wa-text") || "");
    a.target = "_blank";
    a.rel = "noopener";
  });

  /* --- Formulario: arma el mensaje y abre WhatsApp (sin backend) ----------- */
  var form = document.getElementById("solicitud");
  if (form) {
    var nameInput = form.elements.nombre;
    var nameError = document.getElementById("nombre-error");

    nameInput.addEventListener("input", function () {
      if (nameInput.value.trim()) {
        nameInput.removeAttribute("aria-invalid");
        nameError.hidden = true;
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameInput.value.trim();
      var query = form.elements.consulta.value.trim();

      if (!name) {
        nameInput.setAttribute("aria-invalid", "true");
        nameError.hidden = false;
        nameInput.focus();
        return;
      }

      var message = "Hola, soy " + name + ". Quisiera agendar una consulta general." +
        (query ? "\n\nMi consulta: " + query : "");
      // Un enlace real con target="_blank" se abre en más contextos que window.open
      // (visores embebidos, bloqueadores de ventanas emergentes).
      var link = document.createElement("a");
      link.href = waUrl(message);
      link.target = "_blank";
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  }

  /* --- Header: vidrio al desplazarse -------------------------------------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var ticking = false;
    function updateHeader() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateHeader); }
    }, { passive: true });
    updateHeader();
  }

  /* --- Menús: marcan la sección visible (escritorio y menú flotante) ------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"], .fab-menu a[href^="#"]'));
  if (navLinks.length && "IntersectionObserver" in window) {
    var markCurrent = function (id) {
      navLinks.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) markCurrent(en.target.classList.contains("hero") ? "inicio" : en.target.id);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    var ids = {};
    navLinks.forEach(function (a) { ids[a.getAttribute("href").slice(1)] = true; });
    Object.keys(ids).forEach(function (id) {
      var sec = id === "inicio" ? document.querySelector(".hero") : document.getElementById(id);
      if (sec) spy.observe(sec);
    });
  }

  /* --- Menú flotante (móvil): anillo de avance y lista desplegable -------------- */
  var fab = document.querySelector(".fab");
  var fabMenu = document.getElementById("fab-menu");
  if (fab && fabMenu) {
    var fabWrap = fab.parentElement;
    var progressTick = false;
    var updateProgress = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      fab.style.setProperty("--progress", max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) : "0");
      progressTick = false;
    };
    window.addEventListener("scroll", function () {
      if (!progressTick) { progressTick = true; requestAnimationFrame(updateProgress); }
    }, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    var closeTimer;
    var setFab = function (open, focusFab) {
      clearTimeout(closeTimer);
      fab.setAttribute("aria-expanded", String(open));
      if (open) {
        fabMenu.hidden = false;
        requestAnimationFrame(function () {
          fabMenu.classList.add("is-open");
          var cur = fabMenu.querySelector('[aria-current="true"]') || fabMenu.querySelector("a");
          if (cur) cur.focus({ preventScroll: true });
        });
      } else {
        fabMenu.classList.remove("is-open");
        closeTimer = setTimeout(function () { fabMenu.hidden = true; }, 280);
        if (focusFab) fab.focus({ preventScroll: true });
      }
    };
    fab.addEventListener("click", function () { setFab(fab.getAttribute("aria-expanded") !== "true"); });
    fabMenu.addEventListener("click", function (e) { if (e.target.closest("a")) setFab(false); });
    document.addEventListener("click", function (e) {
      if (fab.getAttribute("aria-expanded") === "true" && !fabWrap.contains(e.target)) setFab(false);
    });
    // tocar el mapa (un iframe) no llega como clic a la página, pero le quita el foco a la ventana
    window.addEventListener("blur", function () { if (fab.getAttribute("aria-expanded") === "true") setFab(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && fab.getAttribute("aria-expanded") === "true") setFab(false, true);
    });
    window.matchMedia("(min-width: 62em)").addEventListener("change", function () { setFab(false); });
  }

  /* --- Aparición al desplazarse: los bloques suben y se funden al entrar en pantalla --- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    var revealSel = [
      ".section-head", ".areas > li", ".about-top", ".about-stat",
      ".socios-head", ".partners > li", ".team-note",
      ".steps-title", ".steps > li",
      ".split-left", ".split-right",
      ".map", ".end-title", ".end-links", ".footer-top > *"
    ].join(",");
    var revealEls = Array.prototype.slice.call(document.querySelectorAll(revealSel));
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add("is-visible"); revealIO.unobserve(el);
        // al terminar, se quitan las clases para devolverle al bloque sus propias transiciones
        setTimeout(function () { el.classList.remove("reveal", "is-visible"); el.style.removeProperty("--rd"); }, 1100);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * .92) return;        // lo que ya se ve al cargar no se anima
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--rd", Math.min(sibs, 4) * 0.08 + "s");
      el.classList.add("reveal");
      revealIO.observe(el);
    });
  }

  /* --- "Lo que explicamos": pestañas por tema ------------------------------- */
  var topics = document.querySelector("[data-tabs]");
  if (topics) {
    var panels = Array.prototype.slice.call(topics.querySelectorAll(".topic"));
    var tablist = document.createElement("div");
    tablist.className = "tablist";
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Temas");

    var tabs = panels.map(function (panel, i) {
      var heading = panel.querySelector("h3");
      var tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tab";
      tab.id = "tab-" + i;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "panel-" + i);
      tab.textContent = heading.textContent;
      var num = document.createElement("sup");          // índice tipo "01", "02"
      num.setAttribute("aria-hidden", "true");
      num.textContent = (i + 1 < 10 ? "0" : "") + (i + 1);
      tab.appendChild(num);
      panel.id = "panel-" + i;
      tablist.appendChild(tab);
      return tab;
    });
    topics.insertBefore(tablist, topics.firstChild);

    // Indicador de vidrio que se desliza bajo la pestaña activa
    function moveThumb() {
      var active = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0];
      if (!active) return;
      tablist.style.setProperty("--thumb-x", active.offsetLeft + "px");
      tablist.style.setProperty("--thumb-w", active.offsetWidth + "px");
      tablist.classList.add("has-thumb");
    }
    window.addEventListener("resize", moveThumb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveThumb);

    function select(index, focus) {
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
        if (on) {
          var count = document.querySelector("[data-post-count]");
          if (count) { var n = panels[i].querySelectorAll("li").length; count.textContent = n + (n === 1 ? " publicación" : " publicaciones"); }
        }
        if (on && focus) tab.focus();
      });
      moveThumb();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(i, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); select(next, true); }
      });
    });

    // Pestañas en todos los tamaños (segmento tipo píldora). Sin JS, ambos grupos se ven apilados.
    topics.classList.add("is-tabbed");
    panels.forEach(function (p, i) { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "tab-" + i); });
    select(0, false);
  }

  /* --- Ubicación ---------------------------------------------------------------
     1) Si el entorno bloquea el mapa de Google (política de seguridad), muestra la imagen propia.
     2) Estado "Abierto ahora / Cerrado ahora" con la hora de Bolivia.
     PENDIENTE: HOURS son provisorios (copiados de kabero.org); deben coincidir con la tabla del HTML. */
  var mapEmbed = document.querySelector(".map-embed");
  var mapStatic = document.querySelector(".map-static");
  if (mapEmbed && mapStatic) {
    var mapHit = document.querySelector(".map-hit");
    var useStatic = function () { mapStatic.hidden = false; mapEmbed.remove(); if (mapHit) mapHit.remove(); };
    /* Dentro de otro sitio (p. ej. una vista previa embebida) el visor bloquea
       el mapa de Google sin avisar a esta página: ahí se usa la imagen propia.
       En el dominio real la página no va enmarcada y se ve el mapa interactivo. */
    var framed = false;
    try { framed = window.self !== window.top; } catch (err) { framed = true; }
    if (framed) useStatic();
    document.addEventListener("securitypolicyviolation", function (e) {
      if (/google\./.test(e.blockedURI || "") && mapEmbed.isConnected) useStatic();
    });
  }

  var HOURS = {
    Mon: [["08:00", "16:00"]],
    Tue: [["09:00", "13:00"], ["15:00", "19:00"]],
    Wed: [["08:00", "16:00"]],
    Thu: [["09:00", "13:00"], ["15:00", "19:00"]],
    Fri: [["08:00", "16:00"]],
    Sat: [["09:00", "13:00"]],
    Sun: []
  };
  var statusEl = document.querySelector("[data-open-status]");
  if (statusEl && window.Intl) {
    var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
    var dayRows = document.querySelectorAll(".map-rows > div");
    var order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    var updateStatus = function () {
      var parts = {};
      new Intl.DateTimeFormat("en-US", { timeZone: "America/La_Paz", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false })
        .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var now = (+parts.hour % 24) * 60 + +parts.minute;
      var open = (HOURS[parts.weekday] || []).some(function (r) { return now >= toMin(r[0]) && now < toMin(r[1]); });
      statusEl.textContent = open ? "Abierto ahora" : "Cerrado ahora";
      statusEl.classList.toggle("is-open", open);
      statusEl.hidden = false;
      dayRows.forEach(function (row, i) { row.classList.toggle("is-today", order[i] === parts.weekday); });
    };
    updateStatus();
    setInterval(updateStatus, 60000);
  }

  /* --- Materias: la tarjeta señalada se abre (escritorio ancho) ------------ */
  var areaCards = Array.prototype.slice.call(document.querySelectorAll(".area"));
  if (areaCards.length) {
    var openArea = function (card) {
      areaCards.forEach(function (c) { c.classList.toggle("is-open", c === card); });
    };
    areaCards.forEach(function (card) {
      // pointermove y no mouseenter: al ensancharse una tarjeta las otras se corren bajo
      // el cursor quieto; solo se abre la que el puntero recorre de verdad.
      var timer = null;
      card.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || card.classList.contains("is-open")) return;
        clearTimeout(timer);
        timer = setTimeout(function () { openArea(card); }, 25);
      });
      card.addEventListener("pointerleave", function () { clearTimeout(timer); });
      card.addEventListener("focusin", function () { openArea(card); });
    });
    openArea(areaCards[0]);
  }

  /* --- Fichas de los socios (panel modal) -----------------------------------
     Usa <dialog> nativo: foco atrapado, Escape y devolución del foco.
     Cierre animado; en celular la manija se arrastra hacia abajo para cerrar. */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isPhone = window.matchMedia("(max-width: 47.99em)");

  /* Bloqueo del fondo como en iOS: se fija el body en su posición y al cerrar se
     vuelve exactamente al mismo punto (overflow:hidden en iOS hace saltar la página
     y cambia el alto visible, lo que hacía rebotar la hoja). */
  var lockedY = 0;
  function lockPage() {
    if (document.documentElement.classList.contains("sheet-lock")) return;
    lockedY = window.scrollY;
    document.documentElement.classList.add("sheet-lock");
    var b = document.body.style;
    b.position = "fixed"; b.top = -lockedY + "px"; b.left = "0"; b.right = "0"; b.width = "100%";
  }
  function unlockPage() {
    if (!document.documentElement.classList.contains("sheet-lock")) return;
    var b = document.body.style;
    b.position = ""; b.top = ""; b.left = ""; b.right = ""; b.width = "";
    window.scrollTo({ top: lockedY, behavior: "instant" });
    document.documentElement.classList.remove("sheet-lock");
  }

  function finishClose(sheet) {
    var panel = sheet.querySelector(".sheet-panel");
    sheet.classList.remove("is-closing", "is-expanded", "is-scrolled");
    panel.style.transition = ""; panel.style.transform = ""; panel.style.animation = "";
    if (sheet.open) sheet.close();
  }

  function closeSheet(sheet, fromDrag) {
    if (!sheet.open || sheet.classList.contains("is-closing")) return;
    var panel = sheet.querySelector(".sheet-panel");
    if (reduceMotion.matches) { sheet.classList.add("is-closing"); setTimeout(function () { finishClose(sheet); }, 200); return; }
    if (fromDrag) {
      // Sigue desde donde quedó el dedo hasta salir por abajo
      panel.style.animation = "none";
      panel.style.transition = "transform .35s cubic-bezier(.32, .72, 0, 1)";
      requestAnimationFrame(function () { panel.style.transform = "translateY(100%)"; });
    }
    sheet.classList.add("is-closing");
    setTimeout(function () { finishClose(sheet); }, fromDrag ? 360 : 400);
  }

  document.querySelectorAll("dialog.sheet").forEach(function (sheet) {
    var panel = sheet.querySelector(".sheet-panel");
    sheet.addEventListener("cancel", function (e) { e.preventDefault(); closeSheet(sheet); });
    sheet.addEventListener("close", unlockPage);
    // Respaldo para Safari antiguo: si el modal se desplaza al enfocar un botón, se vuelve a 0
    sheet.addEventListener("scroll", function () { if (sheet.scrollTop) sheet.scrollTop = 0; });
    sheet.querySelectorAll("[data-sheet-close]").forEach(function (el) {
      el.addEventListener("click", function () { closeSheet(sheet); });
    });

    // Celular: al desplazar el contenido hacia arriba, la hoja crece a pantalla completa
    var body = sheet.querySelector(".sheet-body");
    var SNAP = "transform .35s cubic-bezier(.32, .72, 0, 1), max-height .45s cubic-bezier(.32, .72, 0, 1), border-radius .45s cubic-bezier(.32, .72, 0, 1)";
    function expand() { if (isPhone.matches) sheet.classList.add("is-expanded"); }
    // Los controles en vidrio pasan a claro cuando la portada ya quedó atrás
    var cover = sheet.querySelector(".sheet-cover");
    // Solo crece cuando la persona desplaza la ficha, nunca al abrirla
    var userScroll = false;
    ["touchmove", "wheel"].forEach(function (ev) {
      body.addEventListener(ev, function () { userScroll = true; }, { passive: true });
    });
    sheet.addEventListener("close", function () { userScroll = false; });
    body.addEventListener("scroll", function () {
      if (userScroll && body.scrollTop > 8) expand();
      sheet.classList.toggle("is-scrolled", body.scrollTop > cover.offsetHeight - 64);
    }, { passive: true });

    // Arrastrar la manija (celular): abajo cierra, arriba expande
    var grab = sheet.querySelector(".sheet-grab");
    var startY = 0, lastY = 0, lastT = 0, velocity = 0, dragging = false;
    grab.addEventListener("pointerdown", function (e) {
      if (!isPhone.matches) return;
      dragging = true; startY = lastY = e.clientY; lastT = e.timeStamp; velocity = 0;
      panel.style.animation = "none"; panel.style.transition = "none";
      grab.setPointerCapture(e.pointerId);
    });
    grab.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dy = Math.max(0, e.clientY - startY);
      var dt = Math.max(1, e.timeStamp - lastT);
      velocity = (e.clientY - lastY) / dt; lastY = e.clientY; lastT = e.timeStamp;
      if (e.clientY - startY < -40) {           // arrastre hacia arriba: crece y termina el gesto
        dragging = false; panel.style.transition = SNAP; panel.style.transform = ""; expand(); return;
      }
      panel.style.transform = "translateY(" + dy + "px)";
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      var dy = Math.max(0, lastY - startY);
      if (dy > panel.offsetHeight * 0.25 || velocity > 0.5) { closeSheet(sheet, true); return; }
      panel.style.transition = SNAP;
      panel.style.transform = "";
    }
    grab.addEventListener("pointerup", endDrag);
    grab.addEventListener("pointercancel", endDrag);
  });

  // Toda la tarjeta del socio abre su ficha (el botón flecha sigue siendo el control accesible)
  document.querySelectorAll(".partner").forEach(function (card) {
    var btn = card.querySelector(".partner-open");
    if (!btn) return;
    card.addEventListener("click", function (e) {
      if (e.target.closest(".partner-open")) return;
      if (window.getSelection && String(window.getSelection())) return;   // no abrir al seleccionar texto
      btn.click();
    });
  });

  document.querySelectorAll("[data-sheet]").forEach(function (btn) {
    var sheet = document.getElementById(btn.getAttribute("data-sheet"));
    if (!sheet || typeof sheet.showModal !== "function") return;
    btn.setAttribute("aria-controls", sheet.id);
    btn.addEventListener("click", function () {
      sheet.classList.remove("is-closing");
      lockPage();
      sheet.querySelector(".sheet-body").scrollTop = 0;
      sheet.showModal();
      sheet.querySelector(".sheet-close").focus({ preventScroll: true });
    });
  });

  /* ---- Por qué elegirnos (táctil): resalta el número más cercano al centro de la pantalla */
  (function () {
    var steps = document.querySelector(".steps");
    if (!steps || window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var items = Array.prototype.slice.call(steps.querySelectorAll(".step"));
    steps.classList.add("is-scrollspy");
    var ticking = false, current = null;
    function update() {
      ticking = false;
      var mid = window.innerHeight / 2, best = items[0], bestD = Infinity;
      items.forEach(function (el) {
        var r = el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestD - 1) { bestD = d; best = el; }
      });
      if (best !== current) {
        if (current) current.classList.remove("is-active");
        best.classList.add("is-active"); current = best;
      }
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  /* ---- Sobre nosotros: las cifras cuentan desde 0 al aparecer ------------------ */
  (function () {
    var box = document.querySelector(".about-stats");
    var counts = box ? box.querySelectorAll(".count[data-count]") : [];
    if (!counts.length || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    counts.forEach(function (el) { el.style.minWidth = el.dataset.count.length + "ch"; el.textContent = "0"; });
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var start = null, DUR = 1400;
      function frame(t) {
        if (start === null) start = t;
        var k = Math.min(1, (t - start) / DUR), e = 1 - Math.pow(1 - k, 3);
        counts.forEach(function (el) { el.textContent = Math.round(e * Number(el.dataset.count)); });
        if (k < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, { threshold: .5 });
    io.observe(box);
  })();

})();
