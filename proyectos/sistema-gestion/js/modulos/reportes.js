/* =====================================================================
   Módulo 08 · Reportes
   Reportes listos para descargar en CSV (Excel) o imprimir / guardar
   como PDF desde el navegador. También la bitácora de cambios.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.reportes = {
  titulo: "Reportes",
  miga: "Reportes",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const tabs = U.pestanas("reportes", [["administrativo", "Administrativo"], ["financiero", "Financiero"], ["inventario", "Inventarios"], ["operativo", "Operativo"], ["mensual", "Resumen mensual"], ["bitacora", "Bitácora de cambios"]]);
    const k = C.kpis(D, ini, fin);
    const a = C.alCorte(D, corte);

    // Cada reporte: título, filas para la tabla, encabezados y datos para CSV
    let rep;
    if (tabs.activa === "administrativo") {
      const filas = D.tareas.filter(t => C.en(t.fecha_vencimiento, ini, fin) || t.estado !== "Completada").map(t => ({
        id: t.id, titulo: t.titulo, area: t.area, resp: U.nombreTrab(t.responsable), vence: t.fecha_vencimiento, estado: t.estado,
        cierre: t.fecha_cierre || "", sit: t.estado === "Completada" ? (t.fecha_cierre <= t.fecha_vencimiento ? "A tiempo" : "Fuera de plazo") : (t.fecha_vencimiento < corte ? "Vencida" : "En plazo"),
      }));
      rep = {
        titulo: "Reporte administrativo", resumen: [
          ["Tareas del periodo", k.tareas_periodo], ["Cumplidas a tiempo", k.tareas_a_tiempo + " (" + U.pct(k.cumplimiento_actividades) + ")"],
          ["Tareas vencidas al corte", a.tareas_vencidas], ["Documentos registrados en el periodo", D.documentos.filter(d => C.en(d.fecha, ini, fin)).length],
          ["Documentos en revisión", D.documentos.filter(d => d.estado === "En revisión").length]],
        cols: [{ c: "id", t: "Código" }, { c: "titulo", t: "Tarea", f: "txt" }, { c: "area", t: "Área" }, { c: "resp", t: "Responsable" }, { c: "vence", t: "Vence", f: "fecha" }, { c: "estado", t: "Estado", f: "tag" }, { c: "cierre", t: "Cierre", f: "fecha" }, { c: "sit", t: "Situación", f: "tag" }],
        filas, csv: ["Código", "Tarea", "Área", "Responsable", "Vence", "Estado", "Cierre", "Situación"], fila: f => [f.id, f.titulo, f.area, f.resp, f.vence, f.estado, f.cierre, f.sit],
      };
    } else if (tabs.activa === "financiero") {
      const filas = C.presupuestoPorCategoria(D, ini, fin);
      rep = {
        titulo: "Reporte financiero", resumen: [
          ["Ingresos", U.soles(k.ingresos)], ["Gastos", U.soles(k.gastos)], ["Resultado", U.soles(k.resultado)],
          ["Ejecución del presupuesto de gastos", U.pct(k.ejecucion_presupuesto)],
          ["Movimientos sin comprobante", D.movimientos.filter(m => C.en(m.fecha, ini, fin) && !m.documento).length]],
        cols: [{ c: "nombre", t: "Categoría" }, { c: "tipo", t: "Tipo", f: "tag" }, { c: "presupuesto", t: "Presupuesto", f: "soles" }, { c: "real", t: "Real", f: "soles" }, { c: "diferencia", t: "Diferencia", f: "soles" }, { c: "ejecucion", t: "Ejecución", f: "pct" }],
        filas, csv: ["Categoría", "Tipo", "Presupuesto", "Real", "Diferencia", "Ejecución %"], fila: f => [f.nombre, f.tipo, f.presupuesto, f.real, f.diferencia, f.ejecucion],
      };
    } else if (tabs.activa === "inventario") {
      const filas = C.existencias(D, fin).map(e => {
        const movs = D.movimientos_almacen.filter(m => m.producto === e.id && C.en(m.fecha, ini, fin));
        return Object.assign({}, e, {
          ent: C.redondear(C.sumar(movs.filter(m => m.tipo === "Entrada"), m => m.cantidad), 3),
          sal: C.redondear(C.sumar(movs.filter(m => m.tipo === "Salida"), m => m.cantidad), 3),
          inicial: C.redondear(C.stockA(D, C.diaAnterior(ini))[e.id], 3),
        });
      });
      rep = {
        titulo: "Reporte de inventarios", resumen: [
          ["Valor del inventario al " + U.fecha(fin), U.soles(C.redondear(C.sumar(filas, f => f.valor), 2))],
          ["Productos bajo mínimo", k.productos_bajo_minimo], ["Rotación de terminados", U.num(k.rotacion_pt) + " veces"]],
        cols: [{ c: "id", t: "Código" }, { c: "nombre", t: "Producto" }, { c: "unidad", t: "Unidad" }, { c: "inicial", t: "Inicial", f: "num" }, { c: "ent", t: "Entradas", f: "num" }, { c: "sal", t: "Salidas", f: "num" }, { c: "stock", t: "Final", f: "num" }, { c: "minimo", t: "Mínimo", f: "num" }, { c: "valor", t: "Valor", f: "soles" }, { c: "estado", t: "Estado", f: "tag" }],
        filas, csv: ["Código", "Producto", "Unidad", "Inicial", "Entradas", "Salidas", "Final", "Mínimo", "Valor", "Estado"], fila: f => [f.id, f.nombre, f.unidad, f.inicial, f.ent, f.sal, f.stock, f.minimo, f.valor, f.estado],
      };
    } else if (tabs.activa === "operativo") {
      const filas = D.produccion.filter(o => C.en(o.fecha_programada, ini, fin)).map(o => ({
        id: o.id, prod: U.nombreProd(o.producto), resp: U.nombreTrab(o.responsable), progf: o.fecha_programada, real: o.fecha_real || "",
        prog: o.cantidad_programada, hecho: o.cantidad_producida, hh: o.horas_hombre, estado: o.estado,
      }));
      rep = {
        titulo: "Reporte operativo", resumen: [
          ["Órdenes terminadas", k.ordenes_terminadas], ["Eficiencia operativa", U.pct(k.eficiencia_operativa)],
          ["Terminadas a tiempo", U.pct(k.ordenes_a_tiempo)], ["Productividad", U.num(k.productividad) + " unidades por hora"],
          ["Órdenes retrasadas al corte", a.ordenes_retrasadas]],
        cols: [{ c: "id", t: "Orden" }, { c: "prod", t: "Producto" }, { c: "resp", t: "Responsable" }, { c: "progf", t: "Programada", f: "fecha" }, { c: "real", t: "Real", f: "fecha" }, { c: "prog", t: "Prog.", f: "num" }, { c: "hecho", t: "Producido", f: "num" }, { c: "hh", t: "H-H", f: "num" }, { c: "estado", t: "Estado", f: "tag" }],
        filas, csv: ["Orden", "Producto", "Responsable", "Programada", "Real", "Cant. programada", "Cant. producida", "Horas hombre", "Estado"], fila: f => [f.id, f.prod, f.resp, f.progf, f.real, f.prog, f.hecho, f.hh, f.estado],
      };
    } else if (tabs.activa === "mensual") {
      const filas = ["2026-01", "2026-02", "2026-03"].map(p => Object.assign({ nombre: C.NOMBRE_PERIODO[p] }, C.kpis(D, C.PERIODOS[p][0], C.PERIODOS[p][1])));
      rep = {
        titulo: "Resumen mensual de gestión", resumen: [["Periodo", "Enero a marzo de 2026"], ["Resultado del trimestre", U.soles(C.kpis(D, "2026-01-01", "2026-03-31").resultado)]],
        cols: [{ c: "nombre", t: "Mes" }, { c: "ingresos", t: "Ingresos", f: "soles" }, { c: "gastos", t: "Gastos", f: "soles" }, { c: "resultado", t: "Resultado", f: "soles" }, { c: "ejecucion_presupuesto", t: "Gasto/presup.", f: "pct" }, { c: "cumplimiento_actividades", t: "Cumplimiento", f: "pct" }, { c: "eficiencia_operativa", t: "Eficiencia", f: "pct" }, { c: "rotacion_pt", t: "Rotación", f: "num" }],
        filas, csv: ["Mes", "Ingresos", "Gastos", "Resultado", "Gasto/presupuesto %", "Cumplimiento %", "Eficiencia %", "Rotación"],
        fila: f => [f.nombre, f.ingresos, f.gastos, f.resultado, f.ejecucion_presupuesto, f.cumplimiento_actividades, f.eficiencia_operativa, f.rotacion_pt],
        sinPeriodo: true,
      };
    } else {
      const filas = (D.bitacora || []);
      rep = {
        titulo: "Bitácora de cambios", resumen: [["Cambios hechos en este navegador", filas.length], ["Dónde se guardan", E.persistente ? "localStorage de este navegador" : "En ninguna parte (el navegador no lo permite)"]],
        cols: [{ c: "momento", t: "Momento" }, { c: "accion", t: "Acción" }, { c: "detalle", t: "Detalle", f: "txt" }],
        filas, csv: ["Momento", "Acción", "Detalle"], fila: f => [f.momento, f.accion, f.detalle], sinPeriodo: true,
        vacio: "Todavía no hiciste cambios. Prueba registrar una tarea, una compra o una producción.",
      };
    }

    cont.innerHTML = tabs.html +
      '<section class="bloque reporte-hoja"><header><div><h2>' + U.esc(rep.titulo) + "</h2>" +
      '<p class="sub">Mango Norte S.A.C. (empresa ficticia) · ' + (rep.sinPeriodo ? "" : U.esc(ctx.nombre) + " · ") + "corte " + U.fecha(corte) + "</p></div>" +
      '<div class="acciones"><button class="btn" id="r-csv">↓ Descargar CSV</button><button class="btn btn-primario" id="r-print">Imprimir o guardar PDF</button></div></header>' +
      '<dl class="detalle" style="margin-bottom:14px">' + rep.resumen.map(r => "<dt>" + U.esc(r[0]) + "</dt><dd><b>" + U.esc(r[1]) + "</b></dd>").join("") + "</dl>" +
      '<div id="r-tabla"></div><p class="nota">Datos simulados con fines de demostración. Elaboración propia.</p></section>';
    if (!rep.filas.length && rep.vacio) cont.querySelector("#r-tabla").innerHTML = '<p class="vacio">' + U.esc(rep.vacio) + "</p>";
    else U.tabla(cont.querySelector("#r-tabla"), { buscar: false, porPagina: 500, filas: () => rep.filas, cols: rep.cols });
    cont.querySelector("#r-csv").addEventListener("click", () => {
      U.csv(rep.titulo.toLowerCase().replace(/[^a-z0-9ñáéíóú]+/g, "_") + "_" + (rep.sinPeriodo ? "trimestre" : ctx.periodo) + ".csv", rep.csv, rep.filas.map(rep.fila));
      U.aviso("CSV descargado. Se abre con Excel.");
    });
    cont.querySelector("#r-print").addEventListener("click", () => window.print());
  },
};
