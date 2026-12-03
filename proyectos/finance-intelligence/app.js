// Finance Intelligence — página del caso (paso 10).
// Sin librerías: los gráficos se dibujan en SVG con los datos de data/datos.js.

const D = window.DATOS;
const $ = (s) => document.querySelector(s);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];

const soles = (x) => (x == null ? "—" : (x < 0 ? "−" : "") + "S/ " + Math.abs(Math.round(x)).toLocaleString("es-PE"));
const corto = (x) => {
  const a = Math.abs(x), s = x < 0 ? "−" : "";
  if (a >= 1e6) return s + (a / 1e6).toLocaleString("es-PE", { maximumFractionDigits: 1 }) + " M";
  if (a >= 1e3) return s + Math.round(a / 1e3).toLocaleString("es-PE") + " mil";
  return s + Math.round(a).toLocaleString("es-PE");
};
const pct = (x, d = 1) => (x * 100).toLocaleString("es-PE", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%";
const num = (x, d = 2) => x.toLocaleString("es-PE", { minimumFractionDigits: d, maximumFractionDigits: d });
const nombreMes = (iso) => MESES[Number(iso.slice(5, 7)) - 1] + "-" + iso.slice(2, 4);

// ---------------------------------------------------------------- tooltip
const tip = $("#tooltip");
function mostrarTip(ev, html) {
  tip.innerHTML = html;
  tip.hidden = false;
  const x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 10);
  const y = Math.min(ev.clientY + 14, window.innerHeight - tip.offsetHeight - 10);
  tip.style.left = x + "px";
  tip.style.top = y + "px";
}
const ocultarTip = () => (tip.hidden = true);
const filaTip = (nombre, valor, color) =>
  `<div class="fila"><span>${color ? `<i style="background:${color}"></i>` : ""}${nombre}</span><span>${valor}</span></div>`;

// ---------------------------------------------------------------- utilidades SVG
function escala(min, max, alto, arriba) {
  const rango = max - min || 1, bruto = rango / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const paso = [1, 2, 2.5, 5, 10].map((p) => p * mag).find((p) => p >= bruto);
  const lo = Math.floor(min / paso) * paso, hi = Math.ceil(max / paso) * paso;
  const y = (v) => arriba + alto - ((v - lo) / (hi - lo)) * alto;
  const ticks = [];
  for (let t = lo; t <= hi + paso / 2; t += paso) ticks.push(Math.round(t * 1e6) / 1e6);
  return { y, ticks, lo, hi };
}
function svg(w, h) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  return s;
}
function el(tag, attrs, padre, texto) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (texto != null) e.textContent = texto;
  if (padre) padre.appendChild(e);
  return e;
}
function rejilla(s, esc, x1, x2, fmt) {
  esc.ticks.forEach((t) => {
    el("line", { x1, x2, y1: esc.y(t), y2: esc.y(t), stroke: css("--rejilla") }, s);
    el("text", { x: x1 - 8, y: esc.y(t) + 4, "text-anchor": "end" }, s, fmt(t));
  });
}
// barra vertical con esquinas redondeadas solo en el extremo de datos
function barraV(s, x, y0, y1, ancho, color) {
  const r = Math.min(4, ancho / 2, Math.abs(y0 - y1));
  if (y1 <= y0) {
    el("path", { d: `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + ancho - r} Q${x + ancho},${y1} ${x + ancho},${y1 + r} V${y0} Z`, fill: color }, s);
  } else {
    el("path", { d: `M${x},${y0} V${y1 - r} Q${x},${y1} ${x + r},${y1} H${x + ancho - r} Q${x + ancho},${y1} ${x + ancho},${y1 - r} V${y0} Z`, fill: color }, s);
  }
}
function leyenda(items) {
  const d = document.createElement("div");
  d.className = "leyenda";
  items.forEach((it) => {
    const sp = document.createElement("span");
    if (it.linea) sp.className = "linea";
    sp.style.setProperty("--c", it.color);
    sp.textContent = it.nombre;
    d.appendChild(sp);
  });
  return d;
}
const etiquetaX = (cats, i) => (cats.length > 12 ? (i % 2 === 0 ? cats[i] : "") : cats[i]);

