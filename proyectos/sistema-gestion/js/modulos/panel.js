/* =====================================================================
   Módulo 01 · Panel general
   Resumen del periodo, alertas al corte y próximos vencimientos.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.panel = {
  titulo: "Panel general",
  miga: "Panel",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc;
    const k = C.kpis(D, ini, fin);
    const a = C.alCorte(D, corte);
    const ex = C.existencias(D, corte);
    const sinDoc = D.movimientos.filter(m => !m.documento && C.en(m.fecha, ini, fin)).length;

    const kpis =
      U.kpi("Ingresos", U.soles(k.ingresos), ctx.nombre) +
      U.kpi("Gastos", U.soles(k.gastos), "Presupuesto " + U.soles(k.presupuesto_gastos)) +
      U.kpi("Resultado", U.soles(k.resultado), k.ingresos ? "Margen " + U.pct(C.redondear(k.resultado / k.ingresos * 100, 1)) : "", k.resultado >= 0 ? "bien" : "mal") +
      U.kpi("Ejecución del presupuesto", U.pct(k.ejecucion_presupuesto), "Meta: hasta 100 %", k.ejecucion_presupuesto <= 100 ? "bien" : "mal") +
      U.kpi("Cumplimiento de tareas", U.pct(k.cumplimiento_actividades), k.tareas_a_tiempo + " de " + k.tareas_periodo + " a tiempo", k.cumplimiento_actividades >= 85 ? "bien" : k.cumplimiento_actividades >= 70 ? "alerta" : "mal") +
      U.kpi("Eficiencia de producción", U.pct(k.eficiencia_operativa), "Producido / programado", k.eficiencia_operativa >= 95 ? "bien" : "alerta") +
      U.kpi("Compras pendientes", String(a.oc_pendientes + a.solicitudes_pendientes), a.oc_pendientes + " OC · " + a.solicitudes_pendientes + " solicitudes", a.oc_retrasadas ? "alerta" : "bien") +
      U.kpi("Productos bajo mínimo", String(ex.filter(e => e.estado === "Bajo mínimo" || e.estado === "Agotado").length), "Al " + U.fecha(corte), ex.some(e => e.estado === "Bajo mínimo" || e.estado === "Agotado") ? "mal" : "bien");

    // Alertas al corte: cada una lleva al módulo donde se resuelve
    const alertas = [];
    const bajo = ex.filter(e => e.estado === "Bajo mínimo" || e.estado === "Agotado");
    if (a.tareas_vencidas) alertas.push(["rojo", a.tareas_vencidas, "tarea(s) vencida(s) sin completar", "#administracion"]);
    if (a.oc_retrasadas) alertas.push(["rojo", a.oc_retrasadas, "orden(es) de compra con entrega atrasada", "#compras"]);
    if (bajo.length) alertas.push(["rojo", bajo.length, "producto(s) bajo el stock mínimo: " + bajo.map(b => b.nombre).join(", "), "#almacen"]);
    if (a.ordenes_retrasadas) alertas.push(["amarillo", a.ordenes_retrasadas, "orden(es) de producción con fecha pasada y sin terminar", "#operaciones"]);
    if (a.solicitudes_pendientes) alertas.push(["amarillo", a.solicitudes_pendientes, "solicitud(es) de compra por aprobar", "#compras"]);
    if (sinDoc) alertas.push(["amarillo", sinDoc, "movimiento(s) del periodo sin comprobante", "#finanzas/cierre"]);
    if (k.ejecucion_presupuesto > 100) alertas.push(["amarillo", U.pct(k.ejecucion_presupuesto), "del presupuesto de gastos ejecutado", "#finanzas/presupuesto"]);
    if (!alertas.length) alertas.push(["verde", "✓", "Sin alertas al corte.", "#indicadores"]);

    const meses = C.resumenMensual(D);
    const grafico = U.barras(meses.map(m => m.nombre.replace(" 2026", "")), [
      { nombre: "Ingresos", color: "#8ed462", valores: meses.map(m => m.ingresos) },
      { nombre: "Gastos", color: "#ff705d", valores: meses.map(m => m.gastos) },
    ], { titulo: "Ingresos y gastos por mes", fmt: U.soles, corto: v => (v / 1000).toFixed(0) + " mil" });

    const proximas = D.tareas.filter(t => t.estado !== "Completada")
      .sort((x, y) => (x.fecha_vencimiento < y.fecha_vencimiento ? -1 : 1)).slice(0, 6);

    cont.innerHTML =
      '<div class="kpis k4">' + kpis + "</div>" +
      '<div class="grid-2">' +
        '<section class="bloque"><header><div><h2>Alertas al corte</h2><p class="sub">Situación al ' + U.fecha(corte) + ". Haz clic para ir al módulo.</p></div></header>" +
          '<ul class="alertas">' + alertas.map(x => '<li class="' + x[0] + '"><b>' + x[1] + '</b><a href="' + x[3] + '">' + U.esc(x[2]) + "</a></li>").join("") + "</ul></section>" +
        '<section class="bloque"><header><div><h2>Ingresos y gastos por mes</h2><p class="sub">Primer trimestre 2026 · S/</p></div></header>' + grafico + "</section>" +
      "</div>" +
      '<div class="grid-2">' +
        '<section class="bloque"><header><div><h2>Próximos vencimientos</h2><p class="sub">Tareas abiertas, de la más antigua a la más reciente</p></div><a class="btn btn-chico" href="#administracion">Ver todas</a></header><div id="p-tareas"></div></section>' +
        '<section class="bloque"><header><div><h2>Existencias al corte</h2><p class="sub">Frente al stock mínimo</p></div><a class="btn btn-chico" href="#almacen">Ir a almacén</a></header><div id="p-stock"></div></section>' +
      "</div>";

    U.tabla(cont.querySelector("#p-tareas"), {
      buscar: false, porPagina: 6, filas: () => proximas,
      cols: [
        { c: "titulo", t: "Tarea", f: "txt" },
        { c: "responsable", t: "Responsable", v: f => U.esc(U.nombreTrab(f.responsable)) },
        { c: "fecha_vencimiento", t: "Vence", v: f => U.fecha(f.fecha_vencimiento) + (f.fecha_vencimiento < corte ? " " + U.tag("Vencida") : "") },
        { c: "estado", t: "Estado", f: "tag" },
      ],
    });
    U.tabla(cont.querySelector("#p-stock"), {
      buscar: false, porPagina: 9, filas: () => ex,
      cols: [
        { c: "nombre", t: "Producto" },
        { c: "stock", t: "Stock", f: "num", v: f => U.num(f.stock) + " " + U.esc(f.unidad) },
        { c: "minimo", t: "Mínimo", f: "num" },
        { c: "estado", t: "Estado", f: "tag" },
      ],
    });
  },
};
