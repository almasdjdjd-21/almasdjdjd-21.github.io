// Portal de inflación — dibuja las tarjetas, gráficos, tabla y fichas
// usando los datos de data/datos.js (variable window.DATOS).

const D = window.DATOS;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
  "setiembre", "octubre", "noviembre", "diciembre"];

// ---------- Ayudas de formato ----------
const pct = (v, dec = 2) => (v === null || v === undefined) ? "—" : v.toFixed(dec).replace(".", ",") + "%";
const mesCorto = (f) => `${MESES[+f.slice(5, 7) - 1]} ${f.slice(0, 4)}`;
const mesLargo = (f) => `${MESES_LARGOS[+f.slice(5, 7) - 1]} ${f.slice(0, 4)}`;
const color = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

const meses = D.mensual;
const ultimo = meses[meses.length - 1];
// Último mes que tiene dato de subyacente (el BCRP publica un mes después que el INEI)
const ultimoSub = [...meses].reverse().find((m) => m.subyacente_12m !== null);

// ---------- 1. Tarjetas ----------
function estadoMeta(pos) {
  if (pos === "Encima") return '<span class="estado encima">▲ Encima de la meta</span>';
  if (pos === "Debajo") return '<span class="estado">▼ Debajo de la meta</span>';
  return '<span class="estado dentro">● Dentro de la meta</span>';
}

function tarjetas() {
  document.getElementById("actualizado").textContent =
    `Último dato: ${mesLargo(ultimo.fecha)} · Actualizado el ${D.generado.split("-").reverse().join("/")}`;
  const items = [
    { etiqueta: "Inflación últimos 12 meses", valor: pct(ultimo.inflacion_12m), detalle: estadoMeta(ultimo.posicion_meta) + " (1% a 3%)" },
    { etiqueta: `Inflación de ${MESES_LARGOS[+ultimo.fecha.slice(5, 7) - 1]}`, valor: pct(ultimo.inflacion_mensual), detalle: "Respecto al mes anterior" },
    { etiqueta: `Acumulada en ${ultimo.fecha.slice(0, 4)}`, valor: pct(ultimo.inflacion_acumulada), detalle: "Desde diciembre del año anterior" },
    { etiqueta: "Inflación subyacente (12 meses)", valor: pct(ultimoSub.subyacente_12m), detalle: `Tendencia de fondo · dato de ${mesLargo(ultimoSub.fecha)}` },
  ];
  document.getElementById("tarjetas").innerHTML = items.map((t) => `
    <article class="tarjeta">
      <p class="etiqueta">${t.etiqueta}</p>
      <p class="valor">${t.valor}</p>
      <p class="detalle">${t.detalle}</p>
    </article>`).join("");
}

