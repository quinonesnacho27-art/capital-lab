"use strict";
// Marea: panel del bot. data.js trae todo cada hora; vivo.json trae posiciones y titulares cada 15 min;
// los precios se leen en vivo desde Binance. Los montos del bot vienen en USDT.

// ── Utilidades ───────────────────────────────────────────────────────
const B = window.BOT, $ = id => document.getElementById(id);
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const AJ = { moneda: leer("moneda") || "clp", tema: leer("tema") || "auto", inicio: leer("inicio") || "hoy", cada: leer("cada") || "10", ocultar: leer("ocultar") === "1" };
const menos = "−";
const pesos = v => "$" + Math.round(Math.abs(v)).toLocaleString("es-CL");
const pesosS = v => (Math.round(v) >= 0 ? "+" : menos) + pesos(v);
const usdt = v => Math.abs(v).toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " USDT";
const din = u => AJ.ocultar ? "•••••" : AJ.moneda === "clp" ? pesos(u * B.dolar) : usdt(u);
const dinS = u => AJ.ocultar ? "•••" : AJ.moneda === "clp" ? pesosS(u * B.dolar) : (u >= -0.004 ? "+" : menos) + usdt(u);
const pct = (v, d = 1) => v == null || !isFinite(v) ? "—" : (v > 0.00001 ? "+" : v < -0.00001 ? menos : "") + Math.abs(v * 100).toFixed(d).replace(".", ",") + "%";
const pctN = (v, d = 1) => v == null || !isFinite(v) ? "—" : Math.abs(v * 100).toFixed(d).replace(".", ",") + "%";   // sin signo
const tono = v => v > 0 ? "sube" : v < 0 ? "baja" : "";
const col = (v, t) => `<span class="${tono(v)}">${t}</span>`;
const num = v => Number(v).toLocaleString("es-CL", { maximumSignificantDigits: Math.abs(v) >= 10000 ? 5 : 4 });
const nom = s => s.split("/")[0];
const LOCAL = { hour: "2-digit", minute: "2-digit", hour12: false };
const hora = t => new Date(t).toLocaleTimeString("es-CL", LOCAL);
const dia = t => new Date(t).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
const duracion = seg => { const h = seg / 3600; return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 24 ? `${Math.round(h)} h` : `${Math.floor(h / 24)} d ${Math.round(h % 24)} h`; };
const par = (t, v, s = "") => `<div><span class="t">${t}</span><span class="v">${v}</span>${s ? `<span class="s">${s}</span>` : ""}</div>`;
const OK = `<svg viewBox="0 0 24 24" fill="none" stroke="var(--sube)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" role="img" aria-label="Se cumple"><path d="M5 12.500 10 17.500 19 7"/></svg>`;
const NO = `<svg viewBox="0 0 24 24" fill="none" stroke="var(--baja)" stroke-width="2.4" stroke-linecap="round" width="20" height="20" role="img" aria-label="No se cumple"><path d="M7 7l10 10M17 7 7 17"/></svg>`;
const OJO = `<svg viewBox="0 0 24 24" fill="none" stroke="var(--aviso)" stroke-width="2.200" stroke-linecap="round" width="20" height="20" role="img" aria-label="Prometedor"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.600"/></svg>`;
const li = (icono, t) => `<li>${icono}<span>${t}</span></li>`;
const FL = { corto: `<svg viewBox="0 0 12 12"><path d="M1 3h10L6 10z"/></svg>`, largo: `<svg viewBox="0 0 12 12"><path d="M1 9h10L6 2z"/></svg>` };

// Fila de botones donde se elige uno. Devuelve la función que la vuelve a pintar.
function opciones(el, lista, actual, alElegir) {
  if (typeof el === "string") el = $(el);
  el.innerHTML = lista.map(([v, t]) => `<button type="button" class="op-b" data-v="${esc(v)}" aria-pressed="${v === actual()}">${esc(t)}</button>`).join("");
  el.onclick = ev => { const b = ev.target.closest("button"); if (!b) return;
    alElegir(b.dataset.v); el.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.v === actual())); };
}
// Dedo o ratón sobre un gráfico: f(fracción 0..1) al tocar, fin() al soltar.
function arrastre(el, f, fin) {
  const mover = ev => { const r = el.getBoundingClientRect(); f(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width))); };
  el.onpointerdown = mover; el.onpointermove = mover; el.onpointerleave = fin; el.onpointercancel = fin;
}
const redondo = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
const ancho = el => Math.max(280, el.clientWidth || 340);

