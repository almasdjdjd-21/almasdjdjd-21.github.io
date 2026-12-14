document.documentElement.classList.add("js");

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
  const maxVentas = 11764;
  const tabs = cos.querySelectorAll("[data-emp]");
  const $ = (s) => cos.querySelector(s);
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0, timer = null;

  const contar = (el, desde, hasta, dec) => {
    const fmt = (n) => {
      const [ent, frac] = n.toFixed(dec).split(".");
      return ent.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? "," + frac : "");
    };
    if (quieto) { el.textContent = fmt(hasta); return; }
    const t0 = performance.now(), dur = 700;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(desde + (hasta - desde) * e);
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

  const mostrar = (i) => {
    const a = empresas[actual], b = empresas[i];
    tabs.forEach((t, j) => t.setAttribute("aria-selected", String(j === i)));
    const desc = $("[data-desc]");
    desc.classList.add("cambia");
    setTimeout(() => { desc.textContent = b.desc; desc.classList.remove("cambia"); }, 200);
    $("[data-bar-ventas]").style.width = (b.ventas / maxVentas) * 100 + "%";
    $("[data-bar-cts]").style.width = b.cts + "%";
    contar($("[data-ventas]"), a.ventas, b.ventas, 0);
    contar($("[data-cts]"), a.cts, b.cts, 1);
    actual = i;
  };

  const auto = () => { if (!quieto) timer = setInterval(() => mostrar((actual + 1) % empresas.length), 3500); };
  const parar = () => { clearInterval(timer); timer = null; };
  tabs.forEach((t, i) => t.addEventListener("click", () => { parar(); mostrar(i); }));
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
  // Empieza a cargar antes del clic: al pasar el mouse o tocar la tarjeta
  const tarjeta = btn.closest(".tile") || btn;
  tarjeta.addEventListener("pointerenter", cargar, { once: true });
  tarjeta.addEventListener("touchstart", cargar, { once: true, passive: true });
  btn.addEventListener("focus", cargar, { once: true });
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