// ---------------------------------------------------------------- barras apiladas + línea de presupuesto
function barrasApiladas(cont, cats, series, linea) {
  const W = 1000, H = 330, m = { t: 10, r: 10, b: 30, l: 64 };
  const tot = cats.map((_, i) => series.reduce((a, s) => a + (s.datos[i] || 0), 0));
  const esc = escala(0, Math.max(...tot, ...linea.datos.filter((x) => x != null)), H - m.t - m.b, m.t);
  const s = svg(W, H);
  rejilla(s, esc, m.l, W - m.r, corto);
  const banda = (W - m.l - m.r) / cats.length, ancho = Math.min(banda * 0.64, 44);
  cats.forEach((c, i) => {
    const x = m.l + banda * i + (banda - ancho) / 2;
    let acum = 0;
    const visibles = series.filter((se) => (se.datos[i] || 0) > 0);
    visibles.forEach((se, k) => {
      const v = se.datos[i];
      const y0 = esc.y(acum), y1 = esc.y(acum + v) + (k < visibles.length - 1 ? 1 : 0);
      if (k === visibles.length - 1) barraV(s, x, y0 - (k ? 1 : 0), y1, ancho, se.color);
      else el("rect", { x, y: y1 + 1, width: ancho, height: Math.max(0, y0 - y1 - 1 - (k ? 1 : 0)), fill: se.color }, s);
      acum += v;
    });
    el("text", { x: x + ancho / 2, y: H - 10, "text-anchor": "middle" }, s, etiquetaX(cats, i));
    const zona = el("rect", { x: m.l + banda * i, y: m.t, width: banda, height: H - m.t - m.b, fill: "transparent" }, s);
    zona.addEventListener("mousemove", (ev) => {
      let h = `<b>${c}</b>`;
      series.forEach((se) => (h += filaTip(se.nombre, soles(se.datos[i]), se.color)));
      h += filaTip("<b>Total</b>", `<b>${soles(tot[i])}</b>`);
      if (linea.datos[i] != null) h += filaTip(linea.nombre, soles(linea.datos[i]));
      mostrarTip(ev, h);
    });
    zona.addEventListener("mouseleave", ocultarTip);
  });
  const pts = linea.datos.map((v, i) => (v == null ? null : `${m.l + banda * i + banda / 2},${esc.y(v)}`)).filter(Boolean);
  if (pts.length) el("polyline", { points: pts.join(" "), fill: "none", stroke: css("--referencia"), "stroke-width": 2, "stroke-dasharray": "5 4", "pointer-events": "none" }, s);
  el("line", { x1: m.l, x2: W - m.r, y1: esc.y(0), y2: esc.y(0), stroke: css("--eje") }, s);
  const ley = series.map((se) => ({ nombre: se.nombre, color: se.color }));
  if (pts.length) ley.push({ nombre: linea.nombre, color: css("--referencia"), linea: true });
  cont.replaceChildren(leyenda(ley), s);
}

// ---------------------------------------------------------------- barras con signo
function barrasSigno(cont, cats, datos, nombre) {
  const W = 560, H = 280, m = { t: 10, r: 8, b: 30, l: 60 };
  const esc = escala(Math.min(0, ...datos), Math.max(0, ...datos), H - m.t - m.b, m.t);
  const s = svg(W, H);
  rejilla(s, esc, m.l, W - m.r, corto);
  const banda = (W - m.l - m.r) / cats.length, ancho = Math.max(4, banda - 4);
  datos.forEach((v, i) => {
    const x = m.l + banda * i + (banda - ancho) / 2;
    barraV(s, x, esc.y(0), esc.y(v), ancho, v >= 0 ? css("--serie-1") : css("--critico"));
    if (i % 3 === 0) el("text", { x: x + ancho / 2, y: H - 10, "text-anchor": "middle" }, s, cats[i]);
    const zona = el("rect", { x: m.l + banda * i, y: m.t, width: banda, height: H - m.t - m.b, fill: "transparent" }, s);
    zona.addEventListener("mousemove", (ev) => mostrarTip(ev, `<b>${cats[i]}</b>` + filaTip(nombre, soles(v))));
    zona.addEventListener("mouseleave", ocultarTip);
  });
  el("line", { x1: m.l, x2: W - m.r, y1: esc.y(0), y2: esc.y(0), stroke: css("--eje") }, s);
  cont.replaceChildren(s);
}