// ── Datos ────────────────────────────────────────────────────────────
let R = B.corto_real && B.corto_real.activo ? B.corto_real : null, BO = B.bolsa || null;     // BO: acciones y oro
const T0 = B.tendencia || { detalle: {}, ranking: [] }, SIMB = Object.keys(B.velas), BTC = "BTC/USDT";
let TIT = { lista: B.titulares || [], ts: null }, IA_OK = B.ia.conectada, TS_VIVO = B.generado_ts;
async function traer(url) { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); }
async function traerVivoBot() {     // posiciones y titulares, publicados cada 15 minutos
  try {
    const v = await traer("vivo.json?t=" + Math.floor(Date.now() / 60000));
    TIT = { lista: v.titulares || [], ts: v.titulares_ts };
    if (v.generado_ts >= B.generado_ts - 5) {
      TS_VIVO = v.generado_ts; IA_OK = v.ia_conectada; B.posiciones = v.posiciones; B.capital.en_usdt = v.en_usdt;
      if (v.bolsa) BO = v.bolsa;
      if (R && v.corto) Object.keys(v.corto).forEach(k => { if (v.corto[k] !== undefined) R[k] = v.corto[k]; });
    }
    avisos(); pintarHoy(); titulares();
  } catch (e) { titulares(); }
  if (vista === "lab") salud();
}
const VIVO = { spot: {}, c24: {}, fut: {}, fin: {}, t: 0, error: false };
const px = s => VIVO.spot[s] ?? B.precios[s];
const pxF = s => VIVO.fut[s] ?? px(s);
async function preciosEnVivo() {
  const pide = [...SIMB, ...(BO ? BO.activos.map(a => a.simbolo) : [])], lista = encodeURIComponent(JSON.stringify(pide.map(s => s.replace("/", ""))));
  try {
    let d;
    try { d = await traer(`https://api.binance.com/api/v3/ticker/24hr?type=MINI&symbols=${lista}`); }
    catch (e) { d = await traer(`https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI&symbols=${lista}`); }
    d.forEach(x => { const s = pide.find(q => q.replace("/", "") === x.symbol); if (s) { VIVO.spot[s] = +x.lastPrice; VIVO.c24[s] = +x.lastPrice / +x.openPrice - 1; } });
    const p = R && R.pos;
    if (p) try { const f = await traer(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${p.simbolo.replace("/", "")}`);
      VIVO.fut[p.simbolo] = +f.markPrice; VIVO.fin[p.simbolo] = { tasa: +f.lastFundingRate, proximo: +f.nextFundingTime }; } catch (e) {}
    VIVO.t = Date.now(); VIVO.error = false;
  } catch (e) { VIVO.error = true; }
  pintarHoy(); if (vista === "lab") salud();
}
const atraso = () => (Date.now() / 1000 - Math.max(B.generado_ts, TS_VIVO)) / 3600;
function estadoDatos() {
  const ok = VIVO.t && !VIVO.error && Date.now() - VIVO.t < 90000;
  $("luz").classList.toggle("mal", !ok || atraso() > 2.5);
  $("estado-datos").textContent = (!VIVO.t && !VIVO.error ? "Conectando" : ok ? "En vivo" : "Sin Binance") + ", bot hace " + duracion(atraso() * 3600);
}
function avisos() {
  const a = [];
  if (atraso() > 2.5) a.push(`<b>El bot no envía datos hace ${Math.round(atraso())} horas.</b> Puede estar detenido o sin internet. Los precios sí están en vivo y los stops siguen puestos en Binance.`);
  if (B.pausado) a.push("<b>El largo está en pausa:</b> no abre posiciones nuevas.");
  if (R && R.pausado) a.push(`<b>El corto está en pausa:</b> perdió ${pctN((B.limites || {}).perdida_max || 0.25, 0)} desde su inicio y no abre más.`);
  if (BO && BO.pausado) a.push("<b>Acciones y oro en pausa:</b> llegaron a su límite de pérdida y no compran más.");
  if (B.ia.activa && !IA_OK) { const d = B.ia.vencida_desde ? Math.floor((Date.now() / 1000 - B.ia.vencida_desde) / 86400) : 0;
    a.push(`<b>La IA está desconectada${d > 0 ? ` hace ${d} ${d === 1 ? "día" : "días"}` : ""}.</b> El bot sigue operando con sus reglas. Para reconectarla desde el celular, pide a Claude un «enlace para reconectar la IA». En el PC: doble clic en RECONECTAR_IA.bat.`); }
  (B.noticias.alertas || []).forEach(x => a.push(`<b>Noticia de alto impacto</b> (${esc(x.fuente)}): ${esc(x.titulo)}. Compras nuevas bloqueadas por unas horas.`));
  $("avisos").innerHTML = a.map(x => `<div class="aviso">${x}</div>`).join("");
}

// ── Cuentas ──────────────────────────────────────────────────────────
function cuentas() {
  const C = B.capital, largo = B.posiciones.map(p => ({ ...p, ahora: px(p.simbolo) }));
  const spot = largo.every(p => p.cantidad != null) ? C.en_usdt + largo.reduce((a, p) => a + p.cantidad * p.ahora, 0) : C.usdt;
  const hay = R && R.capital != null, p = hay && R.pos;
  const fut = hay ? R.capital + (p ? p.cantidad * ((p.precio || p.entrada) - pxF(p.simbolo)) : 0) : 0;
  const apS = C.aportado_usdt ?? C.inicial_usdt, apF = hay ? R.aportado : 0, gL = spot - apS, gC = hay ? fut - apF : 0;
  const acc = BO ? BO.pos.map(q => ({ ...q, ahora: VIVO.spot[q.simbolo] ?? q.precio })) : [], bol = BO ? BO.efectivo + acc.reduce((a, q) => a + q.cantidad * q.ahora, 0) : 0, apB = BO ? BO.aportado : 0, gB = bol - apB;
  return { largo, acc, spot, fut, bol, total: spot + fut + bol, gL, gC, gB, gan: gL + gC + gB, base: apS + apF + apB };
}
const PYG = B.pyg || { largo: [], corto: [] };
const valorEn = (serie, t) => { let v = null; for (const [ts, x] of serie || []) { if (ts <= t) v = x; else break; } return v; };
const medianoche = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime() / 1000; };
const gananciaEn = t => (valorEn(PYG.largo, t) ?? 0) + (valorEn(PYG.corto, t) ?? 0) + (valorEn(PYG.bolsa, t) ?? 0);

// ── La marea: nivel = precio de BTC; la línea = precio desde el que el bot vuelve a comprar ─
function umbralBTC() {      // al cierre diario, BTC debe quedar sobre su cierre de hace 21 días y su media de 50
  const v = B.velas[BTC] || [], hoy = new Date().toISOString().slice(0, 10), c = v.map(q => q[4]);
  const i = v.length && v[v.length - 1][0] === hoy ? v.length - 1 : v.length;
  if (i < 50) return null;
  const hace21 = c[i - 21], media = c.slice(i - 49, i).reduce((a, x) => a + x, 0) / 49;
  return { hace21, media, necesita: Math.max(hace21, media), suelta: Math.min(hace21, media) };
}
function mareaHoy() {
  const d = T0.detalle[BTC] || {}, alza = d.mom > 0 && d.sobre_sma, baja = d.mom < 0 && !d.sobre_sma;
  return { d, estado: alza ? "alta" : baja ? "baja" : "cambio" };
}
function pintarMar() {
  const caja = $("mar"), W = ancho(caja), H = 216, p = px(BTC), u = umbralBTC(), { d, estado } = mareaHoy();
  if (!p || !u) { caja.innerHTML = ""; return; }
  const v60 = B.velas[BTC], lo = Math.min(p, ...v60.map(q => q[3])) * 0.985, hi = Math.max(p, u.necesita, ...v60.map(q => q[2])) * 1.01;
  const y = v => 20 + (hi - v) / (hi - lo) * 98, yA = y(p), yU = y(u.necesita), xr = W - 14;
  const ola = (amp, dy) => { let s = `M0,${yA + dy}`; for (let x = 0; x < W + 240; x += 120) s += `q30,${-amp} 60,0t60,0`; return s + `V${H}H0Z`; };
  const paso = redondo((hi - lo) / 5), marcas = []; for (let v = Math.ceil(lo / paso) * paso; v < hi; v += paso) marcas.push(v);
  const lejos = (v, ...o) => o.every(q => Math.abs(y(v) - y(q)) > 15);
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="BTC está en ${num(p)}. El bot vuelve a comprar sobre ${num(u.necesita)}.">
    <g class="ola b"><path d="${ola(7, -5)}" fill="var(--agua-1)"/></g><g class="ola"><path d="${ola(6, 3)}" fill="var(--agua-2)"/></g>
    <line x1="${xr}" x2="${xr}" y1="14" y2="${H - 78}" stroke="var(--tinta)" stroke-width="1.500"/>
    ${marcas.map(v => `<line x1="${xr - 7}" x2="${xr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--tinta)" stroke-width="1"/>${lejos(v, p, u.necesita) ? `<text x="${xr - 12}" y="${y(v) + 4}" text-anchor="end" style="font:500 13px var(--angosta)" fill="var(--tinta-2)">${num(v)}</text>` : ""}`).join("")}
    <line x1="${estado === "alta" ? W - 130 : 16}" x2="${xr}" y1="${yU}" y2="${yU}" stroke="var(--largo)" stroke-width="1.500" stroke-dasharray="6 4"/>
    <text x="16" y="${yU - 6}" style="font:500 14px var(--angosta)" fill="var(--largo)">${estado === "alta" ? "" : "Desde aquí vuelve a comprar"}</text>
    <text x="${xr - 12}" y="${yU - 6}" text-anchor="end" style="font:500 14px var(--angosta)" fill="var(--largo)">${num(u.necesita)}</text>
    <path d="M${xr - 3},${yA}l-9,-5v10z" fill="var(--tinta)"/><text x="${xr - 17}" y="${yA + 5}" text-anchor="end" style="font:600 16px var(--angosta)" fill="var(--tinta)">BTC ${num(p)}</text></svg>
    <div class="escrito"><b>${{ alta: "Marea alta", baja: "Marea baja", cambio: "Cambio de marea" }[estado]}</b><span>${{
      alta: `BTC lleva ${pct(d.mom, 0)} en 21 días. El bot compra lo que va subiendo.`,
      baja: `BTC lleva ${pct(d.mom, 0)} en 21 días. El bot apuesta a la baja y no compra hasta que BTC suba ${pctN(u.necesita / p - 1, 0)}.`,
      cambio: "BTC no tiene una dirección clara. El bot espera en USDT." }[estado]}</span></div>`;
}

// ── Hoy ──────────────────────────────────────────────────────────────
function pintarHoy() {
  estadoDatos();
  const k = cuentas(), hoy = k.gan - gananciaEn(medianoche());
  $("cap-t").textContent = B.modo === "real" ? "Capital total, dinero real" : "Capital total, simulado";
  $("capital").textContent = din(k.total);
  $("capital-2").textContent = AJ.ocultar ? "Montos ocultos" : `${AJ.moneda === "clp" ? usdt(k.total) : pesos(k.total * B.dolar)}. Pusiste ${din(k.base)}.`;
  const cifra = (t, v, s) => `<div class="cifra"><span class="t">${t}</span><span class="v">${v} <span class="s">${s}</span></span></div>`;
  $("cifras").innerHTML = cifra("Hoy", col(hoy, dinS(hoy)), pct(hoy / k.base, 2)) + cifra("Desde el inicio", col(k.gan, dinS(k.gan)), pct(k.gan / k.base, 1));
  pintarMar();
  const abiertas = (R && R.pos ? tarjetaCorto(R.pos, k) : "") + k.largo.map(tarjetaLargo).join("") + k.acc.map(tarjetaBolsa).join("");
  const abierto = [...$("abiertas").querySelectorAll("details")].map(x => x.open);        // no cerrar lo que se está leyendo
  $("abiertas").innerHTML = abiertas || `<p class="texto">Ninguna. Todo el capital está en USDT, que vale siempre un dólar, esperando una señal.</p>`;
  $("abiertas").querySelectorAll("details").forEach((x, i) => { x.open = !!abierto[i]; });
  $("espera").innerHTML = esperando(k); listaPrecios();
}
function sonda(p, n, ahora, izq, stop, entrada, c, alReves) {     // línea de precio: a un lado se gana, al otro está el stop
  const a = Math.min(izq, ahora, stop, entrada), b = Math.max(izq, ahora, stop, entrada), m = (b - a) * 0.03, X = v => { const f = (v - a + m) / (b - a + 2 * m) * 100; return (alReves ? 100 - f : f).toFixed(1); };
  const xe = +X(entrada), xa = +X(ahora);
  return `<div class="sonda" role="img" aria-label="${n}: entrada ${num(entrada)}, ahora ${num(ahora)}, stop ${num(stop)}">
    <div class="pista"><i style="left:${Math.min(xe, xa)}%;width:${Math.abs(xe - xa)}%;background:${(alReves ? ahora > entrada : ahora < entrada) ? "var(--sube)" : "var(--baja)"}"></i></div>
    <span class="raya" style="left:${X(izq)}%"></span><span class="raya" style="left:${xe}%"></span><span class="raya" style="left:${X(stop)}%"></span><span class="boya" style="left:${xa}%"></span>
    <span class="hito arr izq" style="left:0">${p.t}<br>${num(izq)}</span><span class="hito arr der" style="left:100%">Stop<br>${num(stop)}</span>
    <span class="hito aba" style="left:${Math.min(82, Math.max(18, xe))}%">Entrada ${num(entrada)}</span></div>`;
}
const rankingCorto = () => { const d = T0.detalle, b = Object.keys(d).filter(s => d[s].mom < 0 && !d[s].sobre_sma); return b.includes(BTC) ? b.sort((x, y) => d[x].mom - d[y].mom) : []; };
function tarjetaCorto(p, k) {
  const s = p.simbolo, n = nom(s), ahora = pxF(s), com = p.comision_usdt || 0, r = p.entrada / ahora - 1, usd = p.cantidad * (p.entrada - ahora) - com;
  const min = Math.min(p.min, ahora), mejor = p.entrada / min - 1, usdStop = p.cantidad * (p.entrada - p.stop) - 2 * com, S = p.seguro || {}, segura = S.nivel === "mitad" || mejor >= S.desde;
  const capEntrada = k.total - usd, rk = rankingCorto(), puesto = rk.indexOf(s), btc = T0.detalle[BTC] || {}, f = VIVO.fin[s], cobro = f ? p.cantidad * ahora * f.tasa : null;
  const reb = p.rebote && p.rebote.minimo_24h ? p.rebote.minimo_24h * (1 + p.rebote.x) : null;
  return `<div class="oper" style="--c:var(--corto)"><span class="lado">${FL.corto}Corto en ${n}: gana si baja</span>
    <div class="grande">${col(usd, dinS(usd))} <small class="${tono(r)}">${pct(r, 2)}</small></div>
    ${ahora >= p.stop ? `<div class="aviso">${n} llegó al stop: Binance probablemente ya cerró. Se confirma en la próxima actualización.</div>` : ""}
    ${sonda({ t: segura ? "Lo más bajo" : "Asegura ganancia" }, n, ahora, segura ? min : (S.activa_precio || min), p.stop, p.entrada)}
    <div class="pares">${par(n + " ahora", num(ahora), `vendió a ${num(p.entrada)}`)}
      ${par(segura ? "Ganancia asegurada" : "Si toca el stop", col(usdStop, dinS(usdStop)), segura ? "aunque rebote" : `${pctN(usdStop / capEntrada)} del capital`)}
      ${par("Lo mejor que ha ido", col(mejor, pct(mejor)), segura ? "guarda la mitad" : `asegura la mitad al llegar a +${Math.round((S.desde || .05) * 100)}%`)}
      ${par("Abierta hace", duracion((Date.now() - new Date(p.fecha)) / 1000), `${dia(p.fecha)}, ${hora(p.fecha)}`)}
      ${par("Apostado", din(p.cantidad * p.entrada), `comisión ${din(com)} de entrada`)}
      ${cobro != null ? par("Financiamiento", col(cobro, dinS(cobro)), `a las ${hora(f.proximo)}`) : ""}</div>
    <details style="margin-top:8px"><summary>Cuándo se cierra</summary><ul class="checks" style="margin-top:0">
      ${li("1", `Si sube a <b>${num(p.stop)}</b>. El stop ya está puesto en Binance y se ejecuta aunque el bot se apague.`)}
      ${reb ? li("2", `Si rebota ${pctN(p.rebote.x, 0)} desde lo más bajo del último día: hoy eso es <b>${num(reb)}</b>.`) : ""}
      ${li("3", `Si deja de ser de las 2 que más caen. Ahora es la ${puesto >= 0 ? `número ${puesto + 1}` : "que ya salió de la lista"}.`)}
      ${li("4", `Si BTC deja de estar a la baja. Lleva ${pct(btc.mom)} en 21 días.`)}
      ${p.gestion || (R.ia || {}).manda ? li("5", `Si la IA decide salir: ${(R.ia || {}).manda && !R.ia.manda.cerrar ? "por ahora solo opina, perdió el mando por sus resultados" : `necesita ver ${Math.round(((R.ia || {}).cerrar_min_prob || .6) * 100)}% o más de probabilidad de subida`}.`) : ""}</ul>
      ${p.gestion ? `<p class="texto"><b>La IA lo revisó a las ${hora(p.gestion.fecha)} y decidió ${p.gestion.decision === "cerrar" ? "que convenía salir" : "mantenerlo"}</b> (${Math.round(p.gestion.prob_sube_24h * 100)}% de que suba en 24 horas). ${esc(p.gestion.tesis)}</p>` : ""}
      ${p.ia ? `<p class="texto">La IA ${p.ia.decision === "esperar" ? "prefería esperar" : "lo aprobó"} (confianza ${Math.round(p.ia.confianza * 100)}%): ${esc(p.ia.tesis)}</p>` : `<p class="texto">La IA estaba desconectada al abrir: decidieron las reglas.</p>`}</details></div>`;
}
function tarjetaLargo(p) {
  const n = nom(p.simbolo), r = p.ahora / p.entrada - 1, usd = p.cantidad * (p.ahora - p.entrada), max = Math.max(p.max || p.entrada, p.ahora), usdStop = p.cantidad * (p.stop - p.entrada) - 2 * (p.comision_usdt || 0);
  return `<div class="oper" style="--c:var(--largo)"><span class="lado">${FL.largo}Largo en ${n}: gana si sube</span>
    <div class="grande">${col(usd, dinS(usd))} <small class="${tono(r)}">${pct(r, 2)}</small></div>
    ${sonda({ t: "Lo más alto" }, n, p.ahora, max, p.stop, p.entrada, "", true)}
    <div class="pares">${par(n + " ahora", num(p.ahora), `compró a ${num(p.entrada)}`)}${par("Si toca el stop", col(usdStop, dinS(usdStop)), pct(p.stop / p.entrada - 1))}
      ${par("Lo mejor que ha ido", col(max / p.entrada - 1, pct(max / p.entrada - 1)))}${par("Invertido", din(p.invertido_usdt), `hace ${duracion((Date.now() - new Date(p.fecha)) / 1000)}`)}</div>
    <p class="nota" style="margin-top:8px">${esc(p.razon)}</p></div>`;
}
function tarjetaBolsa(p) {     // acciones y oro: compradas en Spot, sin apalancamiento
  const r = p.ahora / p.entrada - 1, usd = p.cantidad * p.ahora - p.invertido_usdt, max = Math.max(p.max, p.ahora), usdStop = p.cantidad * p.stop - p.invertido_usdt;
  return `<div class="oper" style="--c:var(--tercera)"><span class="lado">${FL.largo}${esc(p.nombre)}: gana si sube</span>
    <div class="grande">${col(usd, dinS(usd))} <small class="${tono(r)}">${pct(r, 2)}</small></div>
    ${sonda({ t: "Lo más alto" }, p.nombre, p.ahora, max, p.stop, p.entrada, "", true)}
    <div class="pares">${par("Ahora", num(p.ahora), `compró a ${num(p.entrada)}`)}${par("Si toca el stop", col(usdStop, dinS(usdStop)), "solo para emergencias")}
      ${par("Lo mejor que ha ido", col(max / p.entrada - 1, pct(max / p.entrada - 1)))}${par("Invertido", din(p.invertido_usdt), `hace ${duracion((Date.now() - new Date(p.fecha)) / 1000)}`)}</div>
    <p class="nota" style="margin-top:8px">Se vende cuando el ${esc(p.nombre)} pierde la tendencia. Suele durar semanas o meses.</p></div>`;
}
function esperando(k) {
  const p = px(BTC), u = umbralBTC(), { estado } = mareaHoy(), c = new Date(); c.setUTCHours(24, 0, 0, 0); const h = hora(c), rk = rankingCorto(), pos = R && R.pos;
  let t = `<h3 style="margin-top:8px">Para comprar (largo)</h3>`;
  if (estado === "alta") t += `<p class="texto">BTC está al alza: compra hasta ${B.capital.casilleros} criptos con tendencia. Tiene ${B.posiciones.length}.</p>`;
  else if (u) t += `<p class="texto">BTC debe cerrar un día, a las ${h}, sobre dos niveles:</p><ul class="checks">
      ${li(p > u.hace21 ? OK : NO, `Su precio de hace 21 días: <b>${num(u.hace21)}</b>${p > u.hace21 ? "" : `, falta ${pctN(u.hace21 / p - 1)}`}`)}
      ${li(p > u.media ? OK : NO, `Su promedio de 50 días: <b>${num(u.media)}</b>${p > u.media ? "" : `, falta ${pctN(u.media / p - 1)}`}`)}</ul>`;
  t += `<h3>Para apostar a la baja (corto)</h3>`;
  t += pos ? `<p class="texto">Ya tiene ${nom(pos.simbolo)}. Una apuesta a la vez.</p>`
    : rk.length ? `<p class="texto">Revisa a las ${h}, en ${duracion((c - Date.now()) / 1000)}. Candidata: <b>${nom(rk[0])}</b>, la que más cae (${pct((T0.detalle[rk[0]] || {}).mom)} en 21 días).</p>`
    : `<p class="texto">Solo cuando BTC esté a la baja. Revisa a las ${h}.</p>`;
  if (BO) t += `<h3>Para comprar acciones y oro</h3><ul class="checks">${BO.activos.map(a => { const tiene = k.acc.some(q => q.ticker === a.ticker);
      return li(a.ok ? OK : NO, `<b>${esc(a.nombre)}</b>: ${a.razon ? esc(a.razon) + (tiene ? "; ya lo tiene" : "") : "sin datos todavía"}`); }).join("")}</ul>
      <p class="texto">Compra hasta ${pctN(BO.parte, 0)} del capital entre los tres, solo con la bolsa de EE.UU. abierta.${BO.motivo ? ` Ahora: ${esc(BO.motivo)}.` : ""}</p>`;
  const A = B.reasignar || {}, mov = (A.movimientos || []).slice(-1)[0];
  t += `<h3>Dónde está el dinero</h3><p class="texto">Largo (Spot) ${din(k.spot)}, corto (Futuros) ${din(k.fut)}${BO ? `, acciones y oro ${din(k.bol)}` : ""}. ${A.permiso ? "El bot lo mueve solo al lado que puede operar" : "Falta el permiso de transferencia para moverlo solo"}${mov ? `; la última vez, el ${dia(mov.t * 1000)}` : ""}.</p>`;
  return t;
}
function filaTitular(t) {
  const hoyD = medianoche(), txt = t.titulo.replace(/^[^\p{L}\p{N}$"“'¿¡#]+/u, "");
  return `<li class="titular-n"><time>${t.ts >= hoyD ? hora(t.ts * 1000) : dia(t.ts * 1000)}</time><div>${t.impacto_alto ? `<b class="baja">Alto impacto. </b>` : ""}${esc(txt)}<div class="f">${esc(t.fuente)}</div></div></li>`;
}
let fuenteN = "todas";
function titulares() {
  const L = TIT.lista, vacio = `<p class="nota">Sin titulares en las últimas 24 horas.</p>`;
  $("titulares-hoy").innerHTML = L.length ? `<ul class="lista">${L.slice(0, 5).map(filaTitular).join("")}</ul><button type="button" class="enlace" id="ir-tit">Ver todos</button>` : vacio;
  if ($("ir-tit")) $("ir-tit").onclick = () => ir("mercado");
  const f = ["todas", ...new Set(L.map(t => t.fuente))];
  opciones("fuentes", f.map(x => [x, x === "todas" ? "Todas" : x]), () => fuenteN, v => { fuenteN = v; lista(); });
  const lista = () => { $("titulares").innerHTML = L.length ? `<ul class="lista">${L.filter(t => fuenteN === "todas" || t.fuente === fuenteN).slice(0, 40).map(filaTitular).join("")}</ul>` : vacio; };
  lista();
}

// Historia de 6 años (backtest_asimetria.py): misma estrategia, distinta forma de cerrar.
const LAB_ASIM = { ops: 374, hit: 56, gana: .053, pierde: -.045, reglas: [["Guardar la mitad desde +5% (hoy)", .163, -.34, 1], ["Guardar la mitad desde +3%", .106, -.28], ["Guardar 80% desde +3%", .022, -.43], ["Guardar 80% desde +5%", .096, -.29], ["Perder máximo 4%", .183, -.60], ["Perder máximo 5% y guardar 80%", .058, -.52]] };

// ── Resultados ───────────────────────────────────────────────────────
let rangoD = +(leer("rango-dias") || 30), modoAcum = "dinero", filtroOps = "todas";
function diasPyG() {
  const t0 = Math.min(...[PYG.largo[0], PYG.corto[0], (PYG.bolsa || [])[0]].filter(Boolean).map(x => x[0])); if (!isFinite(t0)) return [];
  const k = cuentas(), out = [], hoy = medianoche(); let ini = medianoche(new Date(t0 * 1000)), previo = gananciaEn(ini - 1);
  while (ini <= hoy) { const esHoy = ini === hoy, tot = esHoy ? k.gan : gananciaEn(ini + 86399); out.push({ t: ini, v: tot - previo, hoy: esHoy }); previo = tot; ini = medianoche(new Date((ini + 129600) * 1000)); }
  return out.slice(-rangoD);
}
function barra(x, w, y0, y1) { const h = Math.abs(y1 - y0); if (h < .6) return ""; const r = Math.min(4, w / 2, h), s = y1 < y0 ? 1 : -1; return `M${x},${y0}V${y1 + s * r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + s * r}V${y0}Z`; }
const eje = v => AJ.ocultar ? "" : AJ.moneda === "clp" ? (v === 0 ? "$0" : (v > 0 ? "+" : menos) + pesos(v)) : (v > 0 ? "+" : v < 0 ? menos : "") + Math.abs(v).toLocaleString("es-CL");
const enMoneda = u => AJ.moneda === "clp" ? u * B.dolar : u;
function graficoDias(D) {
  const caja = $("g-dias"), lec = $("lec-dias"); if (!D.length) { caja.innerHTML = `<p class="nota">Aún no hay datos.</p>`; return; }
  const v = D.map(d => enMoneda(d.v)), W = ancho(caja), H = 190, md = 62, a = 12, b = 22; let hi = Math.max(0, ...v), lo = Math.min(0, ...v); hi = hi > 0 ? redondo(hi) : 0; lo = lo < 0 ? -redondo(-lo) : 0; if (!hi && !lo) hi = 1;
  const y = q => a + (hi - q) / (hi - lo) * (H - a - b), p = (W - md) / D.length, bw = Math.min(24, Math.max(2, p - 2));
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ganancia de los últimos ${D.length} días">` + [hi, 0, lo].filter((q, i, l) => l.indexOf(q) === i).map(q => `<line x1="0" x2="${W - md}" y1="${y(q)}" y2="${y(q)}" stroke="var(--${q === 0 ? "tenue" : "linea"})"/><text x="${W - md + 6}" y="${y(q) + 4}">${eje(q)}</text>`).join("")
    + D.map((d, i) => `<path class="bd" d="${barra(p * i + (p - bw) / 2, bw, y(0), y(v[i]))}" fill="var(--${v[i] >= 0 ? "sube" : "baja"})"/>`).join("") + `<text x="0" y="${H - 5}">${dia(D[0].t * 1000)}</text><text x="${W - md}" y="${H - 5}" text-anchor="end">hoy</text></svg>`;
  const base = "Toca una barra para ver el día."; lec.textContent = base;
  arrastre(caja, f => { const i = Math.min(D.length - 1, Math.max(0, Math.floor(f * W / p))), d = D[i]; caja.querySelectorAll(".bd").forEach((q, j) => q.style.opacity = j === i ? 1 : .35); lec.innerHTML = `${d.hoy ? "Hoy, en curso" : dia(d.t * 1000)}: ${col(d.v, dinS(d.v))}`; },
    () => { caja.querySelectorAll(".bd").forEach(q => q.style.opacity = 1); lec.textContent = base; });
}
function graficoAcum() {
  const caja = $("g-acum"), lec = $("lec-acum"), k = cuentas(), desde = Date.now() / 1000 - rangoD * 86400, enPct = modoAcum === "btc";
  let t = [...new Set([...PYG.largo, ...PYG.corto].map(x => x[0]))].sort((a, b) => a - b).filter(x => x >= desde); if (t.length < 3) { caja.innerHTML = `<p class="nota">Aún no hay datos.</p>`; return; }
  const g0 = enPct ? gananciaEn(t[0]) : 0, bot = t.map(x => [x, enPct ? (gananciaEn(x) - g0) / k.base : enMoneda(gananciaEn(x))]); bot.push([Date.now() / 1000, enPct ? (k.gan - g0) / k.base : enMoneda(k.gan)]);
  const S = [["Bot", "var(--acento)", bot]];
  if (enPct) { const e = (B.equity["Comprar y mantener BTC"] || []).filter(x => x[0] >= desde); if (e.length) S.push(["Comprar BTC", "var(--tercera)", e.map(x => [x[0], x[1] / e[0][1] - 1])]); }
  const W = ancho(caja), H = 210, md = 66, a = 12, b = 22, t0 = t[0], t1 = Date.now() / 1000, todos = S.flatMap(s => s[2].map(q => q[1])); let hi = Math.max(0, ...todos), lo = Math.min(0, ...todos); const h = (hi - lo) * .08 || 1; hi += h; lo -= h;
  const x = q => (q - t0) / (t1 - t0) * (W - md), y = v => a + (hi - v) / (hi - lo) * (H - a - b), f = v => enPct ? pct(v) : AJ.ocultar ? "•••" : eje(v) || "0";
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ganancia acumulada"><line x1="0" x2="${W - md}" y1="${y(0)}" y2="${y(0)}" stroke="var(--tenue)"/><text x="${W - md + 8}" y="${y(0) + 4}">${Math.abs(y(0) - y(bot[bot.length - 1][1])) > 14 ? "0" : ""}</text>`
    + S.map(([n, c, p]) => { const u = p[p.length - 1]; return `<path d="${p.map((q, i) => (i ? "L" : "M") + x(q[0]).toFixed(1) + "," + y(q[1]).toFixed(1)).join("")}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(u[0])}" cy="${y(u[1])}" r="4.500" fill="${c}" stroke="var(--superficie)" stroke-width="2"/><text x="${W - md + 8}" y="${y(u[1]) + 4}" style="fill:var(--tinta);font-size:14px">${f(u[1])}</text>`; }).join("")
    + `<text x="0" y="${H - 5}">${dia(t0 * 1000)}</text><text x="${W - md}" y="${H - 5}" text-anchor="end">ahora</text><line id="cur-a" y1="${a}" y2="${H - b}" stroke="var(--tinta-2)" visibility="hidden"/></svg>`
    + (S.length > 1 ? `<div class="leyenda">${S.map(s => `<span style="--c:${s[1]}"><i></i>${s[0]}</span>`).join("")}</div>` : "");
  const base = "Toca el gráfico para ver cada momento."; lec.textContent = base;
  arrastre(caja, fr => { const q = t0 + Math.min(1, fr * W / (W - md)) * (t1 - t0), c = $("cur-a"); c.setAttribute("x1", x(q)); c.setAttribute("x2", x(q)); c.setAttribute("visibility", "visible");
    lec.innerHTML = `${dia(q * 1000)}, ${hora(q * 1000)}: ` + S.map(([n, , p]) => { const v = valorEn(p, q) ?? p[0][1]; return `${n} ${col(v, f(v))}`; }).join(" · "); }, () => { $("cur-a").setAttribute("visibility", "hidden"); lec.textContent = base; });
}
function todasOps() {
  return [...(BO ? BO.operaciones : []).map(o => ({ ...o, lado: "acciones", com: o.comision_usdt, motivo: o.razon })), ...(R ? R.operaciones : []).map(o => ({ ...o, lado: "corto", com: (o.usdt_entrada || 0) * .001, motivo: o.razon })), ...(B.operaciones || []).map(o => ({ ...o, lado: "largo", entrada: o.precio_entrada, salida: o.precio_salida, com: o.comision_usdt, motivo: o.razon_salida }))].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}
const motivo = t => String(t || "").replace(/^\p{Ll}/u, c => c.toUpperCase()).replace(/\d\.\d+e\+\d+/g, v => num(+v)).replace(/(\d)\.(\d+%)/g, "$1,$2");     // los textos viejos traen 4.57e+04
function operaciones() {
  const T = todasOps(), O = T.filter(o => filtroOps === "todas" || (filtroOps === "ganadas") === (o.resultado_usdt > 0)); if (!T.length) { $("ops").innerHTML = `<p class="nota">Aún no hay operaciones cerradas con dinero real.</p>`; return; }
  const con = T.filter(o => o.mejor != null), hi = Math.max(.02, ...con.map(o => o.mejor)) * 1.05, lo = -Math.max(.02, ...con.map(o => o.peor)) * 1.05, X = v => ((v - lo) / (hi - lo) * 100).toFixed(1), tot = O.reduce((a, o) => a + o.resultado_usdt, 0);
  $("ops").innerHTML = `<p class="nota" style="margin-top:6px">${O.length} operaciones, ${col(tot, dinS(tot))} en total. La franja muestra lo peor y lo mejor que llegó a ir; el punto, dónde cerró.</p><ul class="lista">` + O.map((o, i) => `<li ${i >= 7 ? "hidden data-x" : ""}><div class="fila"><span><b>${esc(o.nombre || nom(o.simbolo))}</b> <span class="etq ${o.lado[0]}">${o.lado}</span> <span class="nota">${o.apertura ? dia(o.apertura) + " a " : ""}${dia(o.fecha)}</span></span><span class="der">${col(o.resultado_usdt, dinS(o.resultado_usdt))}</span></div>
    ${o.mejor != null ? `<div class="rango" role="img" aria-label="Peor ${pct(-o.peor)}, mejor ${pct(o.mejor)}, cerró ${pct(o.retorno)}"><div class="via"></div><div class="tramo" style="left:${X(-o.peor)}%;width:${X(o.mejor) - X(-o.peor)}%"></div><div class="cero" style="left:${X(0)}%"></div><div class="fin" style="left:${X(o.retorno)}%;background:var(--${o.retorno >= 0 ? "sube" : "baja"})"></div></div>` : ""}
    <p class="nota">Cerró en ${pct(o.retorno)}${o.mejor != null ? `; llegó a ${pct(o.mejor)}` : ""}. ${esc(motivo(o.motivo))}</p></li>`).join("") + `</ul>` + (O.length > 7 ? `<button type="button" class="enlace" id="mas-ops">Ver las ${O.length}</button>` : "");
  if ($("mas-ops")) $("mas-ops").onclick = ev => { document.querySelectorAll("[data-x]").forEach(q => q.hidden = false); ev.target.remove(); };
}
function asimetria() {
  const O = todasOps().filter(o => o.retorno != null), g = O.filter(o => o.resultado_usdt > 0), p = O.filter(o => o.resultado_usdt <= 0), m = (l, f) => l.length ? l.reduce((a, o) => a + f(o), 0) / l.length : 0;
  const rG = m(g, o => o.retorno), rP = m(p, o => o.retorno), tope = Math.max(.053, .046, rG, -rP) * 1.05, B1 = (t, v, c) => `<span>${t}</span><div class="b"><i style="width:${Math.abs(v) / tope * 62}%;background:var(--${c})"></i><b>${pct(v)}</b></div>`;
  $("asimetria").innerHTML = `<h3 style="margin-top:6px">En vivo: ${O.length} operaciones</h3><div class="balanza">${B1(`Gana (${g.length})`, rG, "sube")}${B1(`Pierde (${p.length})`, rP, "baja")}</div>
    <h3>En 6 años de historia: ${LAB_ASIM.ops} operaciones</h3><div class="balanza">${B1(`Gana (${LAB_ASIM.hit}%)`, LAB_ASIM.gana, "sube")}${B1(`Pierde (${100 - LAB_ASIM.hit}%)`, LAB_ASIM.pierde, "baja")}</div>
    <p class="texto">El stop parece más grande que la ganancia porque se compara con la ganancia de hoy, no con la que puede llegar a ser. El corto no tiene techo: 1 de cada 20 agarra una caída de 15% o más, y esas pocas pagan todo. Sin las 20 mejores de 371 operaciones, los 6 años terminarían en pérdida. Cerrar antes las elimina.</p>
    <p class="texto">Se probó cerrar antes, con los mismos datos:</p><div class="desborde"><table><thead><tr><th>Regla</th><th>Al año</th><th>Peor caída</th></tr></thead><tbody>${LAB_ASIM.reglas.map(([n, a, c, h]) => `<tr class="${h ? "hoy" : ""}"><td>${n}</td><td>${col(a, pct(a, 0))}</td><td>${pct(c, 0)}</td></tr>`).join("")}</tbody></table></div>
    <p class="nota" style="margin-top:8px">«Guardar la mitad desde +5%» quiere decir: si llega a +6% y rebota, cierra en +3%. Eso pasó con BTC el 22 de diciembre.</p>`;
}
function resultados() {
  opciones("rango-dias", [["7", "7 días"], ["30", "30 días"], ["90", "90 días"], ["9999", "Todo"]], () => String(rangoD), v => { rangoD = +v; guardar("rango-dias", v); resultados(); });
  opciones("modo-acum", [["dinero", "En dinero"], ["btc", "Contra comprar BTC"]], () => modoAcum, v => { modoAcum = v; graficoAcum(); });
  opciones("filtro-ops", [["todas", "Todas"], ["ganadas", "Ganadas"], ["perdidas", "Perdidas"]], () => filtroOps, v => { filtroOps = v; operaciones(); });
  const D = diasPyG(), c = D.filter(d => !d.hoy).map(d => d.v), g = c.filter(v => v > .005).length, pe = c.filter(v => v < -.005).length, prom = c.length ? c.reduce((a, v) => a + v, 0) / c.length : 0;
  $("dias-resumen").innerHTML = par("Días con ganancia", `${g} de ${c.length}`, `${pe} con pérdida`) + par("Promedio por día", col(prom, dinS(prom))) + par("Mejor día", col(1, dinS(Math.max(0, ...c)))) + par("Peor día", col(-1, dinS(Math.min(0, ...c))));
  graficoDias(D); graficoAcum(); operaciones(); asimetria();
  const k = cuentas(), cs = (R && R.costos) || {}, OL = B.operaciones || [], pos = R && R.pos, ab = (pos ? pos.cantidad * (pos.entrada - pxF(pos.simbolo)) : 0) + k.largo.reduce((a, q) => a + (q.cantidad || 0) * (q.ahora - q.entrada), 0) + k.acc.reduce((a, q) => a + q.cantidad * q.ahora - q.invertido_usdt, 0);
  const F = [["Cortos cerrados", cs.REALIZED_PNL ?? 0], ["Largos cerrados", OL.reduce((a, o) => a + o.resultado_usdt + (o.comision_usdt || 0), 0)], ["Acciones y oro vendidos", (BO ? BO.operaciones : []).reduce((a, o) => a + o.resultado_usdt, 0)], ["Lo abierto, si cerrara ahora", ab], ["Comisiones de Binance", (cs.COMMISSION ?? 0) - (B.comisiones_largo || 0)], ["Financiamiento", cs.FUNDING_FEE ?? 0]], otros = k.gan - F.reduce((a, f) => a + f[1], 0);
  if (Math.abs(otros) >= .005) F.push(["Ajustes y redondeos", otros]);
  $("desglose").innerHTML = `<ul class="lista">${F.map(([n, v]) => `<li class="fila"><span>${n}</span><span class="der">${col(v, dinS(v))}</span></li>`).join("")}<li class="fila"><b>Total</b><span class="der">${col(k.gan, dinS(k.gan))} (${pct(k.gan / k.base)})</span></li></ul>`;
  $("movs").innerHTML = `<p class="texto">Aportado: <b>${din(k.base)}</b>. Los aportes y traspasos no cuentan como ganancia.</p><ul class="lista">${(B.movimientos || []).map(x => { const tr = x.donde.includes("→"); return `<li class="fila"><span>${tr ? (x.quien === "bot" ? "Traspaso del bot" : "Traspaso tuyo") : x.usdt >= 0 ? "Aporte tuyo" : "Retiro tuyo"}<br><span class="nota">${esc(x.donde)}, ${dia(x.t * 1000)}</span></span><span class="der">${tr ? din(x.usdt) : dinS(x.usdt)}</span></li>`; }).join("")}</ul>`;
}

// ── Mercado ──────────────────────────────────────────────────────────
const EXTRA = ["DOGE/USDT", "ADA/USDT", "LINK/USDT", "AVAX/USDT", "SUI/USDT"].filter(s => !SIMB.includes(s)), MON = [...SIMB, ...EXTRA];
let mon = (R && R.pos && R.pos.simbolo) || BTC, intv = leer("intervalo") || "1d";
const INTV = [["15m", "15 min"], ["1h", "1 hora"], ["4h", "4 horas"], ["1d", "1 día"], ["1w", "1 semana"]];
function chispa(c) {     // línea chica de 30 días
  if (c.length < 2) return "<span></span>"; const lo = Math.min(...c), hi = Math.max(...c), p = c.map((v, i) => `${(i / (c.length - 1) * 80 + 2).toFixed(1)},${(26 - (v - lo) / (hi - lo || 1) * 22).toFixed(1)}`);
  return `<svg viewBox="0 0 84 30" width="84" height="30" aria-hidden="true"><polyline points="${p.join(" ")}" fill="none" stroke="var(--acento)" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function listaPrecios() {
  $("precios").innerHTML = SIMB.map(s => { const d = T0.detalle[s] || {}, c = VIVO.c24[s], e = d.mom > 0 && d.sobre_sma ? "sube" : d.mom < 0 && !d.sobre_sma ? "baja" : "";
    return `<li><button type="button" class="moneda" data-m="${s}"><span><span class="n">${nom(s)}</span><br><span class="nota">${e ? (e === "sube" ? "Al alza" : "A la baja") : "Sin dirección"}, ${pct(d.mom, 0)} en 21 días</span></span>${chispa((B.velas[s] || []).slice(-30).map(v => v[4]))}<span class="p"><div>${num(px(s))}</div><div>${c == null ? "—" : col(c, pct(c))}</div></span></button></li>`; }).join("");
  $("precios").onclick = ev => { const b = ev.target.closest("[data-m]"); if (b) { mon = b.dataset.m; velas(); $("t-velas").scrollIntoView({ behavior: "smooth", block: "center" }); } };
}
const CACHE_V = {};
async function velasDe(s, i) {
  const k = s + i; if (CACHE_V[k] && Date.now() - CACHE_V[k].t < 60000) return CACHE_V[k].d;
  const q = `/api/v3/klines?symbol=${s.replace("/", "")}&interval=${i}&limit=140`; let j;
  try { j = await traer("https://api.binance.com" + q); } catch (e) { j = await traer("https://data-api.binance.vision" + q); }
  const d = j.map(v => [v[0], +v[1], +v[2], +v[3], +v[4]]); CACHE_V[k] = { t: Date.now(), d }; return d;
}
const mediaMovil = (d, n) => d.map((_, i) => i < n - 1 ? null : d.slice(i - n + 1, i + 1).reduce((a, v) => a + v[4], 0) / n);
let turnoVelas = 0;
async function velas() {
  opciones("monedas", MON.map(s => [s, nom(s)]), () => mon, v => { mon = v; velas(); });
  opciones("intervalos", INTV, () => intv, v => { intv = v; guardar("intervalo", v); velas(); });
  $("t-velas").textContent = `${nom(mon)}, vela a vela`;
  const caja = $("g-velas"), lec = $("lec-velas"), turno = ++turnoVelas, s = mon, i0 = intv; let T;
  if (!caja.innerHTML) lec.textContent = "Cargando velas…";
  try { T = await velasDe(s, i0); } catch (e) { T = i0 === "1d" && B.velas[s] ? B.velas[s].map(v => [Date.parse(v[0]), ...v.slice(1)]) : null; }
  if (turno !== turnoVelas) return;
  if (!T) { caja.innerHTML = ""; $("ley-velas").innerHTML = ""; lec.textContent = "No se pudieron cargar las velas desde Binance. Prueba de nuevo en un momento."; return; }
  const W = ancho(caja), n = Math.min(T.length, W < 600 ? 60 : 90), d = T.slice(-n), H = W < 600 ? 270 : 330, md = 56, a = 12, b = 22;
  const M = [[21, "var(--tercera)"], [50, "var(--acento)"]].map(([k, c]) => ({ k, c, v: mediaMovil(T, k).slice(-n) }));
  const lineas = [], p = R && R.pos; if (p && p.simbolo === s) lineas.push(["Entrada", p.entrada, "var(--corto)"], ["Stop", p.stop, "var(--baja)"]);
  B.posiciones.filter(q => q.simbolo === s).forEach(q => lineas.push(["Entrada", q.entrada, "var(--largo)"], ["Stop", q.stop, "var(--baja)"]));
  let lo = Math.min(...d.map(v => v[3])), hi = Math.max(...d.map(v => v[2])); const r0 = hi - lo;
  lineas.forEach(l => { if (l[1] > lo - r0 && l[1] < hi + r0) { lo = Math.min(lo, l[1]); hi = Math.max(hi, l[1]); } }); const h = (hi - lo) * .05; lo -= h; hi += h;
  const paso = (W - md) / n, bw = Math.max(2, Math.min(12, paso * .66)), y = v => a + (hi - v) / (hi - lo) * (H - a - b), cx = i => paso * (i + .5), st = redondo((hi - lo) / 4), gr = []; for (let v = Math.ceil(lo / st) * st; v < hi; v += st) gr.push(v);
  const corta = i0 === "15m" || i0 === "1h" || i0 === "4h", ft = t => corta ? `${dia(t)}, ${hora(t)}` : new Date(t).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: i0 === "1w" ? "2-digit" : undefined, timeZone: "UTC" });
  const ult = d[n - 1], ys = lineas.map(l => y(l[1])).concat(y(ult[4])), libre = v => ys.every(q => Math.abs(q - y(v)) > 13);
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Velas de ${nom(s)}">` + gr.map(v => `<line x1="0" x2="${W - md}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linea)"/>${libre(v) ? `<text x="${W - md + 6}" y="${y(v) + 4}">${num(v)}</text>` : ""}`).join("")
    + d.map((v, i) => { const c = v[4] >= v[1] ? "var(--sube)" : "var(--baja)"; return `<line x1="${cx(i)}" x2="${cx(i)}" y1="${y(v[2])}" y2="${y(v[3])}" stroke="${c}"/><rect x="${cx(i) - bw / 2}" y="${y(Math.max(v[1], v[4]))}" width="${bw}" height="${Math.max(1, Math.abs(y(v[1]) - y(v[4])))}" rx="1" fill="${c}"/>`; }).join("")
    + M.map(m => `<path d="${m.v.map((v, i) => v == null || v < lo || v > hi ? "" : `${i && m.v[i - 1] != null && m.v[i - 1] >= lo && m.v[i - 1] <= hi ? "L" : "M"}${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join("")}" fill="none" stroke="${m.c}" stroke-width="2" stroke-linejoin="round"/>`).join("")
    + lineas.filter(l => l[1] > lo && l[1] < hi).map(l => `<line x1="0" x2="${W - md}" y1="${y(l[1])}" y2="${y(l[1])}" stroke="${l[2]}" stroke-width="1.500" stroke-dasharray="5 4"/><text x="4" y="${y(l[1]) - 5}" style="fill:var(--tinta)">${l[0]} ${num(l[1])}</text>`).join("")
    + `<text x="${W - md + 6}" y="${y(ult[4]) + 4}" style="fill:var(--tinta);font-size:14px">${num(ult[4])}</text><text x="0" y="${H - 5}">${ft(d[0][0])}</text><text x="${W - md}" y="${H - 5}" text-anchor="end">ahora</text><line id="cur-v" y1="${a}" y2="${H - b}" stroke="var(--tinta-2)" visibility="hidden"/></svg>`;
  $("ley-velas").innerHTML = M.map(m => `<span style="--c:${m.c}"><i></i>Promedio de ${m.k} velas</span>`).join("");
  const L = v => `${ft(v[0])}: abre ${num(v[1])}, cierra ${num(v[4])} (${col(v[4] - v[1], pct(v[4] / v[1] - 1))}), entre ${num(v[3])} y ${num(v[2])}`; lec.innerHTML = L(ult);
  arrastre(caja, f => { const i = Math.min(n - 1, Math.max(0, Math.floor(f * W / paso))), c = $("cur-v"); if (!c) return; c.setAttribute("x1", cx(i)); c.setAttribute("x2", cx(i)); c.setAttribute("visibility", "visible"); lec.innerHTML = L(d[i]); }, () => { if ($("cur-v")) $("cur-v").setAttribute("visibility", "hidden"); lec.innerHTML = L(ult); });
}
function senales() {
  const N = { tendencia: "Tendencia 21/50 días", momentum_7d: "Fuerza de 7 días", reversion_rsi: "Rebote por RSI", fear_greed_contrario: "Miedo y codicia", funding_contrario: "Financiamiento de futuros", riesgo_macro: "Bolsa de EE.UU.", liquidez_stablecoins: "Dinero en stablecoins", ml: "Machine learning", noticias: "Noticias", noticias_mundo: "Noticias del mundo", kronos: "Kronos (IA de velas)" };
  const F = Object.entries((B.senales || {})["7d"] || {}).sort((a, b) => b[1].ic - a[1].ic), tope = Math.max(.1, ...F.map(f => Math.abs(f[1].ic)));
  $("senales").innerHTML = F.length ? `<p class="texto">Compara lo que decía cada señal con lo que pasó 7 días después. A la derecha acierta más que el azar; a la izquierda, menos. Con pocas mediciones puede ser suerte.</p><ul class="lista">${F.map(([k, v]) => { const w = Math.abs(v.ic) / tope * 50;
    return `<li><div class="fila"><span>${esc(N[k] || k)} <span class="nota">${v.observaciones} mediciones</span></span><span class="der">${(v.ic > 0 ? "+" : v.ic < 0 ? menos : "") + Math.abs(v.ic).toFixed(2).replace(".", ",")}</span></div><div class="via-b" style="margin-top:6px;overflow:visible"><i style="left:${v.ic < 0 ? 50 - w : 50}%;width:${w}%;border-radius:4px;background:var(--${v.ic < 0 ? "baja" : "sube"})"></i><i style="left:50%;width:1px;top:-3px;bottom:-3px;background:var(--tinta-2);border-radius:0"></i></div></li>`; }).join("")}</ul>` : `<p class="nota">Aún no hay mediciones.</p>`;
}
const enlace = u => /^https?:\/\//.test(u || "") ? ` <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Fuente</a>` : "";
function voces() {
  const V = B.voces || {}; if (!V.disponible) { $("voces").innerHTML = `<p class="nota">Disponible cuando la IA esté conectada.</p>`; return; }
  const h = V.antiguedad_h || 0;
  $("voces").innerHTML = (h > 48 ? `<div class="aviso">Esto es de hace ${Math.round(h / 24)} días. Se actualiza cuando la IA esté conectada.</div>` : "") + `<p class="texto" style="margin-top:8px">${esc(V.lectura_general)}</p><ul class="lista">${(V.declaraciones || []).map(d => `<li><b>${esc(d.persona)}</b> <span class="nota">${esc(d.fecha)}, ${esc((d.activos_afectados || []).join(", "))}</span><p class="texto">${esc(d.resumen)}${enlace(d.fuente)}</p></li>`).join("")}</ul>`;
}

// ── Largo plazo ──────────────────────────────────────────────────────
const LP = B.largo_plazo || { activos: [] }, AC = LP.activos || [], porS = Object.fromEntries(AC.map(a => [a.simbolo, a]));
let tipoA = "todos", ordenA = "puntaje", abiertoA = null, mezcla = "mitad", aporteM = +(leer("aporte") || 50000);
function paciencia() {
  const P = (B.analisis_puntaje || {}).paciencia; if (!P) { $("paciencia").innerHTML = `<p class="nota">Aún no hay datos.</p>`; return; }
  const K = Object.values(P), pl = Object.keys(K[0].plazos), S = P.SPY.plazos;
  $("paciencia").innerHTML = `<p class="texto">Quien compró la bolsa de EE.UU. un día cualquiera desde 1993 iba ganando al día siguiente el ${pctN(S["1 día"].gana, 0)} de las veces: casi una moneda al aire. A 10 años, el ${pctN(S["10 años"].gana, 0)}. Por eso nadie puede prometer ganancias todos los días.</p>
    <div class="desborde"><table class="calor"><caption class="nota" style="text-align:left;padding-bottom:4px">De cada 100 fechas de compra, cuántas terminaron con ganancia</caption><thead><tr><th></th>${pl.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${K.map(a => `<tr><td>${esc(a.nombre)}<br><span class="nota">desde ${a.desde}</span></td>${pl.map(x => { const g = a.plazos[x].gana, m = Math.max(0, (g - .5) * 2) * 92; return `<td><div class="c" title="Peor caso ${pct(a.plazos[x].peor, 0)}" style="background:color-mix(in srgb,var(--acento) ${m.toFixed(0)}%,var(--superficie-2));color:var(--${m > 52 ? "sobre-acento" : "tinta"})">${Math.round(g * 100)}</div></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
    <p class="nota" style="margin-top:8px">Bitcoin tiene pocos años de historia y todos de gran crecimiento: ese 100 no se puede dar por seguro. En su peor año cayó ${pctN(P.BTC.plazos["1 año"].peor, 0)}.</p>`;
}
function linea(caja, S, f, x0, x1, alto = 170) {      // S = [nombre, color, valores]; mismo largo todas
  const W = ancho(caja), md = 70, a = 12, b = 22, n = S[0][2].length, T = S.flatMap(s => s[2]); let lo = Math.min(...T), hi = Math.max(...T); const h = (hi - lo) * .07 || 1; lo -= h; hi += h;
  const x = i => i / (n - 1) * (W - md), y = v => a + (hi - v) / (hi - lo) * (alto - a - b), st = redondo((hi - lo) / 3), g = []; for (let v = Math.ceil(lo / st) * st; v < hi; v += st) g.push(v);
  const fin = S.map(s => y(s[2][n - 1])); if (fin.length > 1 && Math.abs(fin[0] - fin[1]) < 15) { const q = fin[0] <= fin[1] ? 1 : -1, m = (fin[0] + fin[1]) / 2; fin[0] = m - 8 * q; fin[1] = m + 8 * q; }
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${alto}" width="${W}" height="${alto}" role="img" aria-label="${esc(S.map(s => s[0]).join(" y "))}">${g.map(v => `<line x1="0" x2="${W - md}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linea)"/>${fin.every(q => Math.abs(q - y(v)) > 14) ? `<text x="${W - md + 6}" y="${y(v) + 4}">${f(v)}</text>` : ""}`).join("")}
    ${S.map((s, k) => `<path d="${s[2].map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("")}" fill="none" stroke="${s[1]}" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(n - 1)}" cy="${y(s[2][n - 1])}" r="4.500" fill="${s[1]}" stroke="var(--superficie)" stroke-width="2"/><text x="${W - md + 8}" y="${fin[k] + 4}" style="fill:var(--tinta);font-size:14px">${f(s[2][n - 1])}</text>`).join("")}
    <text x="0" y="${alto - 5}">${x0}</text><text x="${W - md}" y="${alto - 5}" text-anchor="end">${x1}</text><line class="cur" y1="${a}" y2="${alto - b}" stroke="var(--tinta-2)" visibility="hidden"/></svg>`;
  return { al: (alMover, alSalir) => arrastre(caja, fr => { const i = Math.min(n - 1, Math.max(0, Math.round(fr * W / (W - md) * (n - 1)))), c = caja.querySelector(".cur"); c.setAttribute("x1", x(i)); c.setAttribute("x2", x(i)); c.setAttribute("visibility", "visible"); alMover(i); }, () => { caja.querySelector(".cur").setAttribute("visibility", "hidden"); alSalir(); }) };
}
const mesDe = (m0, i) => { const [y, m] = m0.split("-").map(Number); return new Date(y, m - 1 + i, 1).toLocaleDateString("es-CL", { month: "short", year: "numeric" }); };
function sello(p) { const L = 2 * Math.PI * 20; return `<svg class="sello" viewBox="0 0 46 46" role="img" aria-label="Puntaje ${p} de 100"><circle cx="23" cy="23" r="20" fill="none" stroke="var(--superficie-2)" stroke-width="4"/><circle cx="23" cy="23" r="20" fill="none" stroke="var(--acento)" stroke-width="4" stroke-linecap="${p ? "round" : "butt"}" stroke-dasharray="${(L * p / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 23 23)"/><text x="23" y="29" text-anchor="middle">${p}</text></svg>`; }
const TIPO = { etf: "Fondo", accion: "Acción", cripto: "Cripto" };
function ficha(a) {
  const P = a.partes || {}, E = a.empresa || {}, via = (t, v, m) => `<span>${t}</span><span class="via-b"><i style="width:${v / m * 100}%"></i></span><span class="num">${v} de ${m}</span>`, ia = ((LP.ia || {}).activos || {})[a.simbolo];
  return `<div class="ficha"><p class="texto">${esc(a.lectura)}</p>${ia ? `<ul class="checks"><li>${OK}<span><b>A favor:</b> ${esc(ia.a_favor)}</span></li><li>${NO}<span><b>En contra:</b> ${esc(ia.en_contra)}</span></li><li>${OJO}<span><b>Qué vigilar:</b> ${esc(ia.que_vigilar)}${enlace(ia.fuente)}</span></li></ul><p class="nota">Escrito por la IA el ${esc(LP.ia.fecha)}.</p>` : ""}<div class="lectura" id="lec-act"></div><div class="graf" id="g-act"></div>
    <div class="partes">${via("Tendencia", P.tendencia || 0, 40)}${via("Fuerza del año", P.fuerza || 0, 30)}${via("Estabilidad", P.estabilidad || 0, 30)}</div>
    <div class="pares">${par("Precio", "US$ " + num(a.precio))}${par("Al año", col(a.anual, pct(a.anual)), `promedio de ${a.anios} años`)}${par("Su peor caída", col(a.peor_caida, pct(a.peor_caida, 0)), "desde un máximo")}${par("Bajo su máximo", pct(a.desde_maximo, 0))}${par("Movimiento anual", "±" + pctN(a.volatilidad, 0), "qué tan brusco es")}
    ${E.pe > 0 ? par("Precio / utilidad", num(E.pe), "años de utilidad que se pagan") : ""}${E.crecimiento != null ? par("Ventas en un año", col(E.crecimiento, pct(E.crecimiento, 0))) : ""}${E.margen != null ? par("Ganancia por venta", pct(E.margen, 0)) : ""}</div></div>`;
}
function activos() {
  const O = { puntaje: a => a.puntaje, anual: a => a.anual ?? -9, tranquilo: a => -a.volatilidad, caida: a => a.desde_maximo == null ? 9 : -a.desde_maximo };
  opciones("tipos", [["todos", `Todos (${AC.length})`], ["etf", "Fondos"], ["accion", "Acciones"], ["cripto", "Criptos"]], () => tipoA, v => { tipoA = v; activos(); });
  opciones("orden", [["puntaje", "Más sanos"], ["anual", "Más rindieron"], ["tranquilo", "Más tranquilos"], ["caida", "Más caídos"]], () => ordenA, v => { ordenA = v; activos(); });
  const G = ((B.analisis_puntaje || {}).grupos || {}), g = k => (Object.entries(G).find(x => x[0].startsWith(k)) || [, {}])[1]["12"], fu = g("fuerte"), de = g("débil");
  $("largo-intro").innerHTML = `<p class="texto">El puntaje, de 0 a 100, mide qué tan sano viene cada uno: si va al alza, con cuánta fuerza y qué tan estable es. Toca uno para ver su análisis.</p>${fu && de ? `<details><summary>¿Un puntaje alto es señal de compra?</summary><p class="texto">No. Se comprobó con ${B.analisis_puntaje.etf} fondos desde ${B.analisis_puntaje.desde}: un año después, los de puntaje alto rindieron ${pct(fu.retorno_medio, 0)} y los de puntaje bajo ${pct(de.retorno_medio, 0)}. Lo que sí cambia es el susto: en los peores casos, los altos cayeron ${pctN(fu.peor_10, 0)} y los bajos ${pctN(de.peor_10, 0)}. Sirve para elegir tranquilidad, no para adivinar cuál sube más.</p></details>` : ""}${LP.ia && LP.ia.panorama ? `<p class="texto">${esc(LP.ia.panorama)}</p>` : ""}`;
  const L = AC.filter(a => tipoA === "todos" || a.tipo === tipoA).sort((x, y) => O[ordenA](y) - O[ordenA](x));
  const D = { puntaje: a => [a.ret_1a, "en 1 año"], anual: a => [a.anual, "al año"], tranquilo: a => [null, "±" + pctN(a.volatilidad, 0) + " al año"], caida: a => [a.desde_maximo, "del máximo"] }[ordenA];
  $("activos").innerHTML = L.length ? L.map(a => { const [v, t] = D(a); return `<li><button type="button" class="activo" data-a="${esc(a.simbolo)}" aria-expanded="${a.simbolo === abiertoA}">${sello(a.puntaje)}<span><span class="n">${esc(a.nombre)}</span><span class="q">${TIPO[a.tipo]}. ${esc(a.que)}</span></span><span class="p" style="text-align:right">${v == null ? "" : `<b class="num ${tono(v)}">${pct(v, 0)}</b><br>`}<span class="nota">${t}</span></span></button>${a.simbolo === abiertoA ? ficha(a) : ""}</li>`; }).join("") : `<li class="nota">Se llena en la próxima actualización del bot.</li>`;
  $("activos").onclick = ev => { const b = ev.target.closest("[data-a]"); if (!b) return; abiertoA = abiertoA === b.dataset.a ? null : b.dataset.a; activos(); };
  const a = porS[abiertoA]; if (a && $("g-act")) { const m = a.mensual, base = `Precio mes a mes desde ${mesDe(a.mes0, 0)}, en dólares.`, l = $("lec-act"); l.textContent = base;
    linea($("g-act"), [[a.nombre, "var(--acento)", m]], num, mesDe(a.mes0, 0), "hoy").al(i => { l.innerHTML = `${mesDe(a.mes0, i)}: US$ ${num(m[i])}, desde ahí ${col(m[m.length - 1] / m[i] - 1, pct(m[m.length - 1] / m[i] - 1, 0))}`; }, () => { l.textContent = base; }); }
}
const MEZ = { sp: ["Solo S&P 500", { SPY: 1 }], mundo: ["Bolsa mundial", { VT: 1 }], mitad: ["Bolsa, bonos y oro", { SPY: .6, TLT: .25, GLD: .15 }], pizca: ["Con 5% de Bitcoin", { SPY: .57, TLT: .24, GLD: .14, BTC: .05 }], btc: ["Solo Bitcoin", { BTC: 1 }] };
function ahorro(peso) {      // mismo monto cada mes; el aporte se reparte para volver a la mezcla
  const K = Object.keys(peso); if (K.some(s => !porS[s])) return null;
  const n = Math.min(...K.map(s => porS[s].mensual.length)), P = K.map(s => porS[s].mensual.slice(-n)); let v = 0, puesto = 0; const val = [], pu = [];
  for (let i = 0; i < n; i++) { if (i) v *= K.reduce((a, s, k) => a + peso[s] * P[k][i] / P[k][i - 1], 0); if (i < n - 1) { v += aporteM; puesto += aporteM; } val.push(v); pu.push(puesto); }
  let max = 1, idx = 1, ca = 0; for (let i = 1; i < n; i++) { idx *= K.reduce((a, s, k) => a + peso[s] * P[k][i] / P[k][i - 1], 0); max = Math.max(max, idx); ca = Math.min(ca, idx / max - 1); }
  return { val, pu, n, ca, mes0: mesDe(porS[K[0]].mes0, porS[K[0]].mensual.length - n) };
}
function mezclas() {
  const caja = $("mezclas"); if (!ahorro(MEZ.sp[1])) { caja.innerHTML = `<p class="nota">Se llena en la próxima actualización del bot.</p>`; return; }
  if (!$("aporte")) { caja.innerHTML = `<label class="campo">Cuánto al mes, en pesos<input id="aporte" type="number" inputmode="numeric" min="0" step="10000" value="${aporteM}"></label><div class="opciones" id="op-mez" role="group" aria-label="Mezcla"></div><div id="mez-res"></div>`;
    $("aporte").oninput = ev => { aporteM = Math.max(0, +ev.target.value || 0); guardar("aporte", aporteM); mezclas(); };
    opciones("op-mez", Object.entries(MEZ).filter(m => ahorro(m[1][1])).map(([k, m]) => [k, m[0]]), () => mezcla, v => { mezcla = v; mezclas(); }); }
  const r = ahorro(MEZ[mezcla][1]), n = r.n, F = r.val[n - 1], Q = r.pu[n - 1], K = Object.entries(MEZ[mezcla][1]); if (!Q) { $("mez-res").innerHTML = `<p class="nota">Escribe un monto.</p>`; return; }
  $("mez-res").innerHTML = `<p style="margin:12px 0 0" class="nota">Hoy tendrías</p><div class="resultado">${pesos(F)}</div><p class="texto">Habrías puesto ${pesos(Q)} desde ${r.mes0}: ${col(F - Q, pct(F / Q - 1, 0))}. En su peor momento la mezcla cayó ${pctN(r.ca, 0)}.</p>${K.length > 1 ? `<p class="nota">Reparto: ${K.map(([s, w]) => `${porS[s].nombre} ${Math.round(w * 100)}%`).join(", ")}.</p>` : ""}<div class="lectura" id="lec-mez"></div><div class="graf" id="g-mez"></div><div class="leyenda"><span style="--c:var(--acento)"><i></i>Lo que tendrías</span><span style="--c:var(--tercera)"><i></i>Lo que pusiste</span></div>
    <p class="nota">Son solo los últimos 5 años, con el dólar fijo y sin comisiones ni impuestos. Otros 5 años darían otro resultado.</p>`;
  const f = v => v >= 1e6 ? "$" + (v / 1e6).toLocaleString("es-CL", { maximumFractionDigits: 1 }) + " M" : pesos(v), l = $("lec-mez"), base = "Toca el gráfico para ver cada mes."; l.textContent = base;
  linea($("g-mez"), [["Lo que tendrías", "var(--acento)", r.val], ["Lo que pusiste", "var(--tercera)", r.pu]], f, r.mes0, "hoy").al(i => { l.textContent = `Mes ${i + 1}: tenías ${pesos(r.val[i])}, habías puesto ${pesos(r.pu[i])}`; }, () => { l.textContent = base; });
}
function ipos() {
  const Q = B.radar || {}, L = Q.ipos || []; $("ipos").innerHTML = L.length ? `<p class="nota">Revisado el ${esc(Q.ipos_actualizado || "")}. Lo actualiza la IA.</p><ul class="lista">${L.map(i => `<li><b>${esc(i.empresa)}</b> <span class="etq">${esc(i.estado)}</span><p class="nota">${esc(i.sector)}. ${esc(i.fecha_estimada)}</p><p class="texto">${esc(i.por_que_importa)}</p><p class="texto">Riesgos: ${esc(i.riesgos)}${enlace(i.fuente)}</p></li>`).join("")}</ul>` : `<p class="nota">Sin datos todavía.</p>`;
}

// ── Laboratorio ──────────────────────────────────────────────────────
const SIM = B.simulador; let simM = +(leer("sim-monto") || 1000000), filtroLab = "todas";
function simular() {
  const caja = $("sim-res"), inp = $("sim-monto"); if (!SIM) { caja.innerHTML = `<p class="nota">Se llena en la próxima actualización del bot.</p>`; return; }
  if (+inp.value !== simM) inp.value = simM;
  opciones("sim-chips", [["100000", "$100 mil"], ["500000", "$500 mil"], ["1000000", "$1 millón"], ["5000000", "$5 millones"]], () => String(simM), v => { simM = +v; guardar("sim-monto", simM); simular(); });
  const n = Math.min(SIM.largo.length, SIM.corto.length, (SIM.total || SIM.largo).length), t0 = Date.parse(SIM.desde + "T00:00:00Z"), A = {}; let eq = 1, max = 1, ca = 0; const r = [];
  for (let i = 0; i < n; i++) { const x = Math.max(-.99, SIM.total ? SIM.total[i] : SIM.largo[i] + SIM.corto[i]), y = new Date(t0 + i * 864e5).getUTCFullYear(); r.push(x); A[y] = (A[y] ?? 1) * (1 + x); eq *= 1 + x; max = Math.max(max, eq); ca = Math.min(ca, eq / max - 1); }
  const ys = Object.keys(A).filter(y => +y !== +SIM.desde.slice(0, 4)), g = r.filter(x => x > .0005), p = r.filter(x => x < -.0005), tope = Math.max(...ys.map(y => Math.abs(A[y] - 1)));
  const o = ys.map(y => A[y] - 1).sort((a, b) => a - b), tip = (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2;     // el año del medio: un solo año enorme (2021) no lo infla
  caja.innerHTML = simM > 0 ? `<p class="nota" style="margin:12px 0 0">En un año típico, con las reglas de hoy</p><div class="resultado">${col(tip, pesosS(simM * tip))}</div>
    <p class="texto">Es ${pct(tip, 0)}: el año del medio entre los últimos ${o.length}, después de comisiones. El peor dio ${pct(o[0], 0)} y el mejor ${pct(o[o.length - 1], 0)}. En el camino llegó a caer ${pctN(ca, 0)} desde un máximo: con ese monto, unos ${pesos(simM * ca)}.</p>
    <div class="pares">${par("Días con ganancia", pctN(g.length / n, 0), `en promedio ${pesosS(simM * g.reduce((a, x) => a + x, 0) / g.length)}`)}${par("Días con pérdida", pctN(p.length / n, 0), `en promedio ${pesosS(simM * p.reduce((a, x) => a + x, 0) / p.length)}`)}${par("Días sin operar", pctN(1 - (g.length + p.length) / n, 0), "esperando señal")}</div>
    <h3>Año por año</h3><div class="balanza">${ys.map(y => `<span>${y}</span><div class="b"><i style="width:${Math.abs(A[y] - 1) / tope * 55}%;background:var(--${A[y] >= 1 ? "sube" : "baja"})"></i><b>${pct(A[y] - 1, 0)}</b></div>`).join("")}</div>
    <p class="nota">Antes este simulador mostraba mucho más. Estaba inflado: usaba 5 criptos que hoy sabemos que sobrevivieron. Ahora usa las 5 más transadas de cada momento${SIM.total ? ", y suma acciones y oro" : ""}. Lo que viene puede ser peor que lo que pasó.</p>` : `<p class="nota">Escribe un monto.</p>`;
}
const NP = B.noticias_prueba;     // bot/sombra_noticias.py
// Veredictos: "si" en uso, "no" descartado, "ojo" prometedor, sin dinero todavía. Números de los backtest_*.py del repositorio.
const PRUEBAS = [
  ["si", "Seguir la tendencia de 21 y 50 días", "Compra lo que sube y apuesta contra lo que cae. Es lo que mejor ha resistido, en los años buenos y en los malos.", "Moskowitz, Ooi y Pedersen (2012), Time Series Momentum"],
  ["si", "No comprar si BTC está a la baja", "Desde el 13 de noviembre, comprar las 20 criptos más grandes con tendencia habría perdido 2,5%, y las medianas 23%.", "Liu, Tsyvinski y Wu (2022), Common Risk Factors in Cryptocurrency"],
  ["si", "Salir del corto si rebota 7%", "Subió el resultado de 8,6% a 15,8% al año, mejor en las dos mitades de la historia."],
  ["si", "Si el lote mínimo arriesga más de 6%, probar otra cripto", "El corto de BTC del 22 de diciembre arriesgaba 8,8% del capital porque Binance no deja apostar menos. Con la regla nueva: 18,2% al año contra 14,5%, y menos caída."],
  ["si", "Acciones y oro dentro de Binance", "Activado el 24 de diciembre. Comprar S&P 500, Nasdaq y oro solo cuando van al alza dio 9,1% al año desde 2006, con peor caída de 18%. Junto al resto, el año típico simulado sube de 21% a 31%. Son versiones digitales: además del precio, dependen de la empresa que las emite.", "Moreira y Muir (2017), Volatility-Managed Portfolios"],
  ["no", "Muchas ganancias chicas y rápidas", "960 combinaciones de entrar y salir rápido, con costos reales. Solo 1% ganó en 2020 a 2023, 5% en 2024 a 2026 y ninguna en los dos períodos. Con meta de 1% y stop de 5% acierta 82% de las veces y aun así pierde: una mala se come muchas buenas."],
  ["no", "Subirse a los movimientos bruscos", "Seguir un golpe de precio de 3 a 6 horas se veía muy bien en las 5 criptos del bot. En otras 5 que no se habían mirado perdió en 7 de 8 pruebas: era suerte."],
  ["no", "Comprar con noticias buenas", "En dos años de titulares, comprar BTC después de una noticia muy buena perdió en promedio 0,05% y 0,22% al día siguiente. Cuando la noticia sale, el precio ya subió."],
  ["no", "Tomar la ganancia antes", "Guardar más, o desde +3%, bajó el resultado de 16% a entre 2% y 11% al año. Se pierden las pocas caídas grandes que pagan todo."],
  ["no", "Acercar el stop", "Con tope de 4% o 5% de pérdida, el resultado es parecido, pero la peor caída pasa de 34% a cerca de 60%: el ruido normal lo saca antes de tiempo."],
  ["no", "Criptos chicas y medianas en largo", "Comprando las del puesto 21 al 400 cuando subían: entre −8% y −17% al año con el filtro de BTC, y mucho peor sin él. Por cada una que explota, muchas se hunden."],
  ["no", "Criptos chicas y medianas en corto", "Una canasta de 5 a 10 perdió entre 14% y 22% al año, en las dos mitades. Rebotan muy fuerte y eso se come las caídas."],
  ["no", "Comprar las fuertes y vender las débiles a la vez", "Entre −9% y +2% al año con costos reales. No compensa.", "Liu, Tsyvinski y Wu (2022)"],
  ["no", "Operar titulares al minuto", "Se midieron 9.814 titulares de un año contra el precio de BTC. Entrando un minuto después, aciertan 50%: el precio ya se movió. El bot los lee como contexto, no para operar."],
  ["no", "Predecir el próximo minuto o la próxima hora", "El modelo acierta apenas más que el azar y las comisiones se llevan más de lo que gana."],
  ["no", "Velas japonesas", "Un modelo que solo mira la forma de las velas pierde dinero en las 150 criptos más transadas, y sacarlas del modelo completo no lo empeora.", "Marshall, Young y Rose (2006), Candlestick Technical Trading Strategies"],
  ["ojo", "Machine learning para elegir entre 50 criptos", "Con unas 30 señales, ordena las criptos algo mejor que el azar. Comprando las mejores y vendiendo las peores dio cerca de 12% al año, con caída de 32%. Se probaron 36 combinaciones, así que puede ser suerte, y pide unas 20 posiciones a la vez: con este capital no alcanza.", "Bailey y López de Prado (2014), The Deflated Sharpe Ratio"],
  ["ojo", "Señal de noticias a 7 días", "En vivo viene acertando más que el azar, pero son pocas mediciones. Se sigue midiendo antes de darle dinero."],
  ["ojo", "Apostar a la baja tras una noticia mala", `Con stop de 3% y salida a las 24 horas, ganó 22% y 35% en los dos años medidos. Son pocas operaciones para confiar, así que se prueba en vivo sin dinero. ${NP && NP.n ? `Van ${NP.n} de ${NP.minimo}: ${NP.ganadas} ganadas, ${pct(NP.total)} en total.` : "Todavía no hay ninguna medida en vivo."}`],
];
function laboratorio() {
  simular(); $("sim-monto").oninput = ev => { simM = Math.max(0, +ev.target.value || 0); guardar("sim-monto", simM); clearTimeout(simular.t); simular.t = setTimeout(simular, 300); };
  const V = { si: ["En uso", OK], no: ["Descartado", NO], ojo: ["Prometedor", OJO] }, cuantas = v => PRUEBAS.filter(p => p[0] === v).length;
  const pinta = () => { $("pruebas").innerHTML = PRUEBAS.filter(p => filtroLab === "todas" || p[0] === filtroLab).map(([v, t, x, c]) => `<li class="prueba">${V[v][1]}<div><b>${t}</b> <span class="etq">${V[v][0]}</span><p>${x}</p>${c ? `<p class="cita">${c}</p>` : ""}</div></li>`).join(""); };
  opciones("filtro-lab", [["todas", `Todas (${PRUEBAS.length})`], ["si", `En uso (${cuantas("si")})`], ["ojo", `Prometedoras (${cuantas("ojo")})`], ["no", `Descartadas (${cuantas("no")})`]], () => filtroLab, v => { filtroLab = v; pinta(); }); pinta();
  const L = B.limites || {}, h = (() => { const c = new Date(); c.setUTCHours(24, 0, 0, 0); return hora(c); })();
  $("reglas").innerHTML = `<h3 style="color:var(--largo)">Largo: gana si sube</h3><p class="texto">Compra BTC, ETH, SOL, BNB o XRP, hasta 3 a la vez, si suben hace 21 días y están sobre su promedio de 50. Solo si BTC también. Vende cuando la tendencia se corta o toca el stop.</p>
    <h3 style="color:var(--corto)">Corto: gana si baja</h3><p class="texto">Con BTC a la baja, a las ${h} apuesta contra la que más cae, sin apalancamiento. El stop va a 2 veces el movimiento normal de un día, con tope de 10%. Desde +5% asegura la mitad de lo ganado.</p>
    ${BO ? `<h3 style="color:var(--tercera)">Acciones y oro: gana si suben</h3><p class="texto">Compra S&amp;P 500, Nasdaq 100 y oro dentro de Binance, un tercio cada uno, hasta ${pctN(BO.parte, 0)} del capital y sin apalancamiento. Compra si el precio está sobre su promedio de 200 días, el de 50 está sobre el de 200 y vale más que hace 6 meses. Vende cuando eso deja de cumplirse, o si cae ${pctN(BO.stop, 0)} desde la compra.</p>` : ""}
    <h3>Límites</h3><ul class="checks">${li(OK, `Cada corto arriesga cerca de ${pctN(L.riesgo_op || .05, 0)} del capital, y nunca más de ${pctN(L.riesgo_max_op || .06, 0)}. Los abiertos antes del 23 de diciembre no tenían ese tope.`)}${li(OK, `Si el corto pierde ${pctN(L.perdida_max || .25, 0)} desde su inicio, deja de operar solo.`)}${li(OK, "La clave de Binance no permite retiros.")}${li(OK, "Los stops quedan puestos en Binance: funcionan aunque el servidor se caiga.")}</ul>`;
  const I = B.ia, H = I.historial || {}, D = (I.decisiones || []).slice(0, 5);
  $("ia").innerHTML = `<div class="pares">${par("Estado", IA_OK ? "Conectada" : "Desconectada")}${par("Decisiones medidas", H.decisiones_evaluadas ?? "—")}${par("Veces que cambió la regla", H.desvios_de_la_base ?? "—", H.desvios_de_la_base ? `${H.desvios_que_superaron_a_la_base} mejoraron` : "")}</div><p class="texto" style="margin-top:12px">Lee noticias y titulares y revisa cada decisión. Se gana más poder solo si sus cambios le ganan a las reglas.</p>
    ${D.length ? `<details><summary>Últimas decisiones</summary><ul class="lista">${D.map(d => `<li><span class="nota">${dia(d.fecha)}, ${hora(d.fecha)}. Confianza ${Math.round((d.confianza || 0) * 100)}%</span><p class="texto">${esc(d.tesis)}</p></li>`).join("")}</ul></details>` : ""}`;
  salud();
}
function salud() {
  const f = (ok, t, v) => `<li class="fila"><span style="display:flex;gap:8px;align-items:center">${ok ? OK : NO}${t}</span><span class="nota" style="text-align:right">${v}</span></li>`, at = atraso(), tt = TIT.ts ? (Date.now() / 1000 - TIT.ts) / 60 : null;
  $("salud").innerHTML = `<ul class="lista">${f(at < 2.5, "Bot", "hace " + duracion(at * 3600))}${f(!VIVO.error && VIVO.t, "Precios de Binance", VIVO.t ? "en vivo" : "sin conexión")}${R && R.pos ? f(!!R.pos.stop, "Stop en Binance", num(R.pos.stop)) : ""}${f(IA_OK, "IA", IA_OK ? "conectada" : "hay que iniciar sesión")}${f(tt != null && tt < 60, "Titulares al minuto", tt == null ? "sin datos" : "hace " + duracion(tt * 60))}${f(!!LP.actualizado, "Largo plazo", LP.actualizado ? "al " + LP.actualizado.split("-").reverse().join("-") : "sin datos")}</ul>`;
}

// ── Navegación y ajustes ─────────────────────────────────────────────
const VISTAS = { hoy: pintarHoy, resultados, mercado: () => { velas(); titulares(); senales(); voces(); listaPrecios(); }, futuro: () => { paciencia(); activos(); mezclas(); ipos(); }, lab: laboratorio };
let vista = "hoy";
function ir(v, guardarHash = true) {
  vista = VISTAS[v] ? v : AJ.inicio in VISTAS ? AJ.inicio : "hoy";
  document.querySelectorAll(".vista").forEach(x => x.classList.toggle("activa", x.id === "v-" + vista));
  document.querySelectorAll("#nav button").forEach(b => b.dataset.v === vista ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  VISTAS[vista](); if (guardarHash) { history.replaceState(null, "", "#" + vista); scrollTo(0, 0); }
}
$("nav").onclick = ev => { const b = ev.target.closest("button"); if (b) ir(b.dataset.v); };
const repintar = () => { avisos(); ir(vista, false); };
const noche = matchMedia("(prefers-color-scheme: dark)");
function aplicarTema() { const n = AJ.tema === "noche" || (AJ.tema === "auto" && noche.matches); document.documentElement.dataset.tema = n ? "noche" : "dia"; document.querySelector("meta[name=theme-color]").content = n ? "#06141a" : "#dfecf0"; }
noche.addEventListener("change", aplicarTema);
const OJO_A = `<svg viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/></svg>`, OJO_C = `<svg viewBox="0 0 24 24"><path d="M3 10c2.500 3 5.500 4.500 9 4.500s6.500-1.500 9-4.500M6 13.500 4.500 16M12 14.500V18M18 13.500l1.500 2.500"/></svg>`;
const pintaOjo = () => { $("b-ocultar").innerHTML = AJ.ocultar ? OJO_C : OJO_A; $("b-ocultar").setAttribute("aria-label", AJ.ocultar ? "Mostrar montos" : "Ocultar montos"); };
$("b-ocultar").onclick = () => { AJ.ocultar = !AJ.ocultar; guardar("ocultar", AJ.ocultar ? "1" : "0"); pintaOjo(); repintar(); };
const LISTAS = { moneda: [["clp", "Pesos"], ["usdt", "USDT"]], tema: [["auto", "Según el celular"], ["dia", "Día"], ["noche", "Noche"]], inicio: [["hoy", "Hoy"], ["resultados", "Resultados"], ["mercado", "Mercado"], ["futuro", "Largo plazo"], ["lab", "Laboratorio"]], cada: [["5", "5 s"], ["10", "10 s"], ["30", "30 s"], ["60", "1 min"]] };
let reloj; const programar = () => { clearInterval(reloj); reloj = setInterval(() => { if (!document.hidden) preciosEnVivo(); }, +AJ.cada * 1000); };
document.querySelectorAll("[data-ajuste]").forEach(el => { const k = el.dataset.ajuste; opciones(el, LISTAS[k], () => AJ[k], v => { AJ[k] = v; guardar(k, v); if (k === "tema") aplicarTema(); if (k === "cada") programar(); if (k === "moneda") repintar(); }); });
$("b-ajustes").onclick = () => $("ajustes").showModal(); $("aj-cerrar").onclick = () => $("ajustes").close(); $("ajustes").onclick = ev => { if (ev.target === $("ajustes")) $("ajustes").close(); };

// ── Arranque ─────────────────────────────────────────────────────────
$("pie").textContent = `Datos del bot: ${B.generado}. El bot puede perder todo el capital asignado. Los resultados pasados no garantizan los futuros. No es asesoría financiera.`;
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("instalar").hidden = true;
aplicarTema(); pintaOjo(); avisos(); pintarHoy(); titulares(); ir(location.hash.slice(1), false); preciosEnVivo(); traerVivoBot(); programar();
setInterval(estadoDatos, 5000); setInterval(() => { if (!document.hidden) traerVivoBot(); }, 180000);
let espera, anchoV = innerWidth;
addEventListener("hashchange", () => { if (location.hash.slice(1) !== vista) ir(location.hash.slice(1)); });
addEventListener("resize", () => { if (innerWidth === anchoV) return; anchoV = innerWidth; clearTimeout(espera); espera = setTimeout(() => ir(vista, false), 150); });
// El archivo completo sale cada hora: si tiene más de 65 min se recarga al volver a la app.
const recargarSiViejo = () => { let u = 0; try { u = +sessionStorage.getItem("recarga") || 0; } catch (e) {} if (!document.hidden && Date.now() / 1000 - B.generado_ts > 3900 && Date.now() - u > 600000) { try { sessionStorage.setItem("recarga", Date.now()); } catch (e) {} location.reload(); } };
setInterval(recargarSiViejo, 300000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { recargarSiViejo(); preciosEnVivo(); traerVivoBot(); } });
