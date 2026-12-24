/* =====================================================================
   Módulo 05 · Almacén
   Existencias con alertas de stock mínimo, kárdex por producto,
   historial de entradas y salidas y ajustes manuales validados.
   ===================================================================== */
window.Modulos = window.Modulos || {};
window.Modulos.almacen = {
  titulo: "Almacén",
  miga: "Almacén",
  productoKardex: "MP01",
  render(cont, ctx) {
    const { D, ini, fin, corte } = ctx;
    const U = window.UI, C = window.Calc, E = window.Estado;
    const self = this;
    const tabs = U.pestanas("almacen", [["existencias", "Existencias"], ["kardex", "Kárdex por producto"], ["historial", "Historial de movimientos"]]);
    // Existencias al último movimiento registrado (incluye lo que se agregue después del corte)
    const ultimaFecha = D.movimientos_almacen.reduce((m, x) => (x.fecha > m ? x.fecha : m), corte);
    const ex = C.existencias(D, ultimaFecha);
    const criticos = ex.filter(e => e.estado === "Bajo mínimo" || e.estado === "Agotado");
    const k = C.kpis(D, ini, fin);
    const movsP = D.movimientos_almacen.filter(m => C.en(m.fecha, ini, fin));

    let html = '<div class="kpis">' +
      U.kpi("Valor del inventario", U.soles(C.redondear(C.sumar(ex, e => e.valor), 2)), "A costo estándar · al " + U.fecha(ultimaFecha)) +
      U.kpi("Bajo mínimo o agotados", String(criticos.length), criticos.map(c => c.id).join(", ") || "Ninguno", criticos.length ? "mal" : "bien") +
      U.kpi("Cerca del mínimo", String(ex.filter(e => e.estado === "Cerca del mínimo").length), "Menos del 130 % del mínimo", ex.some(e => e.estado === "Cerca del mínimo") ? "alerta" : "bien") +
      U.kpi("Rotación de terminados", num(k.rotacion_pt) + " veces", ctx.nombre) +
      U.kpi("Movimientos del periodo", String(movsP.length), movsP.filter(m => m.tipo === "Entrada").length + " entradas · " + movsP.filter(m => m.tipo === "Salida").length + " salidas") +
      "</div>" + tabs.html;
    function num(x) { return U.num(x); }

    const botonMov = '<button class="btn btn-primario" id="nuevo-ma">+ Entrada o salida manual</button>';

    if (tabs.activa === "existencias") {
      html += '<section class="bloque"><header><div><h2>Existencias</h2><p class="sub">Stock = entradas − salidas hasta el ' + U.fecha(ultimaFecha) + '. Alerta cuando baja del stock mínimo.</p></div><div class="acciones"><button class="btn" id="csv-ex">↓ CSV</button>' + botonMov + "</div></header><div id=\"t-ex\"></div></section>";
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-ex"), {
        buscar: false, porPagina: 20, filas: () => ex,
        filtros: [{ c: "tipo", t: "Tipo", opciones: [["MP", "Materia prima e insumos"], ["PT", "Producto terminado"]] }],
        cols: [
          { c: "id", t: "Código" }, { c: "nombre", t: "Producto" }, { c: "tipo", t: "Tipo" }, { c: "unidad", t: "Unidad" },
          { c: "stock", t: "Stock", f: "num" }, { c: "minimo", t: "Mínimo", f: "num" },
          { c: "cob", t: "Stock / mínimo", v: f => U.avance(f.minimo ? f.stock / f.minimo * 50 : 100) },
          { c: "costo_unit", t: "Costo unit.", f: "soles" }, { c: "valor", t: "Valor", f: "soles" },
          { c: "estado", t: "Estado", f: "tag" },
          { c: "k", t: "", v: f => '<button class="btn btn-chico" data-kardex="' + f.id + '">Kárdex</button>' },
        ],
        total: f => '<tr><td colspan="8">Total</td><td class="num">' + U.soles(C.redondear(C.sumar(f, e => e.valor), 2)) + "</td><td colspan=\"2\"></td></tr>",
        alClic: e => { if (e.target.dataset.kardex) { self.productoKardex = e.target.dataset.kardex; location.hash = "almacen/kardex"; } },
      });
      cont.querySelector("#csv-ex").addEventListener("click", () => U.csv("existencias.csv",
        ["Código", "Producto", "Tipo", "Unidad", "Stock", "Mínimo", "Costo unit.", "Valor", "Estado"], ex.map(e => [e.id, e.nombre, e.tipo, e.unidad, e.stock, e.minimo, e.costo_unit, e.valor, e.estado])));
    } else if (tabs.activa === "kardex") {
      const p = E.producto(self.productoKardex) || D.productos[0];
      const filas = C.kardex(D, p.id);
      const entP = C.sumar(filas.filter(m => m.tipo === "Entrada" && C.en(m.fecha, ini, fin)), m => m.cantidad);
      const salP = C.sumar(filas.filter(m => m.tipo === "Salida" && C.en(m.fecha, ini, fin)), m => m.cantidad);
      html += '<section class="bloque"><header><div><h2>Kárdex · ' + U.esc(p.nombre) + '</h2><p class="sub">Cantidades en ' + U.esc(p.unidad) + ". En " + U.esc(ctx.nombre.toLowerCase()) + ": entradas " + U.num(C.redondear(entP, 3)) + " · salidas " + U.num(C.redondear(salP, 3)) + '.</p></div>' +
        '<div class="acciones"><select id="sel-kardex" aria-label="Producto">' + D.productos.map(x => '<option value="' + x.id + '"' + (x.id === p.id ? " selected" : "") + ">" + U.esc(x.id + " · " + x.nombre) + "</option>").join("") + "</select>" + botonMov + "</div></header><div id=\"t-k\"></div></section>";
      cont.innerHTML = html;
      U.tabla(cont.querySelector("#t-k"), {
        porPagina: 20, filas: () => filas.slice().reverse(),
        filtros: [{ c: "tipo", t: "Tipo", opciones: [["Entrada", "Entrada"], ["Salida", "Salida"]] }],
        cols: [
          { c: "id", t: "Código" }, { c: "fecha", t: "Fecha", f: "fecha" }, { c: "tipo", t: "Tipo", f: "tag" },
          { c: "referencia", t: "Referencia" }, { c: "observacion", t: "Detalle", f: "txt" },
          { c: "ent", t: "Entrada", f: "num", v: f => f.tipo === "Entrada" ? U.num(f.cantidad) : "" },
          { c: "sal", t: "Salida", f: "num", v: f => f.tipo === "Salida" ? U.num(f.cantidad) : "" },
          { c: "saldo", t: "Saldo", f: "num", v: f => (f.saldo < p.stock_minimo ? "<b>" + U.num(f.saldo) + "</b>" : U.num(f.saldo)) },
        ],
      });
      cont.querySelector("#sel-kardex").addEventListener("change", e => { self.productoKardex = e.target.value; window.App.refrescar(); });
    } else {
      html += '<section class="bloque"><header><div><h2>Historial de movimientos · ' + U.esc(ctx.nombre) + '</h2><p class="sub">Compras, ventas, consumo de producción y ajustes.</p></div><div class="acciones"><button class="btn" id="csv-h">↓ CSV</button>' + botonMov + "</div></header><div id=\"t-h\"></div></section>";
      cont.innerHTML = html;
      const t = U.tabla(cont.querySelector("#t-h"), {
        filas: () => D.movimientos_almacen.filter(m => C.en(m.fecha, ini, fin) || (ctx.periodo === "T1" && m.fecha > fin)).slice().sort((a, b) => (a.id < b.id ? 1 : -1)),
        filtros: [
          { c: "tipo", t: "Tipo", opciones: [["Entrada", "Entrada"], ["Salida", "Salida"]] },
          { c: "producto", t: "Producto", opciones: D.productos.map(p => [p.id, p.nombre]) },
          { c: "observacion", t: "Motivo", opciones: ["Recepción de compra", "Venta", "Consumo de producción", "Ingreso de producción"].map(x => [x, x]) },
        ],
        cols: [
          { c: "id", t: "Código" }, { c: "fecha", t: "Fecha", f: "fecha" }, { c: "tipo", t: "Tipo", f: "tag" },
          { c: "producto", t: "Producto", v: f => U.esc(U.nombreProd(f.producto)), texto: f => U.nombreProd(f.producto) },
          { c: "cantidad", t: "Cantidad", f: "num", v: f => U.num(f.cantidad) + " " + U.esc(E.producto(f.producto).unidad) },
          { c: "referencia", t: "Referencia" }, { c: "observacion", t: "Detalle", f: "txt" },
        ],
      });
      cont.querySelector("#csv-h").addEventListener("click", () => U.csv("movimientos_almacen_" + ctx.periodo + ".csv",
        ["Código", "Fecha", "Tipo", "Producto", "Cantidad", "Unidad", "Referencia", "Detalle"],
        t.filtradas().map(m => [m.id, m.fecha, m.tipo, U.nombreProd(m.producto), m.cantidad, E.producto(m.producto).unidad, m.referencia, m.observacion])));
    }

    const btn = cont.querySelector("#nuevo-ma");
    if (btn) btn.addEventListener("click", () => U.formulario({
      titulo: "Entrada o salida manual", boton: "Registrar movimiento",
      intro: "Para ajustes de inventario (merma, conteo físico, muestras). Las compras y la producción se registran desde sus módulos.",
      campos: [
        { nombre: "producto", etiqueta: "Producto", tipo: "select", requerido: true, ancho: true, valor: tabs.activa === "kardex" ? self.productoKardex : "", opciones: D.productos.map(p => [p.id, p.nombre + " (" + p.unidad + ")"]) },
        { nombre: "tipo", etiqueta: "Tipo", tipo: "select", requerido: true, opciones: [["Entrada", "Entrada"], ["Salida", "Salida"]] },
        { nombre: "cantidad", etiqueta: "Cantidad", tipo: "number", requerido: true, min: 0.001, paso: 0.001 },
        { nombre: "fecha", etiqueta: "Fecha", tipo: "date", requerido: true, valor: corte, min: E.FECHA_MIN, max: E.FECHA_MAX },
        { nombre: "disp", etiqueta: "Disponible para salida", ayuda: "Se calcula para la fecha elegida." },
        { nombre: "motivo", etiqueta: "Motivo", tipo: "textarea", requerido: true, ancho: true, placeholder: "Ej.: Merma por fruta dañada" },
      ],
      alCambiar: (v, form) => {
        form.elements.disp.readOnly = true;
        const p = E.producto(v.producto);
        form.elements.disp.value = p && v.fecha ? U.num(C.redondear(Math.max(E.disponible(p.id, v.fecha), 0), 3)) + " " + p.unidad : "";
      },
      validar: v => {
        const e = {};
        if (v.tipo === "Salida" && v.producto && v.fecha && !isNaN(v.cantidad) && v.cantidad > E.disponible(v.producto, v.fecha) + 1e-9) e.cantidad = "Supera el stock disponible.";
        return e;
      },
      guardar: v => E.Acciones.movimientoManual(v),
      exito: r => r.tipo + " " + r.id + " registrada.",
    }));
  },
};