// ---------------------------------------------------------------- líneas con cursor vertical
function lineas(cont, cats, series, opts = {}) {
  const W = opts.ancho || 1000, H = opts.alto || 300, m = { t: 10, r: 12, b: 30, l: opts.izq || 64 };
  const fmt = opts.fmt || corto, fmtTip = opts.fmtTip || soles;
  const todos = series.flatMap((se) => se.datos).concat((opts.refs || []).map((r) => r.valor));
  const esc = escala(Math.min(opts.desdeCero ? 0 : Infinity, ...todos), Math.max(...todos), H - m.t - m.b, m.t);
  const s = svg(W, H);
  rejilla(s, esc, m.l, W - m.r, fmt);
  const paso = (W - m.l - m.r) / Math.max(1, cats.length - 1);
  const x = (i) => m.l + paso * i;
  if (esc.lo < 0) el("line", { x1: m.l, x2: W - m.r, y1: esc.y(0), y2: esc.y(0), stroke: css("--eje") }, s);
  (opts.refs || []).forEach((r) => {
    el("line", { x1: m.l, x2: W - m.r, y1: esc.y(r.valor), y2: esc.y(r.valor), stroke: css("--referencia"), "stroke-width": 2, "stroke-dasharray": "5 4" }, s);
  });
  series.forEach((se) => {
    el("polyline", { points: se.datos.map((v, i) => `${x(i)},${esc.y(v)}`).join(" "), fill: "none", stroke: se.color, "stroke-width": 2, "stroke-linejoin": "round" }, s);
  });
  cats.forEach((c, i) => {
    const t = opts.cadaN ? (i % opts.cadaN === 0 ? c : "") : etiquetaX(cats, i);
    if (t) el("text", { x: x(i), y: H - 10, "text-anchor": "middle" }, s, t);
  });
  const guia = el("line", { y1: m.t, y2: H - m.b, stroke: css("--eje"), visibility: "hidden" }, s);
  const puntos = series.map((se) => el("circle", { r: 4.5, fill: se.color, stroke: css("--superficie"), "stroke-width": 2, visibility: "hidden" }, s));
  const zona = el("rect", { x: m.l - paso / 2, y: m.t, width: W - m.l - m.r + paso, height: H - m.t - m.b, fill: "transparent" }, s);
  zona.addEventListener("mousemove", (ev) => {
    const caja = s.getBoundingClientRect();
    const px = ((ev.clientX - caja.left) / caja.width) * W;
    const i = Math.max(0, Math.min(cats.length - 1, Math.round((px - m.l) / paso)));
    guia.setAttribute("x1", x(i)); guia.setAttribute("x2", x(i)); guia.setAttribute("visibility", "visible");
    puntos.forEach((p, k) => { p.setAttribute("cx", x(i)); p.setAttribute("cy", esc.y(series[k].datos[i])); p.setAttribute("visibility", "visible"); });
    let h = `<b>${cats[i]}</b>`;
    series.forEach((se) => (h += filaTip(se.nombre, fmtTip(se.datos[i]), se.color)));
    (opts.refs || []).forEach((r) => (h += filaTip(r.nombre, fmtTip(r.valor))));
    mostrarTip(ev, h);
  });
  zona.addEventListener("mouseleave", () => { ocultarTip(); guia.setAttribute("visibility", "hidden"); puntos.forEach((p) => p.setAttribute("visibility", "hidden")); });
  const ley = series.length > 1 || opts.refs ? series.map((se) => ({ nombre: se.nombre, color: se.color })) : [];
  (opts.refs || []).forEach((r) => ley.push({ nombre: r.nombre, color: css("--referencia"), linea: true }));
  cont.replaceChildren(...(ley.length ? [leyenda(ley)] : []), s);
}

