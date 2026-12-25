/* =====================================================================
   calculos.js · Funciones puras de cálculo (no tocan la pantalla).
   Las fórmulas son las MISMAS que scripts/p01_datos.py, para que
   scripts/p02_verificar.py pueda comparar los resultados uno a uno.
   Cada función recibe "D", el objeto con todas las tablas.
   ===================================================================== */
(function () {
  "use strict";

  const FECHA_CORTE = "2026-03-31";

  /** Periodos disponibles en el selector: [inicio, fin] en formato AAAA-MM-DD. */
  const PERIODOS = {
    "2026-01": ["2026-01-01", "2026-01-31"],
    "2026-02": ["2026-02-01", "2026-02-28"],
    "2026-03": ["2026-03-01", "2026-03-31"],
    "T1": ["2026-01-01", "2026-03-31"],
  };
  const NOMBRE_PERIODO = {
    "2026-01": "Enero 2026", "2026-02": "Febrero 2026", "2026-03": "Marzo 2026", "T1": "1.er trimestre 2026",
  };

  /** Redondeo igual que Python round(x, n) para los casos usuales. */
  function redondear(x, n) {
    const f = Math.pow(10, n);
    return Math.round((x + Number.EPSILON * Math.sign(x)) * f) / f;
  }

  /** ¿La fecha (texto ISO) está dentro del rango? Las fechas ISO se comparan como texto. */
  function en(fecha, ini, fin) {
    return fecha != null && fecha !== "" && ini <= fecha && fecha <= fin;
  }

  function sumar(lista, fn) {
    let s = 0;
    for (const x of lista) s += fn(x);
    return s;
  }

  /** Resta un día a una fecha ISO. */
  function diaAnterior(iso) {
    const d = new Date(iso + "T12:00:00");
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  /** Índice de productos por id. */
  function indiceProductos(D) {
    const m = {};
    for (const p of D.productos) m[p.id] = p;
    return m;
  }

  /** Stock de cada producto a una fecha (suma entradas, resta salidas). */
  function stockA(D, fecha) {
    const s = {};
    for (const p of D.productos) s[p.id] = 0;
    for (const m of D.movimientos_almacen) {
      if (m.fecha <= fecha) s[m.producto] += m.tipo === "Entrada" ? m.cantidad : -m.cantidad;
    }
    return s;
  }

  /** Valor del inventario de productos terminados a costo estándar. */
  function valorPT(D, stock) {
    return sumar(D.productos.filter(p => p.tipo === "PT"), p => stock[p.id] * p.costo_unit);
  }

  /** Cuántos meses del año empiezan dentro del periodo (para multiplicar el presupuesto mensual). */
  function mesesEnPeriodo(ini, fin) {
    let n = 0;
    for (let m = 1; m <= 12; m++) {
      const primero = "2026-" + String(m).padStart(2, "0") + "-01";
      if (ini <= primero && primero <= fin) n++;
    }
    return n;
  }

  /** Movimientos financieros vigentes: los anulados no cuentan en ningún cálculo. */
  function movs(D) { return D.movimientos.filter(m => !m.anulado); }

  /** Indicadores de un periodo. Devuelve los mismos campos que kpis_esperados.json. */
  function kpis(D, ini, fin) {
    const P = indiceProductos(D);
    const nmes = mesesEnPeriodo(ini, fin);
    const ing = sumar(movs(D).filter(x => x.tipo === "Ingreso" && en(x.fecha, ini, fin)), x => x.monto);
    const gas = sumar(movs(D).filter(x => x.tipo === "Gasto" && en(x.fecha, ini, fin)), x => x.monto);
    const pres = sumar(D.categorias.filter(c => c.tipo === "Gasto"), c => c.presupuesto_mensual) * nmes;

    // Cumplimiento: tareas que vencen en el periodo y se cerraron a tiempo
    const tv = D.tareas.filter(t => en(t.fecha_vencimiento, ini, fin));
    const tok = tv.filter(t => t.estado === "Completada" && t.fecha_cierre && t.fecha_cierre <= t.fecha_vencimiento);

    // Producción: órdenes terminadas cuya fecha programada cae en el periodo
    const term = D.produccion.filter(o => o.estado === "Terminada" && en(o.fecha_programada, ini, fin));
    const prog = sumar(term, o => o.cantidad_programada);
    const prod = sumar(term, o => o.cantidad_producida);
    const hh = sumar(term, o => o.horas_hombre);
    const aTiempo = term.filter(o => o.fecha_real <= o.fecha_programada);

    // Rotación: costo de salidas de PT / inventario promedio de PT
    const vIni = valorPT(D, stockA(D, diaAnterior(ini)));
    const vFin = valorPT(D, stockA(D, fin));
    const costoSal = sumar(
      D.movimientos_almacen.filter(m => m.tipo === "Salida" && P[m.producto] && P[m.producto].tipo === "PT" && en(m.fecha, ini, fin)),
      m => m.cantidad * P[m.producto].costo_unit);
    const prom = (vIni + vFin) / 2;
    const sFin = stockA(D, fin);

    return {
      ingresos: redondear(ing, 2),
      gastos: redondear(gas, 2),
      resultado: redondear(ing - gas, 2),
      presupuesto_gastos: pres,
      ejecucion_presupuesto: pres ? redondear(gas / pres * 100, 1) : 0,
      tareas_periodo: tv.length,
      tareas_a_tiempo: tok.length,
      cumplimiento_actividades: tv.length ? redondear(tok.length / tv.length * 100, 1) : 0,
      ordenes_terminadas: term.length,
      eficiencia_operativa: prog ? redondear(prod / prog * 100, 1) : 0,
      ordenes_a_tiempo: term.length ? redondear(aTiempo.length / term.length * 100, 1) : 0,
      productividad: hh ? redondear(prod / hh, 2) : 0,
      rotacion_pt: prom ? redondear(costoSal / prom, 2) : 0,
      productos_bajo_minimo: D.productos.filter(p => sFin[p.id] < p.stock_minimo).length,
    };
  }

  /** Pendientes a la fecha de corte (no dependen del periodo elegido). */
  function alCorte(D, corte) {
    corte = corte || FECHA_CORTE;
    return {
      tareas_vencidas: D.tareas.filter(t => t.estado !== "Completada" && t.fecha_vencimiento < corte).length,
      oc_pendientes: D.ordenes_compra.filter(o => o.estado === "Emitida").length,
      oc_retrasadas: D.ordenes_compra.filter(o => o.estado === "Emitida" && o.fecha_prevista < corte).length,
      solicitudes_pendientes: D.solicitudes.filter(s => s.estado === "Pendiente").length,
      ordenes_retrasadas: D.produccion.filter(o => o.estado !== "Terminada" && o.estado !== "Anulada" && o.fecha_programada < corte).length,
    };
  }

  /** Gasto real vs presupuesto por categoría en un periodo. */
  function presupuestoPorCategoria(D, ini, fin) {
    const nmes = mesesEnPeriodo(ini, fin);
    return D.categorias.map(c => {
      const real = sumar(movs(D).filter(m => m.categoria === c.id && en(m.fecha, ini, fin)), m => m.monto);
      const pres = c.presupuesto_mensual * nmes;
      return {
        id: c.id, nombre: c.nombre, tipo: c.tipo,
        presupuesto: pres, real: redondear(real, 2),
        diferencia: redondear(real - pres, 2),
        ejecucion: pres ? redondear(real / pres * 100, 1) : 0,
      };
    });
  }

  /** Ingresos, gastos y resultado de cada mes del trimestre. */
  function resumenMensual(D) {
    return ["2026-01", "2026-02", "2026-03"].map(k => {
      const [ini, fin] = PERIODOS[k];
      const ing = sumar(movs(D).filter(m => m.tipo === "Ingreso" && en(m.fecha, ini, fin)), m => m.monto);
      const gas = sumar(movs(D).filter(m => m.tipo === "Gasto" && en(m.fecha, ini, fin)), m => m.monto);
      return {
        periodo: k, nombre: NOMBRE_PERIODO[k],
        ingresos: redondear(ing, 2), gastos: redondear(gas, 2), resultado: redondear(ing - gas, 2),
        margen: ing ? redondear((ing - gas) / ing * 100, 1) : 0,
      };
    });
  }

  /** Existencias al corte con su estado frente al stock mínimo. */
  function existencias(D, fecha) {
    const s = stockA(D, fecha || FECHA_CORTE);
    return D.productos.map(p => {
      const cant = redondear(s[p.id], 3);
      let estado = "Normal";
      if (cant <= 0) estado = "Agotado";
      else if (cant < p.stock_minimo) estado = "Bajo mínimo";
      else if (cant < p.stock_minimo * 1.3) estado = "Cerca del mínimo";
      return {
        id: p.id, nombre: p.nombre, tipo: p.tipo, unidad: p.unidad, stock: cant,
        minimo: p.stock_minimo, costo_unit: p.costo_unit,
        valor: redondear(cant * p.costo_unit, 2), estado,
      };
    });
  }

  /** Kardex de un producto (cantidades) con saldo acumulado. */
  function kardex(D, producto) {
    let saldo = 0;
    return D.movimientos_almacen
      .filter(m => m.producto === producto)
      .slice()
      .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id < b.id ? -1 : 1))
      .map(m => {
        saldo += m.tipo === "Entrada" ? m.cantidad : -m.cantidad;
        return Object.assign({}, m, { saldo: redondear(saldo, 3) });
      });
  }

  /** Insumos que necesita una cantidad de producto terminado, según la receta. */
  function necesidadInsumos(D, producto, cantidad) {
    return D.recetas
      .filter(r => r.producto === producto)
      .map(r => ({ insumo: r.insumo, cantidad: redondear(r.cantidad * cantidad, 3) }));
  }

  /** Controles de preparación del cierre del periodo. */
  function controlesCierre(D, ini, fin) {
    const sinDoc = movs(D).filter(m => en(m.fecha, ini, fin) && !m.documento);
    // El gasto de una compra lleva el número de la OC en su descripción ("... · OC-0001")
    const ocSinGasto = D.ordenes_compra.filter(o => o.estado === "Recibida" && en(o.fecha_recepcion, ini, fin) &&
      !movs(D).some(m => m.tipo === "Gasto" && m.descripcion.indexOf(o.id) >= 0));
    const docsRevision = D.documentos.filter(d => en(d.fecha, ini, fin) && d.estado === "En revisión");
    const tareasFin = D.tareas.filter(t => t.area === "Finanzas" && en(t.fecha_vencimiento, ini, fin) && t.estado !== "Completada");
    const ocAbiertas = D.ordenes_compra.filter(o => o.estado === "Emitida" && o.fecha <= fin);
    const k = kpis(D, ini, fin);
    return [
      { control: "Todos los movimientos tienen comprobante", ok: sinDoc.length === 0, detalle: sinDoc.length + " movimiento(s) sin comprobante", items: sinDoc.map(m => m.id + " · " + m.descripcion) },
      { control: "Cada compra recibida tiene su gasto registrado", ok: ocSinGasto.length === 0, detalle: ocSinGasto.length + " orden(es) recibida(s) sin gasto", items: ocSinGasto.map(o => o.id) },
      { control: "No hay documentos en revisión", ok: docsRevision.length === 0, detalle: docsRevision.length + " documento(s) en revisión", items: docsRevision.map(d => d.id + " · " + d.tipo + " " + d.numero) },
      { control: "Tareas de Finanzas del periodo cerradas", ok: tareasFin.length === 0, detalle: tareasFin.length + " tarea(s) abierta(s)", items: tareasFin.map(t => t.id + " · " + t.titulo) },
      { control: "Órdenes de compra abiertas identificadas", ok: ocAbiertas.length === 0, detalle: ocAbiertas.length + " orden(es) emitida(s) sin recibir (provisionar o hacer seguimiento)", items: ocAbiertas.map(o => o.id) },
      { control: "Gasto dentro del presupuesto", ok: k.ejecucion_presupuesto <= 100, detalle: "Ejecución " + k.ejecucion_presupuesto + " %", items: [] },
    ];
  }

  window.Calc = { movs,
    FECHA_CORTE, PERIODOS, NOMBRE_PERIODO,
    redondear, en, sumar, diaAnterior, stockA, valorPT, mesesEnPeriodo,
    kpis, alCorte, presupuestoPorCategoria, resumenMensual, existencias, kardex,
    necesidadInsumos, controlesCierre,
  };
})();
