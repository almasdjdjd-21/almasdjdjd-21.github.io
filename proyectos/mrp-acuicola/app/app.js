// App del sistema MRP digital: requerimiento -> aprobación -> despacho -> Kardex -> MRP
// Guarda todo en el navegador (localStorage). Sin servidor, sin licencias.
(function () {
  const D = window.DATOS;
  const CLAVE = "mrp-acuicola-v1";
  const $ = function (id) { return document.getElementById(id); };
  const fmt = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 });
  const fmt2 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const soles = function (x) { return "S/ " + fmt2.format(x); };
  const mat = function (c) { return D.materiales.find(function (m) { return m.codigo === c; }); };
  const act = function (c) { return D.actividades.find(function (a) { return a.codigo === c; }); };
  const esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  const PLURAL = { "línea": "líneas", "corral": "corrales", "Unidad": "unidades", "Kilo": "kg", "Braza": "brazas" };
  const plural = function (u, n) { return n === 1 && u !== "Kilo" ? u.toLowerCase() : (PLURAL[u] || u + "s"); };
  const ahora = function () { return new Date().toISOString(); };
  const horaTxt = function (iso) { const d = new Date(iso); return d.toLocaleDateString("es-PE") + " " + d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }); };

  // ---------------- Estado ----------------
  function estadoInicial() {
    const inicio = D.semanas[0].fecha + "T07:00:00";
    const e = { movimientos: [], requerimientos: [], mps: JSON.parse(JSON.stringify(D.mps)), seq: 0 };
    D.materiales.forEach(function (m) {
      e.movimientos.push({ fecha: inicio, codigo: m.codigo, tipo: "Saldo inicial", cantidad: m.stock_inicial,
                           costo: m.costo, doc: "INV-INICIAL", por: "Almacén" });
    });
    // Un requerimiento de ejemplo esperando aprobación
    e.seq = 1;
    e.requerimientos.push({ id: "REQ-0001", creado: ahora(), operario: "Operario de campo 2", lugar: "Corral 3",
      actividad: "COS", unidades: 1, items: MRP.materialesDeActividad("COS", 1, D.bom, D.materiales),
      estado: "Pendiente", historial: [{ estado: "Pendiente", fecha: ahora(), por: "Operario de campo 2" }] });
    return e;
  }
  let E;
  try { E = JSON.parse(localStorage.getItem(CLAVE)) || estadoInicial(); } catch (err) { E = estadoInicial(); }
  function guardar() { localStorage.setItem(CLAVE, JSON.stringify(E)); pintar(); }

  function aviso(t) { const m = $("mensaje"); m.textContent = t; m.style.display = "block"; clearTimeout(aviso.t); aviso.t = setTimeout(function () { m.style.display = "none"; }, 2600); }

  // ---------------- Kardex (costo promedio ponderado, igual que Python) ----------------
  function kardexDe(codigo) {
    let cant = 0, valor = 0, prom = 0;
    return E.movimientos.filter(function (m) { return m.codigo === codigo; }).map(function (m) {
      let ent = 0, sal = 0, vm;
      if (m.tipo === "Saldo inicial" || m.tipo === "Ingreso") { ent = m.cantidad; vm = m.cantidad * m.costo; }
      else if (m.tipo === "Retorno") { ent = m.cantidad; vm = m.cantidad * prom; }
      else { sal = m.cantidad; vm = -m.cantidad * prom; }
      cant += ent - sal; valor += vm; if (cant > 0) prom = valor / cant;
      return Object.assign({}, m, { entrada: ent, salida: sal, saldo: cant, prom: prom, valor: valor });
    });
  }
  function stock(codigo) { const k = kardexDe(codigo); return k.length ? k[k.length - 1].saldo : 0; }
  function reservado(codigo) { // aprobado pero aún no despachado
    return E.requerimientos.filter(function (r) { return r.estado === "Aprobada"; })
      .reduce(function (s, r) { const it = r.items.find(function (i) { return i.codigo === codigo; }); return s + (it ? it.cantidad : 0); }, 0);
  }

  // ---------------- Indicadores ----------------
  function pintarIndicadores() {
    const reqs = E.requerimientos;
    const pend = reqs.filter(function (r) { return r.estado === "Pendiente"; }).length;
    const aprob = reqs.filter(function (r) { return r.estado === "Aprobada"; }).length;
    const desp = reqs.filter(function (r) { return r.estado === "Despachada"; });
    const mins = desp.map(function (r) { return (new Date(r.historial[r.historial.length - 1].fecha) - new Date(r.creado)) / 60000; });
    const prom = mins.length ? mins.reduce(function (a, b) { return a + b; }, 0) / mins.length : null;
    const bajo = D.materiales.filter(function (m) { return stock(m.codigo) < m.ss; }).length;
    const valor = D.materiales.reduce(function (s, m) { const k = kardexDe(m.codigo); return s + (k.length ? k[k.length - 1].valor : 0); }, 0);
    const tiles = [
      ["Requerimientos", fmt.format(reqs.length), pend + " por aprobar · " + aprob + " por despachar"],
      ["Tiempo de atención", prom === null ? "—" : fmt2.format(prom) + " min", "Promedio desde el pedido hasta el despacho (meta: 21 min; antes 55)"],
      ["Materiales bajo stock de seguridad", fmt.format(bajo), bajo ? "Revisar Planificación" : "Todo en orden"],
      ["Valor del inventario", soles(valor), "Según Kardex, costo promedio"],
    ];
    $("indicadores").innerHTML = tiles.map(function (t) {
      return '<div class="kpi"><div class="etiqueta">' + t[0] + '</div><div class="valor">' + t[1] + '</div><div class="nota">' + t[2] + "</div></div>";
    }).join("");
  }

  // ---------------- Operario ----------------
  let itemsBorrador = [];
  function recalcularBorrador() {
    const a = $("op-actividad").value, u = Math.max(1, parseInt($("op-unidades").value || "1", 10));
    $("op-unidad-txt").textContent = "Cantidad de " + plural(act(a).unidad, 2);
    itemsBorrador = MRP.materialesDeActividad(a, u, D.bom, D.materiales);
    pintarBorrador();
  }
  function pintarBorrador() {
    $("op-items").innerHTML = "<tr><th>Código</th><th>Material</th><th class='num'>Cantidad</th><th>Unidad</th><th class='num'>Stock</th></tr>" +
      itemsBorrador.map(function (it, i) {
        const m = mat(it.codigo), s = stock(it.codigo);
        return "<tr><td>" + it.codigo + "</td><td>" + esc(m.descripcion) + "</td><td class='num'><input class='celda' type='number' min='0' data-i='" + i + "' value='" + it.cantidad + "'></td><td>" + m.unidad +
          "</td><td class='num'>" + fmt.format(s) + (s < it.cantidad ? " <span class='chip mal'>falta</span>" : "") + "</td></tr>";
      }).join("");
    $("op-items").querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("change", function () { itemsBorrador[+inp.dataset.i].cantidad = Math.max(0, parseInt(inp.value || "0", 10)); });
    });
  }
  function enviar() {
    const items = itemsBorrador.filter(function (i) { return i.cantidad > 0; });
    if (!items.length) { aviso("Agrega al menos un material"); return; }
    E.seq += 1;
    const id = "REQ-" + String(E.seq).padStart(4, "0"), quien = $("op-nombre").value || "Operario";
    E.requerimientos.unshift({ id: id, creado: ahora(), operario: quien, lugar: $("op-lugar").value, actividad: $("op-actividad").value,
      unidades: parseInt($("op-unidades").value, 10), items: items, estado: "Pendiente",
      historial: [{ estado: "Pendiente", fecha: ahora(), por: quien }] });
    guardar(); recalcularBorrador(); aviso(id + " enviado al supervisor");
  }

  const CHIP = { Pendiente: "aviso", Aprobada: "info", Despachada: "bien", Rechazada: "mal" };
  function tarjeta(r, botones) {
    const a = act(r.actividad);
    const filas = r.items.map(function (it) {
      const m = mat(it.codigo), s = stock(it.codigo);
      return "<tr><td>" + it.codigo + "</td><td>" + esc(m.descripcion) + "</td><td class='num'>" + fmt.format(it.cantidad) + " " + plural(m.unidad, it.cantidad) +
        "</td><td class='num'>" + fmt.format(s) + "</td><td>" + (r.estado === "Despachada" || r.estado === "Rechazada" ? "" : (s >= it.cantidad ? "<span class='chip bien'>hay stock</span>" : "<span class='chip mal'>falta " + fmt.format(it.cantidad - s) + "</span>")) + "</td></tr>";
    }).join("");
    const hist = r.historial.map(function (h) { return h.estado + " (" + horaTxt(h.fecha) + ", " + esc(h.por) + (h.nota ? ": " + esc(h.nota) : "") + ")"; }).join(" → ");
    return "<div class='tarjeta-req'><div class='cab'><b>" + r.id + " · " + esc(a.nombre) + " · " + r.unidades + " " + plural(a.unidad, r.unidades) + " · " + esc(r.lugar) +
      "</b><span class='chip " + CHIP[r.estado] + "'>" + r.estado + "</span></div>" +
      "<div class='tabla-scroll'><table><tr><th>Código</th><th>Material</th><th class='num'>Pedido</th><th class='num'>Stock</th><th></th></tr>" + filas + "</table></div>" +
      "<div class='sub' style='font-size:13px;margin-top:6px'>" + hist + "</div>" + (botones || "") + "</div>";
  }
  function lista(id, filtro, botonesFn, vacio) {
    const rs = E.requerimientos.filter(filtro);
    $(id).innerHTML = rs.length ? rs.map(function (r) { return tarjeta(r, botonesFn ? botonesFn(r) : ""); }).join("") : "<div class='vacio'>" + vacio + "</div>";
  }

  // ---------------- Supervisor y almacén ----------------
  function cambiarEstado(id, estado, por, nota) {
    const r = E.requerimientos.find(function (x) { return x.id === id; });
    r.estado = estado; r.historial.push({ estado: estado, fecha: ahora(), por: por, nota: nota || "" });
  }
  function despachar(id) {
    const r = E.requerimientos.find(function (x) { return x.id === id; });
    const falta = r.items.filter(function (it) { return stock(it.codigo) < it.cantidad; });
    if (falta.length) { aviso("No hay stock suficiente de " + falta.map(function (f) { return f.codigo; }).join(", ") + ". Registra el ingreso primero."); return; }
    r.items.forEach(function (it) {
      E.movimientos.push({ fecha: ahora(), codigo: it.codigo, tipo: "Salida", cantidad: it.cantidad, doc: r.id, por: "Almacén" });
    });
    cambiarEstado(id, "Despachada", "Almacén");
    guardar(); aviso(r.id + " despachado y descontado del Kardex");
  }

  function registrarIngreso() {
    const c = $("ing-material").value, q = parseInt($("ing-cantidad").value, 10), costo = parseFloat($("ing-costo").value);
    if (!(q > 0) || !(costo >= 0)) { aviso("Revisa cantidad y costo"); return; }
    E.movimientos.push({ fecha: ahora(), codigo: c, tipo: "Ingreso", cantidad: q, costo: costo, doc: $("ing-doc").value || "Sin documento", por: "Almacén" });
    guardar(); aviso("Ingreso registrado: " + q + " de " + c);
  }
  function registrarRetorno() {
    const c = $("ret-material").value, q = parseInt($("ret-cantidad").value, 10);
    if (!(q > 0)) { aviso("Revisa la cantidad"); return; }
    E.movimientos.push({ fecha: ahora(), codigo: c, tipo: "Retorno", cantidad: q, doc: $("ret-doc").value || "Retorno", por: "Almacén" });
    guardar(); aviso("Retorno registrado");
  }

  // ---------------- Planificación (MRP) ----------------
  function calcularMRP() {
    return D.materiales.map(function (m) {
      // disponible = stock del Kardex menos lo ya aprobado para despachar
      return Object.assign(MRP.mrpMaterial(m, stock(m.codigo) - reservado(m.codigo), E.mps, D.bom, D.recepciones, D.semanas.length), { mat: m });
    });
  }
  function pintarPlanificacion() {
    const res = calcularMRP();
    // pedidos de la semana 1 + vencidos
    const pedir = [];
    res.forEach(function (r) {
      r.vencidas.forEach(function (v) { pedir.push({ r: r, q: v.cantidad, llega: v.semana_necesaria, urgente: true }); });
      if (r.liberacion[0]) {
        const llega = 1 + r.plazo;
        pedir.push({ r: r, q: r.liberacion[0], llega: llega, urgente: false });
      }
    });
    $("pla-pedir").innerHTML = "<tr><th>Código</th><th>Material</th><th class='num'>Cantidad</th><th>Se necesita en</th><th class='num'>Costo estimado</th><th>Estado</th></tr>" +
      (pedir.length ? pedir.map(function (p) {
        return "<tr><td>" + p.r.codigo + "</td><td>" + esc(p.r.mat.descripcion) + "</td><td class='num'>" + fmt.format(p.q) + " " + plural(p.r.mat.unidad, p.q) + "</td><td>Semana " + p.llega +
          "</td><td class='num'>" + soles(p.q * p.r.mat.costo) + "</td><td>" + (p.urgente ? "<span class='chip mal'>Urgente: llegará tarde</span>" : "<span class='chip info'>Pedir esta semana</span>") + "</td></tr>";
      }).join("") : "<tr><td colspan='6' class='vacio'>No hay pedidos para esta semana.</td></tr>");

    // MPS editable
    let h = "<tr><th>Actividad</th>" + D.semanas.map(function (s) { return "<th class='num'>S" + s.n + "</th>"; }).join("") + "</tr>";
    D.actividades.forEach(function (a) {
      h += "<tr><td>" + esc(a.nombre) + " <span class='sub'>(" + plural(a.unidad, 2) + ")</span></td>" + E.mps[a.codigo].map(function (v, s) {
        return "<td class='num'><input class='celda' type='number' min='0' data-a='" + a.codigo + "' data-s='" + s + "' value='" + v + "'></td>";
      }).join("") + "</tr>";
    });
    $("pla-mps").innerHTML = h;
    $("pla-mps").querySelectorAll("input").forEach(function (inp) {
      inp.addEventListener("change", function () { E.mps[inp.dataset.a][+inp.dataset.s] = Math.max(0, parseInt(inp.value || "0", 10)); guardar(); });
    });

    // Detalle
    const r = res.find(function (x) { return x.codigo === $("pla-material").value; }) || res[0];
    const filas = [["Necesidad bruta", r.bruta], ["Pedidos ya en camino", r.programadas], ["Disponible proyectado", r.disponible],
      ["Necesidad neta", r.neta], ["Compra planificada (llega)", r.recepcion_planificada], ["Hacer el pedido", r.liberacion]];
    $("pla-detalle").innerHTML = "<tr><th>Plazo " + r.plazo + " sem. · stock seg. " + r.ss + "</th>" + D.semanas.map(function (s) { return "<th class='num'>S" + s.n + "</th>"; }).join("") + "</tr>" +
      filas.map(function (f) {
        return "<tr><td>" + f[0] + "</td>" + f[1].map(function (v) {
          const bajo = f[0] === "Disponible proyectado" && v < r.ss;
          return "<td class='num'" + (bajo ? " style='color:var(--mal);font-weight:700'" : "") + ">" + (v ? fmt.format(v) : "·") + "</td>";
        }).join("") + "</tr>";
      }).join("");
  }

  // ---------------- Kardex ----------------
  function pintarKardex() {
    $("kx-stock").innerHTML = "<tr><th>Código</th><th>Material</th><th class='num'>Saldo</th><th class='num'>Stock seg.</th><th class='num'>Costo prom.</th><th class='num'>Valor</th><th>Estado</th></tr>" +
      D.materiales.map(function (m) {
        const k = kardexDe(m.codigo), u = k[k.length - 1];
        return "<tr><td>" + m.codigo + "</td><td>" + esc(m.descripcion) + "</td><td class='num'>" + fmt.format(u.saldo) + "</td><td class='num'>" + m.ss + "</td><td class='num'>" + soles(u.prom) +
          "</td><td class='num'>" + soles(u.valor) + "</td><td>" + (u.saldo < m.ss ? "<span class='chip mal'>Reponer</span>" : "<span class='chip bien'>OK</span>") + "</td></tr>";
      }).join("");
    const k = kardexDe($("kx-material").value);
    $("kx-movs").innerHTML = "<tr><th>Fecha</th><th>Tipo</th><th>Documento</th><th>Responsable</th><th class='num'>Entrada</th><th class='num'>Salida</th><th class='num'>Saldo</th><th class='num'>Costo prom.</th><th class='num'>Valor</th></tr>" +
      k.slice().reverse().map(function (x) {
        return "<tr><td>" + horaTxt(x.fecha) + "</td><td>" + x.tipo + "</td><td>" + esc(x.doc) + "</td><td>" + esc(x.por) + "</td><td class='num'>" + (x.entrada ? fmt.format(x.entrada) : "") +
          "</td><td class='num'>" + (x.salida ? fmt.format(x.salida) : "") + "</td><td class='num'>" + fmt.format(x.saldo) + "</td><td class='num'>" + soles(x.prom) + "</td><td class='num'>" + soles(x.valor) + "</td></tr>";
      }).join("");
  }
  function descargarCSV() {
    const filas = [["fecha", "codigo", "material", "tipo", "documento", "responsable", "entrada", "salida", "saldo", "costo_promedio", "valor"]];
    D.materiales.forEach(function (m) {
      kardexDe(m.codigo).forEach(function (x) {
        filas.push([x.fecha, x.codigo, m.descripcion, x.tipo, x.doc, x.por, x.entrada, x.salida, x.saldo, x.prom.toFixed(4), x.valor.toFixed(2)]);
      });
    });
    const csv = "﻿" + filas.map(function (f) { return f.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "kardex.csv"; a.click();
  }

  // ---------------- Pintar todo ----------------
  function pintar() {
    pintarIndicadores();
    pintarBorrador();
    lista("op-lista", function () { return true; }, null, "Todavía no hay requerimientos.");
    lista("sup-lista", function (r) { return r.estado === "Pendiente"; }, function (r) {
      return "<div class='acciones'><button class='primario' data-aprobar='" + r.id + "'>Aprobar</button><button class='peligro' data-rechazar='" + r.id + "'>Rechazar</button></div>";
    }, "No hay requerimientos por aprobar.");
    lista("alm-lista", function (r) { return r.estado === "Aprobada"; }, function (r) {
      return "<div class='acciones'><button class='primario' data-despachar='" + r.id + "'>Despachar</button></div>";
    }, "No hay requerimientos aprobados por despachar.");
    pintarPlanificacion();
    pintarKardex();
  }

  function mostrarVista(nombre) {
    if (!$("vista-" + nombre)) nombre = "operario";
    document.querySelectorAll("#pestanas button").forEach(function (x) { x.classList.toggle("activa", x.dataset.vista === nombre); });
    document.querySelectorAll(".vista").forEach(function (v) { v.hidden = v.id !== "vista-" + nombre; });
  }

  // Para pruebas automáticas (web/app/prueba_flujo.html)
  window.APP = { estado: function () { return E; }, enviar: enviar, cambiarEstado: cambiarEstado, despachar: despachar,
                 guardar: guardar, stock: stock, kardexDe: kardexDe, calcularMRP: calcularMRP, reiniciar: function () { E = estadoInicial(); guardar(); } };

  // ---------------- Eventos ----------------
  document.addEventListener("click", function (ev) {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.vista) {
      mostrarVista(b.dataset.vista);
      history.replaceState(null, "", "#" + b.dataset.vista);
    } else if (b.dataset.aprobar) { cambiarEstado(b.dataset.aprobar, "Aprobada", "Supervisor"); guardar(); aviso(b.dataset.aprobar + " aprobado: pasa a almacén"); }
    else if (b.dataset.rechazar) {
      const nota = prompt("Motivo del rechazo:", "Cantidad mayor a la necesaria");
      if (nota !== null) { cambiarEstado(b.dataset.rechazar, "Rechazada", "Supervisor", nota); guardar(); }
    } else if (b.dataset.despachar) despachar(b.dataset.despachar);
  });
  $("op-enviar").addEventListener("click", enviar);
  $("op-actividad").addEventListener("change", recalcularBorrador);
  $("op-unidades").addEventListener("input", recalcularBorrador);
  $("ing-guardar").addEventListener("click", registrarIngreso);
  $("ret-guardar").addEventListener("click", registrarRetorno);
  $("ing-material").addEventListener("change", function () { $("ing-costo").value = mat($("ing-material").value).costo; });
  $("pla-material").addEventListener("change", pintarPlanificacion);
  $("kx-material").addEventListener("change", pintarKardex);
  $("kx-csv").addEventListener("click", descargarCSV);
  $("reiniciar").addEventListener("click", function () {
    if (confirm("¿Borrar los datos de prueba y empezar de nuevo?")) { E = estadoInicial(); guardar(); recalcularBorrador(); aviso("Demo reiniciada"); }
  });

  // ---------------- Inicio ----------------
  $("nombre-empresa").textContent = D.empresa;
  $("op-actividad").innerHTML = D.actividades.map(function (a) { return "<option value='" + a.codigo + "'>" + esc(a.nombre) + "</option>"; }).join("");
  document.querySelectorAll(".sel-material").forEach(function (s) {
    s.innerHTML = D.materiales.map(function (m) { return "<option value='" + m.codigo + "'>" + m.codigo + " · " + esc(m.descripcion) + "</option>"; }).join("");
  });
  $("ing-costo").value = D.materiales[0].costo;
  recalcularBorrador();
  pintar();
  mostrarVista(location.hash.slice(1));
})();