// ---------------------------------------------------------------- barras horizontales con signo (efectos)
function barrasH(cont, items) {
  const W = 1000, fila = 46, m = { t: 8, r: 110, l: 300, b: 8 };
  const H = m.t + m.b + items.length * fila;
  const vals = items.map((i) => i.valor);
  const pad = 0.16 * (Math.max(0, ...vals) - Math.min(0, ...vals));
  const lo = Math.min(0, ...vals) - (Math.min(...vals) < 0 ? pad : 0), hi = Math.max(0, ...vals);
  const xs = (v) => m.l + ((v - lo) / (hi - lo)) * (W - m.l - m.r);
  const s = svg(W, H);
  items.forEach((it, k) => {
    const y = m.t + k * fila + 9, alto = 26;
    const x0 = xs(0), x1 = xs(it.valor);
    const color = it.total ? css("--texto") : it.valor >= 0 ? css("--serie-1") : css("--serie-2");
    el("text", { x: m.l - 12, y: y + 18, "text-anchor": "end", class: it.total ? "etiqueta" : "" }, s, it.nombre);
    el("rect", { x: Math.min(x0, x1), y, width: Math.max(2, Math.abs(x1 - x0)), height: alto, rx: 4, fill: color }, s);
    el("text", { x: it.valor >= 0 ? x1 + 8 : x1 - 8, y: y + 18, "text-anchor": it.valor >= 0 ? "start" : "end", class: "etiqueta" }, s,
      (it.valor > 0 ? "+" : "") + corto(it.valor));
    const zona = el("rect", { x: 0, y: y - 9, width: W, height: fila, fill: "transparent" }, s);
    zona.addEventListener("mousemove", (ev) => mostrarTip(ev, `<b>${it.nombre}</b>` + (it.detalle || filaTip("Efecto", soles(it.valor)))));
    zona.addEventListener("mouseleave", ocultarTip);
  });
  el("line", { x1: xs(0), x2: xs(0), y1: m.t, y2: H - m.b, stroke: css("--eje") }, s);
  cont.replaceChildren(s);
}

// ---------------------------------------------------------------- tornado de sensibilidad
function tornado(cont, items) {
  const W = 560, fila = 40, m = { t: 4, r: 60, l: 200, b: 26 };
  const H = m.t + m.b + items.length * fila;
  const max = Math.max(...items.flatMap((i) => [Math.abs(i.menos), Math.abs(i.mas)]));
  const xs = (v) => m.l + ((v + max) / (2 * max)) * (W - m.l - m.r);
  const s = svg(W, H);
  items.forEach((it, k) => {
    const y = m.t + k * fila + 7, alto = 24;
    el("text", { x: m.l - 10, y: y + 16, "text-anchor": "end" }, s, it.supuesto);
    [[it.menos, css("--serie-2")], [it.mas, css("--serie-1")]].forEach(([v, c]) => {
      el("rect", { x: Math.min(xs(0), xs(v)), y, width: Math.max(1, Math.abs(xs(v) - xs(0))), height: alto, rx: 3, fill: c }, s);
    });
    const zona = el("rect", { x: 0, y: y - 7, width: W, height: fila, fill: "transparent" }, s);
    zona.addEventListener("mousemove", (ev) => mostrarTip(ev, `<b>${it.supuesto}</b>` +
      filaTip("Si baja 10%", soles(it.menos), css("--serie-2")) + filaTip("Si sube 10%", soles(it.mas), css("--serie-1"))));
    zona.addEventListener("mouseleave", ocultarTip);
  });
  el("line", { x1: xs(0), x2: xs(0), y1: m.t, y2: H - m.b, stroke: css("--eje") }, s);
  [-max, 0, max].forEach((v) => el("text", { x: xs(v), y: H - 6, "text-anchor": "middle" }, s, (v > 0 ? "+" : "") + corto(v)));
  cont.replaceChildren(leyenda([{ nombre: "Supuesto −10%", color: css("--serie-2") }, { nombre: "Supuesto +10%", color: css("--serie-1") }]), s);
}

