/* =====================================================================
   estado.js · Datos del sistema y acciones del negocio.

   IMPORTANTE: esto NO es una base de datos compartida.
   - Al abrir por primera vez se copia DATOS_SEMILLA (datos simulados).
   - Cada cambio se guarda en localStorage: solo en ESTE navegador y
     ESTE equipo. Otra persona que abra la página verá los datos de
     ejemplo, no tus cambios.
   - "Restablecer" borra lo guardado y vuelve a los datos de ejemplo.

   Las acciones validan antes de cambiar nada. Si algo no cumple,
   lanzan un Error con un mensaje claro y no se guarda ningún cambio.
   ===================================================================== */
(function () {
  "use strict";

  const CLAVE = "martsa04-sgao-v1";
  const FECHA_MIN = "2026-01-01";
  const FECHA_MAX = "2026-04-30";

  let D = null;            // todas las tablas
  // En verificar.html (MODO_PRUEBA) nunca se lee ni se escribe localStorage
  let persistente = !window.MODO_PRUEBA;  // false si el navegador no permite localStorage

  function copiar(o) { return JSON.parse(JSON.stringify(o)); }

  function cargar() {
    if (!persistente) { D = copiar(window.DATOS_SEMILLA); D.bitacora = []; return; }
    try {
      const txt = window.localStorage.getItem(CLAVE);
      if (txt) {
        const guardado = JSON.parse(txt);
        if (guardado && guardado.version === 1 && guardado.datos && guardado.datos.productos) {
          D = guardado.datos;
          return;
        }
      }
    } catch (e) {
      persistente = false;
    }
    D = copiar(window.DATOS_SEMILLA);
    D.bitacora = [];
  }

  function guardar() {
    if (!persistente) return;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify({ version: 1, guardado: new Date().toISOString(), datos: D }));
    } catch (e) {
      persistente = false;
    }
  }

  function restablecer() {
    if (!window.MODO_PRUEBA) try { window.localStorage.removeItem(CLAVE); } catch (e) { /* sin acceso: se ignora */ }
    D = copiar(window.DATOS_SEMILLA);
    D.bitacora = [];
  }

  /** Registra qué se hizo (se ve en Reportes · Bitácora). */
  function anotar(accion, detalle) {
    D.bitacora = D.bitacora || [];
    D.bitacora.unshift({ momento: new Date().toLocaleString("es-PE"), accion, detalle });
    if (D.bitacora.length > 200) D.bitacora.length = 200;
  }

  /** Siguiente código: "TA-037", "OC-0035", etc. */
  function nuevoId(tabla, prefijo, ancho) {
    let max = 0;
    for (const x of D[tabla]) {
      const n = parseInt(String(x.id).split("-").pop(), 10);
      if (n > max) max = n;
    }
    return prefijo + "-" + String(max + 1).padStart(ancho, "0");
  }

  function buscar(tabla, id) { return D[tabla].find(x => x.id === id); }
  function producto(id) { return buscar("productos", id); }
  function trabajador(id) { return buscar("trabajadores", id); }
  function proveedor(id) { return buscar("proveedores", id); }
  function categoria(id) { return buscar("categorias", id); }

  // ---------------------------------------------------------------
  // Validaciones comunes
  // ---------------------------------------------------------------
  function exigir(cond, msg) { if (!cond) throw new Error(msg); }

  function validarFecha(f, nombre) {
    exigir(/^\d{4}-\d{2}-\d{2}$/.test(f || ""), "La " + nombre + " no es válida.");
    const d = new Date(f + "T00:00:00Z");
    exigir(!isNaN(d) && d.toISOString().slice(0, 10) === f, "La " + nombre + " no existe en el calendario.");
    exigir(f >= FECHA_MIN && f <= FECHA_MAX, "La " + nombre + " debe estar entre el 01/01/2026 y el 30/04/2026 (periodo de la demostración).");
  }

  function validarPositivo(x, nombre) {
    exigir(typeof x === "number" && isFinite(x) && x > 0, nombre + " debe ser un número mayor que cero.");
  }

  /** Stock que se puede sacar en una fecha sin dejar saldos negativos después. */
  function disponible(prod, fecha) {
    const futuro = window.Calc.kardex(D, prod).filter(m => m.fecha >= fecha).map(m => m.saldo);
    const alDia = window.Calc.stockA(D, fecha)[prod];
    return Math.min(alDia, futuro.length ? Math.min.apply(null, futuro) : alDia);
  }

  function movAlmacen(fecha, prod, tipo, cantidad, referencia, observacion) {
    const m = { id: nuevoId("movimientos_almacen", "MA", 4), fecha, producto: prod, tipo, cantidad: window.Calc.redondear(cantidad, 3), referencia, observacion: observacion || "" };
    D.movimientos_almacen.push(m);
    return m;
  }

  function movFinanciero(fecha, tipo, cat, descripcion, monto, documento) {
    const m = { id: nuevoId("movimientos", "MV", 4), fecha, tipo, categoria: cat, descripcion, monto: window.Calc.redondear(monto, 2), documento: documento || "" };
    D.movimientos.push(m);
    return m;
  }

  function validarMovimiento(v) {
    exigir(v.tipo === "Ingreso" || v.tipo === "Gasto", "Elige si es ingreso o gasto.");
    const c = categoria(v.categoria);
    exigir(c, "Elige una categoría.");
    exigir(c.tipo === v.tipo, "La categoría " + c.nombre + " es de tipo " + c.tipo + ", no " + v.tipo + ".");
    validarFecha(v.fecha, "fecha");
    validarPositivo(v.monto, "El monto");
    exigir(v.monto <= 100000, "El monto supera S/ 100,000. Revisa la cifra.");
    exigir(v.descripcion && v.descripcion.trim().length >= 5, "La descripción debe tener al menos 5 caracteres.");
  }

  // ---------------------------------------------------------------
  // Importar movimientos desde un CSV (Excel → Guardar como → CSV)
  // ---------------------------------------------------------------
  const MAX_FILAS_CSV = 500;

  function normalizar(x) {
    return String(x == null ? "" : x).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  }

  /** Separa un CSV en filas y celdas (respeta comillas). */
  function leerCSV(texto) {
    texto = String(texto).replace(/^\ufeff/, "");
    const primera = texto.split(/\r?\n/)[0] || "";
    const sep = primera.includes(";") ? ";" : primera.includes("\t") ? "\t" : ",";
    const filas = [];
    let fila = [], celda = "", comillas = false;
    for (let i = 0; i < texto.length; i++) {
      const ch = texto[i];
      if (comillas) {
        if (ch === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
        else if (ch === '"') comillas = false;
        else celda += ch;
      } else if (ch === '"') comillas = true;
      else if (ch === sep) { fila.push(celda); celda = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && texto[i + 1] === "\n") i++;
        fila.push(celda); filas.push(fila); fila = []; celda = "";
      } else celda += ch;
    }
    if (celda !== "" || fila.length) { fila.push(celda); filas.push(fila); }
    return filas.filter(f => f.some(c => c.trim() !== ""));
  }

  /** Acepta 1234.56 · 1234,56 · 1,234.56 · 1.234,56 · S/ 1 234,56 */
  function leerMonto(x) {
    let s = String(x).replace(/s\/|\s|\u00a0/gi, "");
    if (!/^-?[\d.,]+$/.test(s)) return NaN;
    const p = s.lastIndexOf("."), c = s.lastIndexOf(",");
    if (p >= 0 && c >= 0) s = p > c ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
    else if (c >= 0) s = (s.match(/,/g).length > 1) ? s.replace(/,/g, "") : s.replace(",", ".");
    else if (p >= 0 && s.match(/\./g).length > 1) s = s.replace(/\./g, "");
    return Number(s);
  }

  /** Acepta 2026-03-15 o 15/03/2026 (también 15-03-2026). */
  function leerFecha(x) {
    const s = String(x).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : s;
  }

  const COLUMNAS_CSV = { fecha: "fecha", tipo: "tipo", categoria: "categoria", descripcion: "descripcion", monto: "monto",
    "monto (s/)": "monto", "monto (s/, sin igv)": "monto", comprobante: "documento", documento: "documento" };

  /** Revisa el archivo completo sin guardar nada. Devuelve las filas listas o lanza un error con la lista de problemas. */
  function prepararMovimientos(texto) {
    const filas = leerCSV(texto);
    exigir(filas.length >= 2, "El archivo está vacío o solo tiene encabezados.");
    exigir(filas.length - 1 <= MAX_FILAS_CSV, "El archivo tiene " + (filas.length - 1) + " filas; el máximo por carga es " + MAX_FILAS_CSV + ".");
    const pos = {};
    filas[0].forEach((h, i) => { const k = COLUMNAS_CSV[normalizar(h)]; if (k && pos[k] == null) pos[k] = i; });
    const faltan = ["fecha", "tipo", "categoria", "descripcion", "monto"].filter(k => pos[k] == null);
    exigir(!faltan.length, "Faltan columnas: " + faltan.join(", ") + ". Descarga la plantilla para ver el formato.");
    const yaExiste = new Set(window.Calc.movs(D).map(m => [m.fecha, m.tipo, m.categoria, m.monto, normalizar(m.descripcion)].join("|")));
    const vistos = new Set(), listas = [], errores = [];
    filas.slice(1).forEach((f, i) => {
      const n = i + 2, cel = k => (pos[k] == null ? "" : (f[pos[k]] || "").trim());
      const tipoTxt = normalizar(cel("tipo"));
      const catTxt = normalizar(cel("categoria"));
      const cat = D.categorias.find(c => normalizar(c.id) === catTxt || normalizar(c.nombre) === catTxt);
      const v = {
        fecha: leerFecha(cel("fecha")),
        tipo: tipoTxt === "ingreso" ? "Ingreso" : tipoTxt === "gasto" ? "Gasto" : cel("tipo"),
        categoria: cat ? cat.id : "",
        descripcion: cel("descripcion"),
        monto: window.Calc.redondear(leerMonto(cel("monto")), 2),
        documento: cel("documento"),
      };
      try {
        exigir(cat || !catTxt, "La categoría «" + cel("categoria") + "» no existe.");
        validarMovimiento(v);
        const clave = [v.fecha, v.tipo, v.categoria, v.monto, normalizar(v.descripcion)].join("|");
        exigir(!yaExiste.has(clave), "Ya está registrado en el sistema (misma fecha, tipo, categoría, monto y descripción).");
        exigir(!vistos.has(clave), "Está repetida dentro del archivo.");
        vistos.add(clave);
        listas.push(v);
      } catch (e) { errores.push([n, e.message]); }
    });
    if (errores.length) {
      const err = new Error(errores.length + (errores.length === 1 ? " fila tiene" : " filas tienen") + " problemas. No se registró nada.");
      err.filas = errores;
      throw err;
    }
    const suma = t => window.Calc.redondear(listas.filter(v => v.tipo === t).reduce((a, v) => a + v.monto, 0), 2);
    return { filas: listas, ingresos: listas.filter(v => v.tipo === "Ingreso").length, gastos: listas.filter(v => v.tipo === "Gasto").length,
      monto_ingresos: suma("Ingreso"), monto_gastos: suma("Gasto") };
  }

  /** Ejecuta un cambio "todo o nada": si falla, se deshace. */
  function transaccion(fn) {
    const respaldo = copiar(D);
    try {
      const r = fn();
      guardar();
      return r;
    } catch (e) {
      D = respaldo;
      throw e;
    }
  }

  // ---------------------------------------------------------------
  // Acciones del negocio
  // ---------------------------------------------------------------
  const Acciones = {
    // --- Administración ---
    nuevaTarea(v) {
      return transaccion(() => {
        exigir(v.titulo && v.titulo.trim().length >= 5, "El título debe tener al menos 5 caracteres.");
        exigir(trabajador(v.responsable), "Elige un responsable.");
        validarFecha(v.fecha_inicio, "fecha de inicio");
        validarFecha(v.fecha_vencimiento, "fecha de vencimiento");
        exigir(v.fecha_vencimiento >= v.fecha_inicio, "El vencimiento no puede ser antes del inicio.");
        const t = {
          id: nuevoId("tareas", "TA", 3), titulo: v.titulo.trim(), area: trabajador(v.responsable).area,
          responsable: v.responsable, fecha_inicio: v.fecha_inicio, fecha_vencimiento: v.fecha_vencimiento,
          prioridad: v.prioridad || "Media", estado: "Pendiente", fecha_cierre: null,
        };
        D.tareas.push(t);
        anotar("Nueva tarea", t.id + " · " + t.titulo);
        return t;
      });
    },

    cambiarEstadoTarea(id, estado, fechaCierre) {
      return transaccion(() => {
        const t = buscar("tareas", id);
        exigir(t, "No se encontró la tarea.");
        exigir(["Pendiente", "En proceso", "Completada"].indexOf(estado) >= 0, "Estado no válido.");
        if (estado === "Completada") {
          validarFecha(fechaCierre, "fecha de cierre");
          exigir(fechaCierre >= t.fecha_inicio, "La fecha de cierre no puede ser antes del inicio de la tarea.");
          t.fecha_cierre = fechaCierre;
        } else {
          t.fecha_cierre = null;
        }
        t.estado = estado;
        anotar("Tarea " + estado.toLowerCase(), t.id + " · " + t.titulo);
        return t;
      });
    },

    nuevoDocumento(v) {
      return transaccion(() => {
        exigir(v.tipo, "Elige el tipo de documento.");
        exigir(v.numero && v.numero.trim().length >= 3, "Escribe el número del documento.");
        exigir(!D.documentos.some(d => d.tipo === v.tipo && d.numero.toLowerCase() === v.numero.trim().toLowerCase()),
          "Ya existe un documento " + v.tipo + " con el número " + v.numero.trim() + ".");
        validarFecha(v.fecha, "fecha");
        exigir(trabajador(v.responsable), "Elige un responsable.");
        exigir(v.descripcion && v.descripcion.trim().length >= 5, "La descripción debe tener al menos 5 caracteres.");
        const d = {
          id: nuevoId("documentos", "DOC", 4), tipo: v.tipo, numero: v.numero.trim(), fecha: v.fecha,
          area: trabajador(v.responsable).area, responsable: v.responsable, descripcion: v.descripcion.trim(),
          estado: v.estado || "Registrado",
        };
        D.documentos.push(d);
        anotar("Nuevo documento", d.id + " · " + d.tipo + " " + d.numero);
        return d;
      });
    },

    cambiarEstadoDocumento(id, estado) {
      return transaccion(() => {
        const d = buscar("documentos", id);
        exigir(d, "No se encontró el documento.");
        d.estado = estado;
        anotar("Documento " + estado.toLowerCase(), d.id);
        return d;
      });
    },

    // --- Finanzas ---
    nuevoMovimiento(v) {
      return transaccion(() => {
        validarMovimiento(v);
        const m = movFinanciero(v.fecha, v.tipo, v.categoria, v.descripcion.trim(), v.monto, (v.documento || "").trim());
        anotar("Nuevo " + v.tipo.toLowerCase(), m.id + " · S/ " + m.monto);
        return m;
      });
    },

    importarMovimientos(texto) {
      return transaccion(() => {
        const r = prepararMovimientos(texto);
        r.ids = r.filas.map(v => movFinanciero(v.fecha, v.tipo, v.categoria, v.descripcion.trim(), v.monto, (v.documento || "").trim()).id);
        anotar("Importación de movimientos", r.ids.length + " movimientos (" + r.ids[0] + " a " + r.ids[r.ids.length - 1] + ") · ingresos S/ " + r.monto_ingresos + " · gastos S/ " + r.monto_gastos);
        return r;
      });
    },

    // --- Compras ---
    nuevaSolicitud(v) {
      return transaccion(() => {
        const p = producto(v.producto);
        exigir(p && p.tipo === "MP", "Elige una materia prima o insumo.");
        validarPositivo(v.cantidad, "La cantidad");
        validarFecha(v.fecha, "fecha");
        exigir(trabajador(v.solicitante), "Elige quién solicita.");
        exigir(v.motivo && v.motivo.trim().length >= 5, "Explica el motivo (mínimo 5 caracteres).");
        const s = {
          id: nuevoId("solicitudes", "SOL", 4), fecha: v.fecha, area: trabajador(v.solicitante).area,
          solicitante: v.solicitante, producto: v.producto, cantidad: v.cantidad, motivo: v.motivo.trim(), estado: "Pendiente",
        };
        D.solicitudes.push(s);
        anotar("Nueva solicitud", s.id + " · " + p.nombre + " " + s.cantidad + " " + p.unidad);
        return s;
      });
    },

    decidirSolicitud(id, aprobar) {
      return transaccion(() => {
        const s = buscar("solicitudes", id);
        exigir(s, "No se encontró la solicitud.");
        exigir(s.estado === "Pendiente", "Solo se aprueban o rechazan solicitudes pendientes.");
        s.estado = aprobar ? "Aprobada" : "Rechazada";
        anotar("Solicitud " + s.estado.toLowerCase(), s.id);
        return s;
      });
    },

    generarOC(v) {
      return transaccion(() => {
        const s = buscar("solicitudes", v.solicitud);
        exigir(s, "No se encontró la solicitud.");
        exigir(s.estado === "Aprobada", "Solo se genera una orden de compra desde una solicitud aprobada.");
        exigir(proveedor(v.proveedor), "Elige un proveedor.");
        validarFecha(v.fecha, "fecha de la orden");
        validarFecha(v.fecha_prevista, "fecha prevista de entrega");
        exigir(v.fecha >= s.fecha, "La orden no puede ser anterior a la solicitud (" + s.fecha + ").");
        exigir(v.fecha_prevista >= v.fecha, "La entrega prevista no puede ser antes de la orden.");
        validarPositivo(v.precio_unit, "El precio unitario");
        const p = producto(s.producto);
        exigir(v.precio_unit <= p.costo_unit * 3, "El precio es más del triple del costo de referencia (S/ " + p.costo_unit + "). Revisa la cifra.");
        const o = {
          id: nuevoId("ordenes_compra", "OC", 4), solicitud: s.id, fecha: v.fecha, proveedor: v.proveedor,
          producto: s.producto, cantidad: s.cantidad, precio_unit: v.precio_unit,
          total: window.Calc.redondear(s.cantidad * v.precio_unit, 2), fecha_prevista: v.fecha_prevista,
          fecha_recepcion: null, estado: "Emitida",
        };
        D.ordenes_compra.push(o);
        s.estado = "Atendida";
        anotar("Orden de compra emitida", o.id + " · S/ " + o.total);
        return o;
      });
    },

    /** Recibir una OC: entrada al almacén + gasto + factura de compra. */
    recibirOC(v) {
      return transaccion(() => {
        const o = buscar("ordenes_compra", v.orden);
        exigir(o, "No se encontró la orden de compra.");
        exigir(o.estado === "Emitida", "Esta orden ya fue recibida o anulada.");
        validarFecha(v.fecha, "fecha de recepción");
        exigir(v.fecha >= o.fecha, "La recepción no puede ser antes de la orden (" + o.fecha + ").");
        exigir(v.factura && /^[A-Z0-9]{3,4}-\d{1,8}$/i.test(v.factura.trim()), "Escribe el número de factura con el formato F001-123.");
        const p = producto(o.producto);
        const prov = proveedor(o.proveedor);
        movAlmacen(v.fecha, o.producto, "Entrada", o.cantidad, o.id, "Recepción de compra");
        movFinanciero(v.fecha, "Gasto", "C02", "Compra " + p.nombre.toLowerCase() + " · " + o.id, o.total, v.factura.trim().toUpperCase());
        D.documentos.push({
          id: nuevoId("documentos", "DOC", 4), tipo: "Factura de compra", numero: v.factura.trim().toUpperCase(), fecha: v.fecha,
          area: "Compras", responsable: "T05", descripcion: "Factura de " + prov.razon_social, estado: "Registrado",
        });
        o.estado = "Recibida";
        o.fecha_recepcion = v.fecha;
        anotar("Orden recibida", o.id + " · entrada al almacén, gasto y factura registrados");
        return o;
      });
    },

    // --- Almacén ---
    movimientoManual(v) {
      return transaccion(() => {
        const p = producto(v.producto);
        exigir(p, "Elige un producto.");
        exigir(v.tipo === "Entrada" || v.tipo === "Salida", "Elige entrada o salida.");
        validarPositivo(v.cantidad, "La cantidad");
        validarFecha(v.fecha, "fecha");
        exigir(v.motivo && v.motivo.trim().length >= 5, "Explica el motivo (mínimo 5 caracteres).");
        if (v.tipo === "Salida") {
          const disp = disponible(v.producto, v.fecha);
          exigir(v.cantidad <= disp + 1e-9, "No hay stock suficiente de " + p.nombre + ": se pueden sacar como máximo " +
            window.Calc.redondear(Math.max(disp, 0), 3) + " " + p.unidad + " en esa fecha.");
        }
        const m = movAlmacen(v.fecha, v.producto, v.tipo, v.cantidad, "Ajuste", v.motivo.trim());
        anotar("Movimiento de almacén", m.id + " · " + v.tipo + " " + v.cantidad + " " + p.unidad + " de " + p.nombre);
        return m;
      });
    },

    // --- Operaciones ---
    nuevaOrdenProduccion(v) {
      return transaccion(() => {
        const p = producto(v.producto);
        exigir(p && p.tipo === "PT", "Elige un producto terminado.");
        validarPositivo(v.cantidad_programada, "La cantidad programada");
        exigir(Number.isInteger(v.cantidad_programada), "La cantidad programada debe ser un número entero de unidades.");
        validarFecha(v.fecha_creacion, "fecha de creación");
        validarFecha(v.fecha_programada, "fecha programada");
        exigir(v.fecha_programada >= v.fecha_creacion, "La fecha programada no puede ser antes de la creación.");
        exigir(trabajador(v.responsable), "Elige un responsable.");
        const o = {
          id: nuevoId("produccion", "OP", 3), fecha_creacion: v.fecha_creacion, fecha_programada: v.fecha_programada,
          producto: v.producto, responsable: v.responsable, cantidad_programada: v.cantidad_programada,
          cantidad_producida: 0, horas_hombre: 0, fecha_real: null, estado: "Programada",
        };
        D.produccion.push(o);
        anotar("Nueva orden de producción", o.id + " · " + p.nombre + " " + o.cantidad_programada);
        return o;
      });
    },

    /** Terminar una orden: consume insumos según la receta y da entrada al producto. */
    registrarProduccion(v) {
      return transaccion(() => {
        const o = buscar("produccion", v.orden);
        exigir(o, "No se encontró la orden.");
        exigir(o.estado !== "Terminada", "Esta orden ya está terminada.");
        validarPositivo(v.cantidad_producida, "La cantidad producida");
        exigir(Number.isInteger(v.cantidad_producida), "La cantidad producida debe ser un número entero.");
        exigir(v.cantidad_producida <= o.cantidad_programada * 1.1, "No se puede producir más del 110 % de lo programado (" + Math.floor(o.cantidad_programada * 1.1) + ").");
        validarPositivo(v.horas_hombre, "Las horas hombre");
        exigir(v.horas_hombre <= 400, "Las horas hombre parecen demasiadas para una orden. Revisa la cifra.");
        validarFecha(v.fecha_real, "fecha real");
        exigir(v.fecha_real >= o.fecha_creacion, "La fecha real no puede ser antes de crear la orden.");
        const faltan = [];
        for (const n of window.Calc.necesidadInsumos(D, o.producto, v.cantidad_producida)) {
          const disp = disponible(n.insumo, v.fecha_real);
          if (n.cantidad > disp + 1e-9) {
            const ins = producto(n.insumo);
            faltan.push(ins.nombre + ": se necesitan " + n.cantidad + " " + ins.unidad + " y hay " + window.Calc.redondear(Math.max(disp, 0), 3));
          }
        }
        exigir(faltan.length === 0, "No alcanzan los insumos. " + faltan.join("; ") + ".");
        for (const n of window.Calc.necesidadInsumos(D, o.producto, v.cantidad_producida)) {
          movAlmacen(v.fecha_real, n.insumo, "Salida", n.cantidad, o.id, "Consumo de producción");
        }
        movAlmacen(v.fecha_real, o.producto, "Entrada", v.cantidad_producida, o.id, "Ingreso de producción");
        o.cantidad_producida = v.cantidad_producida;
        o.horas_hombre = v.horas_hombre;
        o.fecha_real = v.fecha_real;
        o.estado = "Terminada";
        anotar("Producción registrada", o.id + " · " + v.cantidad_producida + " unidades");
        return o;
      });
    },

    iniciarOrden(id) {
      return transaccion(() => {
        const o = buscar("produccion", id);
        exigir(o && o.estado === "Programada", "Solo se inicia una orden programada.");
        o.estado = "En proceso";
        anotar("Orden en proceso", o.id);
        return o;
      });
    },

    // --- Corregir o anular (nunca se borra: queda el registro y el motivo) ---
    editarTarea(id, v) {
      return transaccion(() => {
        const t = buscar("tareas", id);
        exigir(t, "No se encontró la tarea.");
        exigir(t.estado !== "Completada", "Una tarea completada ya no se edita.");
        exigir(v.titulo && v.titulo.trim().length >= 5, "El título debe tener al menos 5 caracteres.");
        exigir(trabajador(v.responsable), "Elige un responsable.");
        exigir(["Alta", "Media", "Baja"].indexOf(v.prioridad) >= 0, "Elige la prioridad.");
        validarFecha(v.fecha_vencimiento, "fecha de vencimiento");
        exigir(v.fecha_vencimiento >= t.fecha_inicio, "El vencimiento no puede ser antes del inicio (" + t.fecha_inicio + ").");
        const cambios = [];
        if (t.titulo !== v.titulo.trim()) cambios.push("título");
        if (t.responsable !== v.responsable) cambios.push("responsable");
        if (t.prioridad !== v.prioridad) cambios.push("prioridad");
        if (t.fecha_vencimiento !== v.fecha_vencimiento) cambios.push("vencimiento " + t.fecha_vencimiento + " → " + v.fecha_vencimiento);
        exigir(cambios.length > 0, "No cambiaste ningún dato.");
        t.titulo = v.titulo.trim();
        t.responsable = v.responsable;
        t.area = trabajador(v.responsable).area;
        t.prioridad = v.prioridad;
        t.fecha_vencimiento = v.fecha_vencimiento;
        anotar("Tarea editada", t.id + " · " + cambios.join(", "));
        return t;
      });
    },

    anularMovimiento(id, motivo) {
      return transaccion(() => {
        const m = buscar("movimientos", id);
        exigir(m, "No se encontró el movimiento.");
        exigir(!m.anulado, "Este movimiento ya está anulado.");
        exigir(!/OC-\d+/.test(m.descripcion), "Este gasto viene de recibir una orden de compra: no se anula por separado, porque el almacén ya registró la entrada.");
        exigir(motivo && motivo.trim().length >= 5, "Explica el motivo de la anulación (mínimo 5 caracteres).");
        m.anulado = true;
        m.motivo_anulacion = motivo.trim();
        anotar("Movimiento anulado", m.id + " · S/ " + m.monto + " · " + m.motivo_anulacion);
        return m;
      });
    },

    anularOC(id, motivo) {
      return transaccion(() => {
        const o = buscar("ordenes_compra", id);
        exigir(o, "No se encontró la orden de compra.");
        exigir(o.estado === "Emitida", "Solo se anula una orden emitida que todavía no se recibió.");
        exigir(motivo && motivo.trim().length >= 5, "Explica el motivo de la anulación (mínimo 5 caracteres).");
        o.estado = "Anulada";
        o.motivo_anulacion = motivo.trim();
        const s = buscar("solicitudes", o.solicitud);
        if (s && s.estado === "Atendida") s.estado = "Aprobada";
        anotar("Orden de compra anulada", o.id + " · " + o.motivo_anulacion + (s ? " · la solicitud " + s.id + " vuelve a «Aprobada»" : ""));
        return o;
      });
    },

    anularOrdenProduccion(id, motivo) {
      return transaccion(() => {
        const o = buscar("produccion", id);
        exigir(o, "No se encontró la orden.");
        exigir(o.estado === "Programada" || o.estado === "En proceso", "Solo se anula una orden que no está terminada.");
        exigir(motivo && motivo.trim().length >= 5, "Explica el motivo de la anulación (mínimo 5 caracteres).");
        o.estado = "Anulada";
        o.motivo_anulacion = motivo.trim();
        anotar("Orden de producción anulada", o.id + " · " + o.motivo_anulacion);
        return o;
      });
    },
  };

  // ---------------------------------------------------------------
  // Copia de seguridad: descargar y cargar un archivo .json
  // ---------------------------------------------------------------
  const MARCA = "martsa04-sgao";

  function exportar() {
    return JSON.stringify({ sistema: MARCA, version: 1, exportado: new Date().toISOString(), datos: D }, null, 1);
  }

  /** Reemplaza los datos por los de una copia. Si el archivo no sirve, no cambia nada. */
  function importar(texto) {
    let o;
    try { o = JSON.parse(texto); } catch (e) { throw new Error("El archivo no es una copia válida (no es JSON)."); }
    exigir(o && o.sistema === MARCA && o.version === 1 && o.datos, "El archivo no es una copia de este sistema.");
    for (const tabla of Object.keys(window.DATOS_SEMILLA)) {
      if (Array.isArray(window.DATOS_SEMILLA[tabla])) exigir(Array.isArray(o.datos[tabla]), "A la copia le falta la tabla «" + tabla + "».");
    }
    D = o.datos;
    D.bitacora = Array.isArray(D.bitacora) ? D.bitacora : [];
    anotar("Copia cargada", "Archivo exportado el " + new Date(o.exportado).toLocaleString("es-PE"));
    guardar();
    return D;
  }

  cargar();

  window.Estado = {
    get D() { return D; },
    get persistente() { return persistente; },
    FECHA_MIN, FECHA_MAX,
    guardar, restablecer, exportar, importar, prepararMovimientos, buscar, producto, trabajador, proveedor, categoria, disponible,
    Acciones,
  };
})();
