// Año del pie de página
document.getElementById("year").textContent = new Date().getFullYear();

// Borde del encabezado al hacer scroll
const header = document.querySelector(".header");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 10);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Menú móvil
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("menu");
const setMenu = (open) => {
  menu.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
};
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
// Se cierra con Esc o al tocar fuera del menú
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
});
document.addEventListener("click", (e) => {
  if (menu.classList.contains("open") && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
});

// Aparición al hacer scroll
const items = document.querySelectorAll(".reveal, .tile");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 80}ms`;
    io.observe(el);
  });
} else {
  items.forEach((el) => el.classList.add("visible"));
}

// Comparador "cada sol" de la tarjeta 01 (cifras 2025, estados financieros auditados SMV)
const cos = document.querySelector("[data-cos]");
if (cos) {
  const empresas = [
    { desc: "Consumo masivo: aceites, fideos, harinas y detergentes.", ventas: 11764, cts: 3.9 },
    { desc: "Cervecera líder del Perú, parte del grupo AB InBev.", ventas: 7937, cts: 39.8 },
    { desc: "Lácteos: leche evaporada, yogures y quesos.", ventas: 6088, cts: 5.0 },
  ];
  const maxVentas = Math.max(...empresas.map((e) => e.ventas));
  const tabs = [...cos.querySelectorAll("[data-emp]")];
  const $ = (s) => cos.querySelector(s);
  const panel = $("[role=tabpanel]");
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0, timer = null, detenido = false, descTimer = null;

  // Cuenta desde la cifra que se ve en pantalla; si había otra animación, la cancela
  const contar = (el, hasta, dec) => {
    const fmt = (n) => {
      const [ent, frac] = n.toFixed(dec).split(".");
      return ent.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? "," + frac : "");
    };
    cancelAnimationFrame(el._raf);
    const desde = el._valor ?? Number(el.textContent.replace(/\s/g, "").replace(",", "."));
    if (quieto) { el._valor = hasta; el.textContent = fmt(hasta); return; }
    const t0 = performance.now(), dur = 700;
    const paso = (t) => {
      // k entre 0 y 1: el primer cuadro puede llegar con una hora anterior a t0 y daría cifras absurdas
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      el._valor = desde + (hasta - desde) * e;
      el.textContent = fmt(el._valor);
      if (k < 1) el._raf = requestAnimationFrame(paso);
    };
    el._raf = requestAnimationFrame(paso);
  };

  const mostrar = (i) => {
    const b = empresas[i];
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", tabs[i].id);
    const desc = $("[data-desc]");
    desc.classList.add("cambia");
    clearTimeout(descTimer);
    descTimer = setTimeout(() => { desc.textContent = b.desc; desc.classList.remove("cambia"); }, 200);
    $("[data-bar-ventas]").style.width = (b.ventas / maxVentas) * 100 + "%";
    $("[data-bar-cts]").style.width = b.cts + "%";
    contar($("[data-ventas]"), b.ventas, 0);
    contar($("[data-cts]"), b.cts, 1);
    actual = i;
  };

  // Cambia solo cada 3,5 s; se pausa con el mouse encima y se detiene del todo si el visitante elige
  const auto = () => {
    if (!quieto && !detenido && !timer) timer = setInterval(() => mostrar((actual + 1) % empresas.length), 3500);
  };
  const parar = () => { clearInterval(timer); timer = null; };
  const elegir = (i) => {
    detenido = true;
    parar();
    panel.setAttribute("aria-live", "polite"); // solo se anuncia lo que el visitante eligió
    mostrar(i);
  };
  tabs.forEach((t, i) => t.addEventListener("click", () => elegir(i)));
  // Flechas, Inicio y Fin para moverse entre pestañas
  $("[role=tablist]").addEventListener("keydown", (e) => {
    const n = tabs.length;
    const destino = { ArrowRight: (actual + 1) % n, ArrowLeft: (actual - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    elegir(destino);
    tabs[destino].focus();
  });
  cos.addEventListener("pointerenter", parar);
  cos.addEventListener("pointerleave", auto);
  cos.addEventListener("focusin", parar);
  cos.addEventListener("focusout", auto);
  auto();
}

// Línea de tiempo de la tarjeta 02 (datos: INEI y BCRP, ver proyecto "Línea de tiempo economía Perú")
const tl = document.querySelector("[data-tl]");
if (tl) {
  // Horas de trabajo con sueldo mínimo para comprar la canasta (2006 y 2018 sin dato; 2026 = ene-may)
  const horas = {1991: 91.3, 1992: 85.2, 1993: 130.4, 1994: 96.4, 1995: 93.1, 1996: 90.0, 1997: 48.9, 1998: 43.4,
    1999: 42.5, 2000: 38.3, 2001: 38.9, 2002: 36.7, 2003: 38.0, 2004: 38.8, 2005: 37.9, 2007: 34.7, 2008: 35.4,
    2009: 34.6, 2010: 35.0, 2011: 33.0, 2012: 29.7, 2013: 28.9, 2014: 29.8, 2015: 29.8, 2016: 28.3, 2017: 28.4,
    2019: 25.1, 2020: 25.2, 2021: 29.3, 2022: 32.7, 2023: 32.8, 2024: 32.3, 2025: 29.1, 2026: 29.1};
  const eventos = [
    [1990, "Fujishock", "Inflación del año: 7 650 %. Aún se usaban intis"],
    [1991, "Nace el nuevo sol", "1 sol = 1 millón de intis"],
    [1992, "Tarata y captura de Guzmán", null],
    [1997, "El Niño y crisis asiática", null],
    [2003, "Década de crecimiento", null],
    [2008, "Crisis financiera mundial", null],
    [2017, "Niño costero", null],
    [2020, "COVID-19 y cuarentena", null],
    [2022, "Guerra Rusia-Ucrania", "Inflación del año: 8,5 %"],
    [2023, "Ciclón Yaku y Niño costero", null],
    [2026, "El Niño 2026", "Enero a mayo"],
  ];
  const NS = "http://www.w3.org/2000/svg";
  const svg = tl.querySelector("[data-tl-svg]");
  const x = (a) => 24 + ((a - 1990) / 36) * 552;
  const y = (h) => 188 - (h / 135) * 170;
  const coma = (n) => n.toFixed(1).replace(".", ",");
  const el = (tag, attrs, padre = svg) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    padre.appendChild(e);
    return e;
  };
  // Tramos de la línea (se corta donde no hay dato)
  const anios = Object.keys(horas).map(Number);
  const tramos = [[]];
  anios.forEach((a, i) => {
    if (i && a - anios[i - 1] > 1) tramos.push([]);
    tramos[tramos.length - 1].push([x(a), y(horas[a])]);
  });
  tramos.forEach((t) => {
    const d = t.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join("");
    el("path", { class: "tl-area", d: `${d}L${t[t.length - 1][0].toFixed(1)},188L${t[0][0].toFixed(1)},188Z` });
    el("path", { class: "tl-linea", d });
  });
  [1990, 2000, 2010, 2020].forEach((a) => {
    el("text", { class: "tl-eje", x: x(a), y: 212 }).textContent = a;
  });
  const lectura = tl.querySelector(".tl-lectura");
  const puntos = eventos.map(([anio, titulo, nota], i) => {
    const h = horas[anio];
    const py = h ? y(h) : y(130);
    const g = el("g", { class: "tl-punto", tabindex: "0", role: "button", "aria-label": `${anio}: ${titulo}` });
    el("line", { class: "tl-guia", x1: x(anio), x2: x(anio), y1: py, y2: 188 }, g);
    el("circle", { class: "tl-toque", cx: x(anio), cy: py, r: 16 }, g);
    el("circle", { cx: x(anio), cy: py, r: 6 }, g);
    const dato = h ? `La canasta costaba ${coma(h)} horas de trabajo${nota ? " · " + nota : ""}` : nota;
    const elegir = () => mostrar(i, true);
    g.addEventListener("pointerenter", elegir);
    g.addEventListener("click", elegir);
    g.addEventListener("focus", elegir);
    return { g, anio, titulo, dato };
  });
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = -1, timer = null, detenido = false, cambioTimer = null;
  const pintar = (p) => {
    tl.querySelector("[data-tl-anio]").textContent = p.anio;
    tl.querySelector("[data-tl-evento]").textContent = p.titulo;
    tl.querySelector("[data-tl-dato]").textContent = p.dato;
  };
  const parar = () => { clearInterval(timer); timer = null; };
  const auto = () => {
    if (!quieto && !detenido && !timer) timer = setInterval(() => mostrar((actual + 1) % puntos.length), 3000);
  };
  function mostrar(i, manual) {
    if (manual) {
      detenido = true;
      parar();
      lectura.setAttribute("aria-live", "polite"); // solo se anuncia lo que el visitante eligió
    }
    if (i === actual) return;
    puntos.forEach((p, k) => p.g.classList.toggle("activo", k === i));
    actual = i;
    if (quieto) return pintar(puntos[i]);
    lectura.classList.add("cambia");
    clearTimeout(cambioTimer);
    cambioTimer = setTimeout(() => { pintar(puntos[i]); lectura.classList.remove("cambia"); }, 200);
  }
  mostrar(7);
  // Se pausa con el mouse encima; se detiene del todo si el visitante elige un punto
  tl.addEventListener("pointerenter", parar);
  tl.addEventListener("pointerleave", auto);
  tl.addEventListener("focusin", parar);
  tl.addEventListener("focusout", auto);
  auto();
}

// Ventana del tablero (el iframe carga solo al abrirla)
document.querySelectorAll("[data-open]").forEach((btn) => {
  const dlg = document.getElementById(btn.dataset.open);
  if (!dlg) return;
  const frame = dlg.querySelector("iframe[data-src]");
  const cargar = () => {
    if (!frame || frame.src) return;
    frame.addEventListener("load", () => dlg.querySelector(".modal-frame").classList.add("listo"), { once: true });
    frame.src = frame.dataset.src;
  };
  // Empieza a cargar un momento antes del clic, solo si el mouse o el dedo llega al botón
  btn.addEventListener("pointerenter", cargar, { once: true });
  btn.addEventListener("touchstart", cargar, { once: true, passive: true });
  btn.addEventListener("focus", cargar, { once: true });
  // En computadora (con mouse y sin "ahorro de datos") carga en silencio cuando el visitante
  // se queda 1,5 s frente a la tarjeta: al hacer clic, el tablero ya suele estar listo
  const red = navigator.connection || {};
  const conMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (conMouse && !red.saveData && !/2g/.test(red.effectiveType || "") && "IntersectionObserver" in window) {
    let espera = null;
    const vigia = new IntersectionObserver(([e]) => {
      clearTimeout(espera);
      if (e.isIntersecting) espera = setTimeout(() => { cargar(); vigia.disconnect(); }, 1500);
    }, { threshold: 0.4 });
    vigia.observe(btn.closest(".tile") || btn);
  }
  btn.addEventListener("click", () => {
    cargar();
    dlg.showModal();
  });
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
});

// Copiar correo
const copyBtn = document.querySelector("[data-copy]");
if (copyBtn) {
  const label = copyBtn.querySelector("[data-copy-label]");
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      label.textContent = "¡Copiado!";
    } catch {
      label.textContent = copyBtn.dataset.copy;
    }
    setTimeout(() => (label.textContent = "Copiar correo"), 2000);
  });
}

// Menú: marca la sección donde está el visitante
addEventListener("load",()=>{const L=[...document.querySelectorAll(".nav .fx:not(.logo)")];const f=()=>{let a="";document.querySelectorAll("section[id]").forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)a=s.id});L.forEach(l=>l.classList.toggle("activo",l.hash==="#"+a))};addEventListener("scroll",f,{passive:true});f()})