// ---------------------------------------------------------------- histograma
function histograma(cont, bordes, conteos, n) {
  const W = 560, H = 280, m = { t: 10, r: 10, b: 30, l: 44 };
  const esc = escala(0, Math.max(...conteos), H - m.t - m.b, m.t);
  const lo = bordes[0], hi = bordes[bordes.length - 1];
  const xs = (v) => m.l + ((v - lo) / (hi - lo)) * (W - m.l - m.r);
  const s = svg(W, H);
  rejilla(s, esc, m.l, W - m.r, (t) => t);
  conteos.forEach((c, i) => {
    const a = bordes[i], b = bordes[i + 1], medio = (a + b) / 2;
    const x0 = xs(a) + 1, ancho = Math.max(1, xs(b) - xs(a) - 2);
    if (c > 0) barraV(s, x0, esc.y(0), esc.y(c), ancho, medio < 0 ? css("--critico") : css("--serie-1"));
    const zona = el("rect", { x: xs(a), y: m.t, width: xs(b) - xs(a), height: H - m.t - m.b, fill: "transparent" }, s);
    zona.addEventListener("mousemove", (ev) => mostrarTip(ev, `<b>Utilidad entre ${corto(a)} y ${corto(b)}</b>` +
      filaTip("Simulaciones", `${c} (${pct(c / n)})`)));
    zona.addEventListener("mouseleave", ocultarTip);
  });
  el("line", { x1: m.l, x2: W - m.r, y1: esc.y(0), y2: esc.y(0), stroke: css("--eje") }, s);
  if (lo < 0 && hi > 0) {
    el("line", { x1: xs(0), x2: xs(0), y1: m.t, y2: H - m.b, stroke: css("--texto"), "stroke-dasharray": "4 3" }, s);
    el("text", { x: xs(0) + 6, y: m.t + 12, class: "etiqueta" }, s, "S/ 0");
  }
  const marcas = 5;
  for (let k = 0; k <= marcas; k++) {
    const v = lo + ((hi - lo) * k) / marcas;
    el("text", { x: xs(v), y: H - 10, "text-anchor": "middle" }, s, corto(v));
  }
  cont.replaceChildren(leyenda([{ nombre: "Pérdida", color: css("--critico") }, { nombre: "Ganancia", color: css("--serie-1") }]), s);
}

// ================================================================ contenido
const IND = D.indicadores;
const anio = (iso) => iso.slice(0, 4);

function tarjetas() {
  const v = (k) => IND[k];
  const cambio = (a, b) => (b - a) / Math.abs(a);
  const caja = v("caja_final").a2025;
  const un = D.eerr_anual.find((l) => l.concepto === "Utilidad neta");
  const t = [
    { nombre: "Ventas netas 2025", valor: soles(v("ventas").a2025), cambio: `▲ ${pct(cambio(v("ventas").a2024, v("ventas").a2025))} vs. 2024` },
    { nombre: "Margen bruto 2025", valor: pct(v("margen_bruto").a2025), cambio: `▼ ${num((v("margen_bruto").a2024 - v("margen_bruto").a2025) * 100, 1)} puntos vs. 2024 (${pct(v("margen_bruto").a2024)})` },
    { nombre: "Utilidad neta 2025", valor: soles(un.a2025), cambio: `▼ ${pct(-cambio(un.a2024, un.a2025), 0)} vs. 2024 (${soles(un.a2024)})` },
    { nombre: "Caja al 31/12/2025", valor: soles(caja), cambio: `<span class="alerta">⚠ Bajo el mínimo de ${soles(D.caja_minima)}</span>` },
  ];
  $("#tarjetas").innerHTML = t.map((x) => `<div class="tarjeta"><div class="nombre">${x.nombre}</div><div class="valor">${x.valor}</div><div class="cambio">${x.cambio}</div></div>`).join("");
}

function graficoVentas(filtro) {
  const idx = D.meses.map((m, i) => i).filter((i) => !filtro || anio(D.meses[i]) === filtro);
  const tomar = (arr) => idx.map((i) => arr[i]);
  barrasApiladas($("#g-ventas"), tomar(D.meses).map(nombreMes), [
    { nombre: "Mango Kent fresco", color: css("--serie-1"), datos: tomar(D.ventas_producto.mango) },
    { nombre: "Limón Tahití fresco", color: css("--serie-2"), datos: tomar(D.ventas_producto.limon) },
    { nombre: "Mango congelado IQF", color: css("--serie-3"), datos: tomar(D.ventas_producto.iqf) },
  ], { nombre: "Presupuesto 2025", datos: tomar(D.ventas_presupuesto) });
}

