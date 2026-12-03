// Página del caso: indicadores, gráficos SVG con tooltip y tablas (datos de data/datos.js)
(function () {
  const D = window.DATOS;
  const $ = function (id) { return document.getElementById(id); };
  const fmt = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 });
  const fmt1 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmt2 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const soles = function (x) { return (x < 0 ? "−S/ " : "S/ ") + fmt.format(Math.abs(x)); };
  const css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); };
  const NS = "http://www.w3.org/2000/svg";
  const mat = function (c) { return D.materiales.find(function (m) { return m.codigo === c; }); };

  function el(tag, attrs, padre) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(e);
    return e;
  }
  function svg(cont, w, h) {
    cont.innerHTML = "";
    return el("svg", { viewBox: "0 0 " + w + " " + h, width: "100%", role: "img" }, cont);
  }
  function texto(padre, x, y, t, attrs) { const e = el("text", Object.assign({ x: x, y: y }, attrs || {}), padre); e.textContent = t; return e; }

  // Tooltip
  const tip = $("tooltip");
  function mostrar(ev, html) { tip.innerHTML = html; tip.style.display = "block"; mover(ev); }
  function mover(ev) {
    const x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + "px"; tip.style.top = (ev.clientY + 14) + "px";
  }
  function ocultar() { tip.style.display = "none"; }
  function conTip(e, html) {
    e.addEventListener("mousemove", function (ev) { mostrar(ev, html); });
    e.addEventListener("mouseleave", ocultar);
  }

  // Barra con la punta redondeada (4px) y base recta
  function barraH(g, x, y, w, h, color) {
    const r = Math.min(4, w / 2, h / 2);
    if (w <= 0) return el("path", { d: "" }, g);
    return el("path", { d: "M" + x + "," + y + "h" + (w - r) + "a" + r + "," + r + " 0 0 1 " + r + "," + r + "v" + (h - 2 * r) +
      "a" + r + "," + r + " 0 0 1 " + (-r) + "," + r + "h" + (-(w - r)) + "z", fill: color }, g);
  }
  function barraV(g, x, y0, w, h, color) { // y0 = base
    const r = Math.min(4, w / 2, h / 2);
    if (h <= 0) return el("path", { d: "" }, g);
    return el("path", { d: "M" + x + "," + y0 + "v" + (-(h - r)) + "a" + r + "," + r + " 0 0 1 " + r + "," + (-r) + "h" + (w - 2 * r) +
      "a" + r + "," + r + " 0 0 1 " + r + "," + r + "v" + (h - r) + "z", fill: color }, g);
  }
  function pasoBonito(v) { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }

  // ---------------- KPIs ----------------
  const T = D.tiempos_resumen;
  const evB = D.evaluacion[1], evC = D.evaluacion[2];
  const compras = D.ordenes.reduce(function (s, o) { return s + o.costo_estimado; }, 0);
  const urgentes = D.ordenes.filter(function (o) { return o.semana_pedido < 1; }).length;
  const kpis = [
    ["Tiempo por requerimiento", T.actual + " → " + T.mejorado + " min", "−" + fmt2.format(T.mejora_pct * 100) + "% (la tesis decía 61.94%)"],
    ["Beneficio anual", soles(D.beneficio_total), "Con supuestos explícitos (la tesis: S/ 2,819)"],
    ["Recuperación de la inversión", fmt1.format(evC.payback_meses) + " meses", "Sin licencias; con AppSheet: " + fmt1.format(evB.payback_meses) + " meses"],
    ["Compras planificadas (12 semanas)", soles(compras), D.ordenes.length + " órdenes · " + urgentes + " urgente" + (urgentes === 1 ? "" : "s")],
  ];
  $("kpis").innerHTML = kpis.map(function (k) {
    return '<div class="kpi"><div class="etiqueta">' + k[0] + '</div><div class="valor">' + k[1] + '</div><div class="nota">' + k[2] + "</div></div>";
  }).join("");
  $("sub-empresa").textContent = D.empresa + " · " + D.producto + " · Bahía de Sechura, Piura";

  // ---------------- Pareto ----------------
  (function () {
    const datos = D.pareto, total = datos.reduce(function (s, d) { return s + d.puntaje; }, 0);
    const W = 1040, fila = 30, izq = 400, der = 70, H = datos.length * fila + 10;
    const s = svg($("g-pareto"), W, H), max = 45, ancho = W - izq - der;
    let acum = 0;
    datos.forEach(function (d, i) {
      acum += d.puntaje;
      const pctAcum = acum / total, vital = pctAcum <= 0.8;
      const y = 5 + i * fila, w = d.puntaje / max * ancho;
      texto(s, izq - 10, y + 18, d.causa, { "text-anchor": "end" });
      const g = el("g", {}, s);
      el("rect", { x: 0, y: y, width: W, height: fila, fill: "transparent" }, g);
      barraH(g, izq, y + 5, w, fila - 10, vital ? css("--s1") : css("--neutro"));
      texto(g, izq + w + 6, y + 19, d.puntaje + " · " + fmt1.format(pctAcum * 100) + "%", { class: "valor-txt" });
      conTip(g, "<b>" + d.causa + "</b><br>Puntaje: " + d.puntaje + " (" + fmt1.format(d.puntaje / total * 100) + "%)<br>Acumulado: " + fmt1.format(pctAcum * 100) + "%");
    });
  })();

  // ---------------- MRP por material ----------------
  const sel = $("sel-material");
  sel.innerHTML = D.materiales.map(function (m) { return "<option value='" + m.codigo + "'>" + m.codigo + " · " + m.descripcion + "</option>"; }).join("");
  sel.value = "0124";
  function graficoMRP() {
    const r = D.mrp.find(function (x) { return x.codigo === sel.value; }), m = mat(r.codigo);
    const W = 1040, H = 300, L = 50, R = 10, Tp = 14, B = 34, n = D.semanas.length;
    const s = svg($("g-mrp"), W, H);
    const maximo = Math.max.apply(null, r.bruta.concat(r.disponible, r.recepcion_planificada, [r.ss])) * 1.05;
    const pasoEje = pasoBonito(maximo / 5), top = Math.ceil(maximo / pasoEje) * pasoEje;
    const y = function (v) { return Tp + (H - Tp - B) * (1 - v / top); };
    const paso = (W - L - R) / n, xc = function (i) { return L + paso * (i + 0.5); };
    for (let v = 0; v <= top + 1e-9; v += pasoEje) {
      el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: css("--grid") }, s);
      texto(s, L - 6, y(v) + 4, fmt.format(v), { "text-anchor": "end" });
    }
    const bw = Math.min(22, paso / 3);
    r.bruta.forEach(function (v, i) {
      barraV(s, xc(i) - bw - 1, y(0), bw, y(0) - y(v), css("--s1"));
      barraV(s, xc(i) + 1, y(0), bw, y(0) - y(r.recepcion_planificada[i]), css("--s3"));
      texto(s, xc(i), H - 12, "S" + (i + 1), { "text-anchor": "middle" });
    });
    el("line", { x1: L, x2: W - R, y1: y(r.ss), y2: y(r.ss), stroke: css("--neutro"), "stroke-dasharray": "5 4", "stroke-width": 1.5 }, s);
    el("polyline", { points: r.disponible.map(function (v, i) { return xc(i) + "," + y(v); }).join(" "), fill: "none", stroke: css("--s2"), "stroke-width": 2 }, s);
    r.disponible.forEach(function (v, i) { el("circle", { cx: xc(i), cy: y(v), r: 4, fill: css("--s2"), stroke: css("--panel"), "stroke-width": 2 }, s); });
    // zonas de hover por semana
    const guia = el("line", { y1: Tp, y2: H - B, stroke: css("--neutro"), "stroke-width": 1, opacity: 0 }, s);
    r.bruta.forEach(function (v, i) {
      const z = el("rect", { x: L + paso * i, y: Tp, width: paso, height: H - Tp - B, fill: "transparent" }, s);
      z.addEventListener("mousemove", function (ev) {
        guia.setAttribute("x1", xc(i)); guia.setAttribute("x2", xc(i)); guia.setAttribute("opacity", 1);
        mostrar(ev, "<b>Semana " + (i + 1) + "</b> (" + D.semanas[i].fecha + ")<br>Necesidad bruta: " + fmt.format(v) +
          "<br>Compra que llega: " + fmt.format(r.recepcion_planificada[i]) + (r.programadas[i] ? "<br>Pedido ya en camino: " + fmt.format(r.programadas[i]) : "") +
          "<br>Disponible al cierre: " + fmt.format(r.disponible[i]) + "<br>Hacer pedido esta semana: " + fmt.format(r.liberacion[i]));
      });
      z.addEventListener("mouseleave", function () { guia.setAttribute("opacity", 0); ocultar(); });
    });
    const venc = r.vencidas.length ? " ⚠ Hay " + r.vencidas.length + " pedido urgente: debió hacerse antes de la semana 1 (el proveedor tarda " + r.plazo + " semanas)." : "";
    $("mrp-nota").textContent = "Unidad de medida: " + m.unidad.toLowerCase() + ". Plazo del proveedor: " + r.plazo + " semana(s). Se compra en paquetes de " + m.multiplo + "." + venc;
  }
  sel.addEventListener("change", graficoMRP);
  graficoMRP();

  // Órdenes (se muestran las primeras 8; botón para ver todas)
  let verTodas = false;
  function tablaOrdenes() {
    const lista = verTodas ? D.ordenes : D.ordenes.slice(0, 8);
    $("t-ordenes").innerHTML = "<tr><th>Código</th><th>Material</th><th class='num'>Cantidad</th><th>Pedir en</th><th>Llega en</th><th class='num'>Costo estimado</th><th>Estado</th></tr>" +
      lista.map(function (o) {
        return "<tr><td>" + o.codigo + "</td><td>" + o.descripcion + "</td><td class='num'>" + fmt.format(o.cantidad) + "</td><td>" + (o.semana_pedido < 1 ? "Ya (vencido)" : "Semana " + o.semana_pedido) +
          "</td><td>Semana " + o.semana_llegada + "</td><td class='num'>" + soles(o.costo_estimado) + "</td><td>" +
          (o.semana_pedido < 1 ? "<span class='chip mal'>Urgente</span>" : "<span class='chip info'>Planificada</span>") + "</td></tr>";
      }).join("") + "<tr><td colspan='5'><b>Total de las " + D.ordenes.length + " órdenes</b> <button id='btn-ordenes' style='margin-left:8px'>" +
      (verTodas ? "Ver menos" : "Ver todas") + "</button></td><td class='num'><b>" + soles(compras) + "</b></td><td></td></tr>";
    $("btn-ordenes").addEventListener("click", function () { verTodas = !verTodas; tablaOrdenes(); });
  }
  tablaOrdenes();

  // ---------------- Tiempos ----------------
  (function () {
    const datos = D.tiempos, W = 1040, fila = 46, izq = 290, der = 50, H = datos.length * fila + 6;
    const s = svg($("g-tiempos"), W, H), max = 12, ancho = W - izq - der;
    datos.forEach(function (d, i) {
      const y = 3 + i * fila, g = el("g", {}, s);
      el("rect", { x: 0, y: y, width: W, height: fila, fill: "transparent" }, g);
      texto(g, izq - 10, y + 27, d.actividad, { "text-anchor": "end" });
      barraH(g, izq, y + 6, d.actual / max * ancho, 15, css("--s1"));
      barraH(g, izq, y + 23, d.mejorado / max * ancho, 15, css("--s2"));
      texto(g, izq + d.actual / max * ancho + 6, y + 18, d.actual + " min", { class: "valor-txt" });
      texto(g, izq + d.mejorado / max * ancho + 6, y + 35, d.mejorado + " min", { class: "valor-txt" });
      conTip(g, "<b>" + d.actividad + "</b><br>Actual: " + d.actual + " min<br>Mejorado: " + d.mejorado + " min<br>" + d.cambio);
    });
  })();

  // ---------------- Evaluación ----------------
  $("ev-intro").textContent = "Se comparan 3 escenarios a " + D.horizonte + " años con una tasa de descuento de " + (D.tasa * 100) +
    "%. La tesis contó una sola licencia de AppSheet y ningún costo para los años siguientes; pero AppSheet cobra por usuario cada mes.";
  const colores = ["--s1", "--s2", "--s3"];
  $("escenarios").innerHTML = D.evaluacion.map(function (e, i) {
    return '<div class="kpi"><div class="etiqueta"><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(' + colores[i] + ');margin-right:6px"></i>' + e.nombre +
      '</div><div class="valor">VAN ' + soles(e.van) + '</div><div class="nota">' + e.nota + "<br>Inversión " + soles(e.inversion) + " · costo anual " + soles(e.costo_anual) +
      "<br>TIR " + (e.tir === null ? "—" : fmt.format(e.tir * 100) + "%") + " · B/C " + fmt2.format(e.bc) + (i === 0 ? " (la tesis da 1.51: beneficio de 1 año / inversión)" : "") + " · recupera en " + fmt1.format(e.payback_meses) + " meses</div></div>";
  }).join("");
  $("ley-flujo").innerHTML = D.evaluacion.map(function (e, i) { return "<span><i class='linea' style='background:var(" + colores[i] + ")'></i>" + e.nombre + "</span>"; }).join("");
  (function () {
    const series = D.evaluacion.map(function (e) { let a = 0; return e.flujos.map(function (f) { a += f; return a; }); });
    const todos = [].concat.apply([], series), lo = Math.min.apply(null, todos), alto = Math.max.apply(null, todos);
    const pasoEje = pasoBonito((alto - lo) / 5), hi = Math.ceil(alto / pasoEje) * pasoEje, minY = Math.floor(lo / pasoEje) * pasoEje;
    const W = 1040, H = 280, L = 70, R = 20, Tp = 14, B = 30;
    const s = svg($("g-flujo"), W, H);
    const y = function (v) { return Tp + (H - Tp - B) * (hi - v) / (hi - minY); };
    const x = function (i) { return L + (W - L - R) * i / D.horizonte; };
    for (let v = minY; v <= hi + 1e-9; v += pasoEje) {
      el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: css("--grid") }, s);
      texto(s, L - 6, y(v) + 4, fmt.format(v), { "text-anchor": "end" });
    }
    el("line", { x1: L, x2: W - R, y1: y(0), y2: y(0), stroke: css("--neutro"), "stroke-width": 1.5 }, s);
    for (let i = 0; i <= D.horizonte; i++) texto(s, x(i), H - 8, "Año " + i, { "text-anchor": "middle" });
    series.forEach(function (sr, j) {
      el("polyline", { points: sr.map(function (v, i) { return x(i) + "," + y(v); }).join(" "), fill: "none", stroke: css(colores[j]), "stroke-width": 2 }, s);
      sr.forEach(function (v, i) { el("circle", { cx: x(i), cy: y(v), r: 4, fill: css(colores[j]), stroke: css("--panel"), "stroke-width": 2 }, s); });
    });
    const guia = el("line", { y1: Tp, y2: H - B, stroke: css("--neutro"), opacity: 0 }, s);
    for (let i = 0; i <= D.horizonte; i++) {
      const z = el("rect", { x: x(i) - (W - L - R) / D.horizonte / 2, y: Tp, width: (W - L - R) / D.horizonte, height: H - Tp - B, fill: "transparent" }, s);
      z.addEventListener("mousemove", function (ev) {
        guia.setAttribute("x1", x(i)); guia.setAttribute("x2", x(i)); guia.setAttribute("opacity", 1);
        mostrar(ev, "<b>Año " + i + "</b><br>" + D.evaluacion.map(function (e, j) { return e.nombre + ": " + soles(series[j][i]); }).join("<br>"));
      });
      z.addEventListener("mouseleave", function () { guia.setAttribute("opacity", 0); ocultar(); });
    }
  })();

  // Beneficios
  $("t-beneficios").innerHTML = "<tr><th>Área</th><th class='num'>Costo actual</th><th class='num'>Costo mejorado</th><th class='num'>Beneficio anual</th><th class='num'>Tesis</th></tr>" +
    D.beneficios.map(function (b, i) {
      return "<tr><td>" + b.area + "</td><td class='num'>" + soles(b.actual) + "</td><td class='num'>" + soles(b.mejorado) + "</td><td class='num'>" + soles(b.beneficio) +
        "</td><td class='num'>" + soles(D.beneficios_tesis[i].beneficio) + "</td></tr>";
    }).join("") + "<tr><td><b>Total</b></td><td></td><td></td><td class='num'><b>" + soles(D.beneficio_total) + "</b></td><td class='num'><b>S/ 2,819</b></td></tr>" +
    "<tr><td colspan='5' class='sub' style='font-size:13px'>Costo por hora-hombre: S/ " + fmt2.format(D.costo_hora) + " (sueldo " + soles(D.supuestos.sueldo_mensual) +
    " + " + (D.supuestos.cargas_sociales * 100) + "% de cargas, " + D.supuestos.horas_mes + " h/mes). " + (D.supuestos.requerimientos_semana * D.supuestos.semanas_operativas) +
    " requerimientos al año. Supuestos a validar con registros reales.</td></tr>";

  // Revisión
  $("t-revision").innerHTML = "<tr><th>Dónde</th><th>Dice la tesis</th><th>Lo correcto</th><th>Por qué</th></tr>" +
    D.revision.map(function (r) { return "<tr><td>" + r.donde + "</td><td>" + r.tesis + "</td><td><b>" + r.correcto + "</b></td><td>" + r.porque + "</td></tr>"; }).join("");

  $("aviso-datos").innerHTML = "<b>Sobre los datos:</b> " + D.empresa_nota + " Los tiempos (55 y 21 min), costos y beneficios vienen de la tesis. " +
    "Las cantidades de la BOM, los precios, los stocks y el programa semanal son datos de ejemplo para demostrar el cálculo.";
  $("pie").innerHTML = "Autor: <b>" + D.autor + "</b> · Python, Excel y JavaScript · Proyecto basado en una tesis de Administración de Empresas (SENATI, 2025).";
})();
