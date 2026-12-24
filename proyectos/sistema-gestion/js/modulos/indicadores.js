/* =====================================================================
   Módulo 07 · Indicadores
   Cada indicador muestra su valor, la meta, la fórmula y los números
   con los que se calcula, para que cualquiera pueda verificarlo.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.indicadores = {
  titulo: "Indicadores de gestión",
  miga: "Indicadores",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc;
    const k = C.kpis(D, ini, fin);
    const a = C.alCorte(D, corte);
    const term = D.produccion.filter(o => o.estado === "Terminada" && C.en(o.fecha_programada, ini, fin));
    const prog = C.sumar(term, o => o.cantidad_programada), prod = C.sumar(term, o => o.cantidad_producida), hh = C.sumar(term, o => o.horas_hombre);
    const vIni = C.valorPT(D, C.stockA(D, C.diaAnterior(ini))), vFin = C.valorPT(D, C.stockA(D, fin));

    // [nombre, valor mostrado, cumple meta?, meta, fórmula, datos]
    const ind = [
      ["Cumplimiento de actividades", U.pct(k.cumplimiento_actividades), k.cumplimiento_actividades >= 85, "≥ 85 %",
        "Tareas que vencen en el periodo y se completaron hasta su fecha de vencimiento ÷ tareas que vencen en el periodo × 100",
        k.tareas_a_tiempo + " ÷ " + k.tareas_periodo + " × 100"],
      ["Gasto vs presupuesto", U.pct(k.ejecucion_presupuesto), k.ejecucion_presupuesto <= 100, "≤ 100 %",
        "Gastos reales del periodo ÷ (presupuesto mensual de gastos × meses del periodo) × 100",
        U.soles(k.gastos) + " ÷ " + U.soles(k.presupuesto_gastos) + " × 100"],
      ["Margen del resultado", k.ingresos ? U.pct(C.redondear(k.resultado / k.ingresos * 100, 1)) : "—", k.resultado >= 0, "≥ 0 %",
        "(Ingresos − gastos) ÷ ingresos × 100",
        "(" + U.soles(k.ingresos) + " − " + U.soles(k.gastos) + ") ÷ " + U.soles(k.ingresos)],
      ["Eficiencia operativa", U.pct(k.eficiencia_operativa), k.eficiencia_operativa >= 95, "≥ 95 %",
        "Unidades producidas ÷ unidades programadas × 100, en órdenes terminadas cuya fecha programada cae en el periodo",
        U.num(prod) + " ÷ " + U.num(prog) + " × 100 (" + term.length + " órdenes)"],
      ["Órdenes terminadas a tiempo", U.pct(k.ordenes_a_tiempo), k.ordenes_a_tiempo >= 85, "≥ 85 %",
        "Órdenes con fecha real ≤ fecha programada ÷ órdenes terminadas del periodo × 100",
        term.filter(o => o.fecha_real <= o.fecha_programada).length + " ÷ " + term.length + " × 100"],
      ["Productividad", U.num(k.productividad) + " u/h", k.productividad >= 17, "≥ 17 unidades por hora",
        "Unidades producidas ÷ horas hombre de las mismas órdenes",
        U.num(prod) + " ÷ " + U.num(C.redondear(hh, 1)) + " h"],
      ["Rotación de inventario (terminados)", U.num(k.rotacion_pt) + " veces", null, "Referencia: más alto = menos tiempo en almacén",
        "Costo de las salidas de producto terminado del periodo ÷ inventario promedio de terminados ((inicial + final) ÷ 2), a costo estándar",
        "Inventario inicial " + U.soles(C.redondear(vIni, 2)) + " · final " + U.soles(C.redondear(vFin, 2))],
      ["Compras pendientes", String(a.oc_pendientes + a.solicitudes_pendientes), a.oc_retrasadas === 0, "0 órdenes atrasadas",
        "Órdenes de compra emitidas sin recibir + solicitudes por aprobar, al corte",
        a.oc_pendientes + " OC (" + a.oc_retrasadas + " atrasada/s) + " + a.solicitudes_pendientes + " solicitudes"],
      ["Productos bajo stock mínimo", String(k.productos_bajo_minimo), k.productos_bajo_minimo === 0, "0 productos",
        "Productos cuyo stock al final del periodo es menor que su stock mínimo",
        "Al " + U.fecha(fin)],
    ];

    const tarjetas = ind.map(i => '<section class="bloque"><div class="ind-cabeza"><h2>' + U.esc(i[0]) + "</h2>" +
      (i[2] == null ? U.tag("Referencia") : U.tag(i[2] ? "Cumple" : "No cumple")) + "</div>" +
      '<div class="ind-cabeza" style="margin-top:8px"><strong>' + i[1] + '</strong><span class="ind-meta">Meta: ' + U.esc(i[3]) + "</span></div>" +
      '<p class="formula"><b>Fórmula:</b> ' + U.esc(i[4]) + "<br><b>Cálculo:</b> " + U.esc(i[5]) + "</p></section>").join("");

    // Comparativo por mes
    const meses = ["2026-01", "2026-02", "2026-03", "T1"].map(p => Object.assign({ nombre: C.NOMBRE_PERIODO[p] }, C.kpis(D, C.PERIODOS[p][0], C.PERIODOS[p][1])));

    cont.innerHTML = '<p class="nota" style="margin:0 0 14px">Periodo: <b>' + U.esc(ctx.nombre) + "</b>. Las metas son de referencia para la demostración. " +
      'Las mismas fórmulas están en <code>scripts/p01_datos.py</code> y se comparan con <code>scripts/p02_verificar.py</code>.</p>' +
      '<div class="grid-3">' + tarjetas + "</div>" +
      '<section class="bloque"><header><div><h2>Comparativo por mes</h2><p class="sub">Los mismos indicadores en cada mes y en el trimestre.</p></div></header><div id="t-comp"></div></section>';
    U.tabla(cont.querySelector("#t-comp"), {
      buscar: false, filas: () => meses,
      cols: [
        { c: "nombre", t: "Periodo" }, { c: "ingresos", t: "Ingresos", f: "soles" }, { c: "gastos", t: "Gastos", f: "soles" },
        { c: "resultado", t: "Resultado", f: "soles" }, { c: "ejecucion_presupuesto", t: "Gasto/presup.", f: "pct" },
        { c: "cumplimiento_actividades", t: "Cumplimiento", f: "pct" }, { c: "eficiencia_operativa", t: "Eficiencia", f: "pct" },
        { c: "ordenes_a_tiempo", t: "OP a tiempo", f: "pct" }, { c: "productividad", t: "u/h", f: "num" },
        { c: "rotacion_pt", t: "Rotación", f: "num" }, { c: "productos_bajo_minimo", t: "Bajo mín.", f: "num" },
      ],
    });
  },
};