function tablaEerr() {
  const resaltar = ["Ventas netas", "Utilidad bruta", "EBITDA", "Utilidad neta"];
  const celda = (v) => `<td class="num ${v < 0 ? "neg" : ""}">${v.toLocaleString("es-PE")}</td>`;
  $("#tabla-eerr").innerHTML = `<thead><tr><th>S/</th><th class="num">2024</th><th class="num">2025</th><th class="num">Variación</th></tr></thead><tbody>` +
    D.eerr_anual.map((l) => {
      // la variación % no tiene sentido si el signo cambia (p. ej. ganancia → pérdida de cambio)
      const v = l.a2024 && Math.sign(l.a2024) === Math.sign(l.a2025) ? (l.a2025 - l.a2024) / Math.abs(l.a2024) : null;
      return `<tr class="${resaltar.includes(l.concepto) ? "total" : ""}"><td>${l.concepto}</td>${celda(l.a2024)}${celda(l.a2025)}` +
        `<td class="num">${v == null ? "" : (v > 0 ? "+" : "−") + pct(Math.abs(v))}</td></tr>`;
    }).join("") + "</tbody>";
}

function efectos() {
  const e = D.efectos;
  const det = (k) => filaTip("Mango fresco", soles(e[k].mango)) + filaTip("Limón fresco", soles(e[k].limon));
  barrasH($("#g-efectos"), [
    { nombre: "Volumen (más cajas que lo previsto)", valor: e.volumen.total, detalle: det("volumen") },
    { nombre: "Precio en dólares (mango más barato)", valor: e.precio.total, detalle: det("precio") },
    { nombre: "Tipo de cambio (3.57 vs. 3.75)", valor: e.tipo_cambio.total, detalle: det("tipo_cambio") },
    { nombre: "Diferencia total vs. presupuesto", valor: e.total.total, total: true, detalle: det("total") },
  ]);
}

function tablaRent() {
  const prods = [...new Set(D.rentabilidad.map((r) => r.producto))];
  const buscar = (p, a) => D.rentabilidad.find((r) => r.producto === p && r.anio === a);
  const pc = (v) => `<td class="num ${v < 0 ? "neg" : ""}">${v < 0 ? "−" : ""}${pct(Math.abs(v))}</td>`;
  $("#tabla-rent").innerHTML = `<thead><tr><th>Producto</th><th class="num">Ventas 2025</th><th class="num">Margen bruto 2024</th><th class="num">Margen bruto 2025</th><th class="num">Margen operativo 2024</th><th class="num">Margen operativo 2025</th></tr></thead><tbody>` +
    prods.map((p) => {
      const a = buscar(p, 2024), b = buscar(p, 2025);
      return `<tr><td>${p}</td><td class="num">${b.ventas.toLocaleString("es-PE")}</td>${pc(a.margen_bruto_pct)}${pc(b.margen_bruto_pct)}${pc(a.margen_operativo_pct)}${pc(b.margen_operativo_pct)}</tr>`;
    }).join("") + "</tbody>";
}

function caja() {
  lineas($("#g-caja"), D.meses.map(nombreMes), [{ nombre: "Saldo de caja", color: css("--serie-1"), datos: D.saldo_caja }],
    { refs: [{ nombre: "Caja mínima", valor: D.caja_minima }], desdeCero: true });
  const bajo = D.saldo_caja.filter((v) => v < D.caja_minima).length;
  $("#lectura-caja").innerHTML = `La caja <strong>sube</strong> en marzo-abril, cuando se cobra la campaña de mango, y <strong>baja</strong> el resto del año (gastos fijos, cuotas del préstamo y fruta de la siguiente campaña, que se paga antes de cobrar). En 2025 además se pagó al contado una cámara de frío de S/ 380 mil. Resultado: <strong>${soles(D.saldo_caja[D.saldo_caja.length - 1])}</strong> en diciembre de 2025, ${bajo === 1 ? "el único mes" : bajo + " meses"} bajo el mínimo.`;
}

