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

// Carrusel: avanza solo cada "pasoMs" mientras la caja está a la vista.
// Se pausa con el mouse o el teclado encima y sigue al salir (también después de elegir algo a mano).
// Avanza aunque el sistema tenga las animaciones apagadas: en ese caso los cambios son sin animación.
function carrusel(caja, pasoMs, avanzar, alCambiar = () => {}) {
  let timer = null, encima = false, visible = !("IntersectionObserver" in window);
  const parar = () => { clearInterval(timer); timer = null; alCambiar(false); };
  const seguir = () => {
    if (timer || encima || !visible) return;
    timer = setInterval(avanzar, pasoMs);
    alCambiar(true);
  };
  if (!visible) {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      visible ? seguir() : parar();
    }, { threshold: 0.3 }).observe(caja);
  }
  const entrar = () => { encima = true; parar(); };
  const salir = () => { encima = false; seguir(); };
  caja.addEventListener("pointerenter", entrar);
  caja.addEventListener("pointerleave", salir);
  caja.addEventListener("focusin", entrar);
  caja.addEventListener("focusout", salir);
  seguir();
}

// Cuadro de la tarjeta 01: recorre 2021–2025 solo (cifras de la SMV, proyecto "Análisis financiero consumo masivo")
const emp = document.querySelector("[data-emp]");
if (emp) {
  // [ventas en S/ millones, utilidad neta en S/ millones, céntimos ganados por cada sol vendido]
  const datos = {
    2021: { Alicorp: [12228, -28, -0.2], Backus: [5885, 1709, 29.0], Gloria: [5010, 239, 4.8] },
    2022: { Alicorp: [15406, 533, 3.5], Backus: [6743, 1847, 27.4], Gloria: [5234, 226, 4.3] },
    2023: { Alicorp: [13656, 196, 1.4], Backus: [7394, 2102, 28.4], Gloria: [5362, 195, 3.6] },
    2024: { Alicorp: [10598, 350, 3.3], Backus: [7555, 2205, 29.2], Gloria: [5554, 274, 4.9] },
    2025: { Alicorp: [11764, 459, 3.9], Backus: [7937, 3159, 39.8], Gloria: [6088, 306, 5.0] },
  };
  const anios = Object.keys(datos).map(Number);
  const maxVentas = 15406; // mayor venta de los 5 años: las barras muestran si crecen o caen
  const maxCts = 39.8;
  const PASO = 5000; // cada 5 segundos cambia de año
  const botones = [...emp.querySelectorAll("[data-anio]")];
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 2025;

  const fmt = (n, dec) => {
    const [ent, frac] = Math.abs(n).toFixed(dec).split(".");
    return (n < 0 ? "−" : "") + ent.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? "," + frac : "");
  };
  // Cuenta desde la cifra que se ve hasta la nueva
  const contar = (el, hasta, dec, sufijo = "") => {
    cancelAnimationFrame(el._raf);
    clearTimeout(el._fin);
    const desde = el._valor ?? hasta;
    if (quieto || desde === hasta) { el._valor = hasta; el.textContent = fmt(hasta, dec) + sufijo; return; }
    const t0 = performance.now(), dur = 800;
    const paso = (t) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
      el._valor = desde + (hasta - desde) * e;
      el.textContent = fmt(el._valor, dec) + sufijo;
      if (k < 1) el._raf = requestAnimationFrame(paso);
    };
    el._raf = requestAnimationFrame(paso);
    // Seguro: si el navegador no dibuja cuadros (pestaña en segundo plano), igual llega a la cifra final
    el._fin = setTimeout(() => {
      cancelAnimationFrame(el._raf);
      el._valor = hasta;
      el.textContent = fmt(hasta, dec) + sufijo;
    }, dur + 150);
  };

  const mostrar = (anio) => {
    const d = datos[anio];
    const mejor = Object.keys(d).reduce((a, b) => (d[a][2] >= d[b][2] ? a : b));
    botones.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.anio) === anio)));
    emp.querySelectorAll(".fila[data-empresa]").forEach((fila) => {
      const [ventas, , cts] = d[fila.dataset.empresa];
      const barra = fila.querySelector("[data-barra]");
      const cifra = fila.querySelector("[data-cifra]");
      if (barra.dataset.barra === "ventas") {
        barra.style.width = (ventas / maxVentas) * 100 + "%";
        contar(cifra, ventas, 0);
      } else {
        barra.style.width = cts < 0 ? "3%" : (cts / maxCts) * 100 + "%";
        barra.classList.toggle("neg", cts < 0);
        fila.classList.toggle("top", fila.dataset.empresa === mejor);
        contar(cifra, cts, 1);
      }
    });
    emp.querySelectorAll(".kpis [data-empresa]").forEach((k) => {
      const gano = d[k.dataset.empresa][1];
      contar(k.querySelector("[data-cifra]"), Math.abs(gano), 0, " M");
      k.querySelector("[data-verbo]").textContent = gano < 0 ? "perdió" : "ganó";
      k.classList.toggle("perdida", gano < 0);
    });
    actual = anio;
  };

  // La barrita verde del año elegido avanza mientras espera el siguiente
  const marcarAvance = (andando) => {
    botones.forEach((b) => b.classList.remove("corre"));
    if (!andando) return;
    const b = botones.find((x) => Number(x.dataset.anio) === actual);
    void b.offsetWidth; // reinicia la animación
    b.classList.add("corre");
  };
  emp.style.setProperty("--paso", PASO + "ms");
  carrusel(emp, PASO, () => {
    mostrar(anios[(anios.indexOf(actual) + 1) % anios.length]);
    marcarAvance(true);
  }, marcarAvance);
  // Al tocar un año se muestra ese año; al sacar el mouse sigue avanzando desde ahí
  botones.forEach((b) => b.addEventListener("click", () => mostrar(Number(b.dataset.anio))));
}