// ---------- Opciones comunes de Chart.js ----------
function opcionesBase({ leyenda = false } = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: "index", intersect: false }, // tooltip de todas las series del mes
    plugins: {
      legend: {
        display: leyenda, position: "top", align: "start",
        labels: { color: color("--texto-2"), boxWidth: 12, boxHeight: 2, usePointStyle: false,
                  filter: (item) => !item.text.startsWith("Meta") },
      },
      tooltip: {
        callbacks: {
          title: (items) => mesLargo(items[0].label),
          label: (c) => c.dataset.label.startsWith("Meta") ? null : ` ${c.dataset.label}: ${pct(c.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: color("--eje") },
        ticks: { color: color("--texto-2"), maxRotation: 0, autoSkip: true, maxTicksLimit: 8,
                 callback: function (v) { return mesCorto(this.getLabelForValue(v)); } },
      },
      y: {
        grid: { color: color("--rejilla") },
        border: { display: false },
        ticks: { color: color("--texto-2"), callback: (v) => v.toString().replace(".", ",") + "%" },
      },
    },
  };
}

const linea = (etiqueta, datos, variable) => ({
  label: etiqueta, data: datos, borderColor: color(variable), backgroundColor: color(variable),
  borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2,
  pointHoverBorderColor: color("--superficie"), tension: 0,
});

// ---------- 2. Inflación 12 meses vs meta ----------
let graficoMeta;
function dibujarMeta(anios) {
  const desde = anios ? `${+ultimo.fecha.slice(0, 4) - anios}${ultimo.fecha.slice(4)}` : "0000";
  const datos = meses.filter((m) => m.fecha > desde && m.inflacion_12m !== null);
  const etiquetas = datos.map((m) => m.fecha);
  const config = {
    type: "line",
    data: {
      labels: etiquetas,
      datasets: [
        // Franja de la meta: se rellena entre la línea de 3% y la de 1%
        { label: "Meta máx.", data: datos.map(() => D.meta.max), borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: "+1", backgroundColor: color("--meta") },
        { label: "Meta mín.", data: datos.map(() => D.meta.min), borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: false },
        linea("Inflación 12 meses", datos.map((m) => m.inflacion_12m), "--serie-1"),
      ],
    },
    options: opcionesBase(),
  };
  if (graficoMeta) graficoMeta.destroy();
  graficoMeta = new Chart(document.getElementById("g-meta"), config);
}

function lecturaMeta() {
  // ¿Cuántos meses seguidos lleva en la misma posición respecto a la meta?
  let racha = 0;
  for (let i = meses.length - 1; i >= 0 && meses[i].posicion_meta === ultimo.posicion_meta; i--) racha++;
  const pos = { Encima: "por encima del", Dentro: "dentro del", Debajo: "por debajo del" }[ultimo.posicion_meta];
  const hace12 = meses[meses.length - 13];
  document.getElementById("lectura-meta").innerHTML =
    `En <strong>${mesLargo(ultimo.fecha)}</strong> la inflación de 12 meses fue <strong>${pct(ultimo.inflacion_12m)}</strong>, ` +
    `${pos} rango meta, y lleva <strong>${racha} ${racha === 1 ? "mes" : "meses"} seguidos</strong> así. ` +
    `Hace un año era ${pct(hace12.inflacion_12m)}.`;
}

function filtroPeriodo() {
  document.querySelectorAll(".filtro button").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll(".filtro button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      boton.setAttribute("aria-pressed", "true");
      dibujarMeta(+boton.dataset.anios);
    });
  });
}

// ---------- 3. Componentes ----------
function dibujarComponentes() {
  const datos = meses.filter((m) => m.subyacente_12m !== null);
  new Chart(document.getElementById("g-comp"), {
    type: "line",
    data: {
      labels: datos.map((m) => m.fecha),
      datasets: [
        linea("Inflación total", datos.map((m) => m.inflacion_12m), "--serie-1"),
        linea("Subyacente", datos.map((m) => m.subyacente_12m), "--serie-2"),
        linea("Sin alimentos y energía", datos.map((m) => m.sin_alim_energia_12m), "--serie-3"),
      ],
    },
    options: opcionesBase({ leyenda: true }),
  });
}

// ---------- 4. Mensual (barras) ----------
function dibujarMensual() {
  const datos = meses.slice(-24);
  const opciones = opcionesBase();
  opciones.interaction = { mode: "index", intersect: false };
  new Chart(document.getElementById("g-mensual"), {
    type: "bar",
    data: {
      labels: datos.map((m) => m.fecha),
      datasets: [{
        label: "Inflación mensual", data: datos.map((m) => m.inflacion_mensual),
        backgroundColor: color("--serie-1"), borderRadius: 4, borderSkipped: "start",
        categoryPercentage: 0.8, barPercentage: 0.9,
      }],
    },
    options: opciones,
  });
}

// ---------- 5. Lima vs nacional ----------
function dibujarNacional() {
  const datos = meses.filter((m) => m.ipc_nacional_12m !== null);
  new Chart(document.getElementById("g-nac"), {
    type: "line",
    data: {
      labels: datos.map((m) => m.fecha),
      datasets: [
        linea("Lima Metropolitana", datos.map((m) => m.inflacion_12m), "--serie-1"),
        linea("Nacional", datos.map((m) => m.ipc_nacional_12m), "--serie-2"),
      ],
    },
    options: opcionesBase({ leyenda: true }),
  });
}

// ---------- 6. Tabla anual ----------
function tablaAnual() {
  const filas = [...D.anual].reverse().map((a) => `
    <tr class="${a.anio_completo ? "" : "parcial"}">
      <th scope="row">${a.anio}${a.anio_completo ? "" : ` (hasta ${mesCorto(a.ultimo_mes + "-01")})`}</th>
      <td class="num">${pct(a.inflacion_anual)}</td>
      <td class="num">${pct(a.inflacion_promedio)}</td>
      <td class="num">${pct(a.subyacente_dic)}</td>
      <td class="num">${a.meses_encima_meta}</td>
      <td class="num">${a.meses_dentro_meta}</td>
      <td class="num">${a.meses_debajo_meta}</td>
    </tr>`).join("");
  document.querySelector("#tabla-anual tbody").innerHTML = filas;
}

// ---------- 7. Fichas ----------
function fichas() {
  const texto = (v) => (v === null || v === undefined) ? "—" : String(v);
  document.getElementById("fichas").innerHTML = D.fichas.map((f) => `
    <article class="ficha">
      <h3>${texto(f.indicador)}</h3>
      <span class="chip">${f.id} · ${texto(f.estado)}</span>
      <p>${texto(f.definicion)}</p>
      <dl>
        <dt>Unidad</dt><dd>${texto(f.unidad)}</dd>
        <dt>Frecuencia</dt><dd>${texto(f.frecuencia)}</dd>
        <dt>Fuente</dt><dd>${f.enlace ? `<a href="${f.enlace}" target="_blank" rel="noopener">${texto(f.fuente)}</a>` : texto(f.fuente)}</dd>
        <dt>Código</dt><dd>${texto(f.codigo)}</dd>
        <dt>Desde</dt><dd>${texto(f.desde)}</dd>
      </dl>
    </article>`).join("");
}

// ---------- Inicio ----------
tarjetas();
dibujarMeta(0);
lecturaMeta();
filtroPeriodo();
dibujarComponentes();
dibujarMensual();
dibujarNacional();
tablaAnual();
fichas();