function tablaInd() {
  const filas = [
    ["margen_bruto", "pct"], ["margen_ebitda", "pct"], ["margen_neto", "pct"], ["liquidez", "x"], ["endeudamiento", "pct"],
    ["roe", "pct"], ["dso", "dias"], ["dpo", "dias"], ["cobertura_intereses", "x"], ["punto_equilibrio", "soles"], ["margen_seguridad", "pct"],
  ];
  const f = (v, t) => (t === "pct" ? pct(v) : t === "x" ? num(v, 2) : t === "dias" ? Math.round(v) + " días" : soles(v));
  $("#tabla-ind").innerHTML = `<thead><tr><th>Indicador</th><th class="num">2024</th><th class="num">2025</th></tr></thead><tbody>` +
    filas.map(([k, t]) => `<tr><td>${IND[k].nombre.replace(/ \(S\/\)$/, "")}</td><td class="num">${f(IND[k].a2024, t)}</td><td class="num">${f(IND[k].a2025, t)}</td></tr>`).join("") + "</tbody>";
}

const COLOR_ESC = { "Base": "--serie-1", "Optimista": "--serie-2", "Base con medidas": "--serie-3", "Pesimista": "--serie-4" };
function escenarios() {
  $("#escenarios").innerHTML = D.escenarios.map((e) => `
    <div class="escenario" style="--c:${css(COLOR_ESC[e.escenario])}">
      <h3>${e.escenario}</h3>
      <div class="tc">Dólar a S/ ${num(e.tipo_cambio, 2)}</div>
      <div class="un ${e.utilidad_neta < 0 ? "neg" : ""}">${soles(e.utilidad_neta)}</div>
      <div class="tc">utilidad neta 2026</div>
      <dl><dt>Ventas</dt><dd>${corto(e.ventas_netas)}</dd><dt>Caja más baja</dt><dd>${corto(e.caja_minima)}</dd><dt>Financiamiento necesario</dt><dd>${corto(e.financiamiento)}</dd></dl>
    </div>`).join("");
  const orden = D.escenarios.map((e) => e.escenario);
  lineas($("#g-caja2026"), D.meses_2026.map(nombreMes),
    orden.map((e) => ({ nombre: e, color: css(COLOR_ESC[e]), datos: D.caja_2026[e] })),
    { refs: [{ nombre: "Caja mínima", valor: D.caja_minima }] });
}

function riesgo() {
  tornado($("#g-sens"), D.sensibilidad);
  const mc = D.montecarlo;
  $("#nota-mc").innerHTML = `Utilidad neta 2026 variando al azar el tipo de cambio, los precios y el costo de la fruta. <strong>${pct(mc.prob_perdida, 0)} de probabilidad de pérdida</strong> y ${pct(mc.prob_caja_negativa, 0)} de que la caja sea negativa en algún mes. Con un dólar por debajo de <strong>S/ ${num(D.tc_equilibrio, 2)}</strong> la empresa pierde (escenario base).`;
  histograma($("#g-mc"), mc.hist.bordes, mc.hist.conteos, mc.n);
}

function dibujar() {
  const filtro = document.querySelector("#filtro-ventas [aria-pressed=true]").dataset.anio;
  graficoVentas(filtro === "0" ? null : filtro);
  barrasSigno($("#g-utilidad"), D.meses.map(nombreMes), D.utilidad_neta, "Utilidad neta");
  lineas($("#g-tc"), D.meses.map(nombreMes), [{ nombre: "Tipo de cambio", color: css("--serie-1"), datos: D.tipo_cambio }],
    { ancho: 560, alto: 280, izq: 44, fmt: (t) => num(t, 1), fmtTip: (v) => "S/ " + num(v, 3), cadaN: 3 });
  efectos();
  caja();
  escenarios();
  riesgo();
}

document.querySelectorAll("#filtro-ventas button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("#filtro-ventas button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    graficoVentas(b.dataset.anio === "0" ? null : b.dataset.anio);
  })
);

tarjetas();
tablaEerr();
tablaRent();
tablaInd();
dibujar();
$("#generado").textContent = `Datos generados el ${D.generado.split("-").reverse().join("/")} con scripts de Python reproducibles.`;
// redibuja con los colores correctos si cambia el modo claro/oscuro
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", dibujar);