// Cuadro de la tarjeta 03: alterna región, mes y El Niño (datos: MIDAGRI - SIEA, anuarios 2019-2023,
// ver proyecto "Mango de Piura"). Cada fila: [nombre, valor para la barra, texto, en rojo]
const mango = document.querySelector("[data-mango]");
if (mango) {
  const vistas = {
    region: {
      titulo: "Producción 2019-2023 por región (% del Perú)",
      filas: [["Piura", 69.6, "69,6 %"], ["Lambayeque", 12.6, "12,6 %"], ["Áncash", 8.0, "8,0 %"],
        ["Cajamarca", 2.3, "2,3 %"], ["Ica", 1.6, "1,6 %"]],
    },
    mes: {
      titulo: "Piura: % de la cosecha de cada mes (2019-2023)",
      filas: [["Enero", 46.0, "46 %"], ["Diciembre", 27.6, "28 %"], ["Febrero", 13.2, "13 %"],
        ["Noviembre", 6.2, "6 %"], ["Octubre", 3.1, "3 %"]],
    },
    nino: {
      titulo: "Piura: cosecha de octubre a diciembre (miles de t)",
      filas: [["2019", 136.9, "137"], ["2020", 113.5, "114"], ["2021", 144.3, "144"], ["2022", 163.2, "163"],
        ["2023 · El Niño", 36.3, "36", true]],
    },
  };
  const orden = Object.keys(vistas);
  const PASO = 5000;
  const botones = [...mango.querySelectorAll("[data-vista]")];
  const filas = [...mango.querySelectorAll(".fila")];
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = "region";

  const pintar = (nombre) => {
    const v = vistas[nombre];
    const max = Math.max(...v.filas.map((f) => f[1]));
    mango.querySelector("[data-mango-titulo]").textContent = v.titulo;
    filas.forEach((fila, i) => {
      const [etq, valor, texto, rojo] = v.filas[i];
      const barra = fila.querySelector(".barra i");
      fila.querySelector("[data-mango-nombre]").textContent = etq;
      fila.querySelector("[data-mango-cifra]").textContent = texto;
      barra.style.width = Math.max(2, (valor / max) * 100) + "%";
      barra.classList.toggle("rojo", Boolean(rojo));
    });
  };
  const mostrar = (nombre) => {
    if (nombre === actual) return;
    actual = nombre;
    botones.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vista === nombre)));
    if (quieto) { pintar(nombre); return; }
    mango.classList.add("cambia");             // los nombres se apagan un momento mientras cambian
    setTimeout(() => { pintar(nombre); mango.classList.remove("cambia"); }, 250);
  };
  const marcarAvance = (andando) => {
    botones.forEach((b) => b.classList.remove("corre"));
    if (!andando) return;
    const b = botones.find((x) => x.dataset.vista === actual);
    void b.offsetWidth;
    b.classList.add("corre");
  };
  mango.style.setProperty("--paso", PASO + "ms");
  carrusel(mango, PASO, () => {
    mostrar(orden[(orden.indexOf(actual) + 1) % orden.length]);
    marcarAvance(true);
  }, marcarAvance);
  botones.forEach((b) => b.addEventListener("click", () => mostrar(b.dataset.vista)));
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
  let actual = -1, cambioTimer = null;
  const pintar = (p) => {
    tl.querySelector("[data-tl-anio]").textContent = p.anio;
    tl.querySelector("[data-tl-evento]").textContent = p.titulo;
    tl.querySelector("[data-tl-dato]").textContent = p.dato;
  };
  function mostrar(i, manual) {
    if (manual) lectura.setAttribute("aria-live", "polite"); // solo se anuncia lo que el visitante eligió
    if (i === actual) return;
    puntos.forEach((p, k) => p.g.classList.toggle("activo", k === i));
    actual = i;
    if (quieto) return pintar(puntos[i]);
    lectura.classList.add("cambia");
    clearTimeout(cambioTimer);
    cambioTimer = setTimeout(() => { pintar(puntos[i]); lectura.classList.remove("cambia"); }, 200);
  }
  mostrar(7);
  carrusel(tl, 3000, () => mostrar((actual + 1) % puntos.length));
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
  // Si el tablero no cargó (red lenta o una extensión que lo bloquea), se vuelve a pedir
  const recargar = dlg.querySelector("[data-recargar]");
  if (recargar && frame) {
    recargar.addEventListener("click", () => {
      const caja = dlg.querySelector(".modal-frame");
      caja.classList.remove("listo");
      frame.addEventListener("load", () => caja.classList.add("listo"), { once: true });
      frame.removeAttribute("src");
      setTimeout(() => { frame.src = frame.dataset.src; }, 50);
    });
  }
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
window.addEventListener("load", () => {
  const enlaces = [...document.querySelectorAll(".nav .fx:not(.logo)")];
  const secciones = document.querySelectorAll("section[id]");
  const marcar = () => {
    let actual = "";
    secciones.forEach((s) => {
      if (s.getBoundingClientRect().top < window.innerHeight * 0.4) actual = s.id;
    });
    enlaces.forEach((l) => l.classList.toggle("activo", l.hash === "#" + actual));
  };
  window.addEventListener("scroll", marcar, { passive: true });
  marcar();
});
