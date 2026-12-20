"use strict";
const $ = (id) => document.getElementById(id);
const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
const fmt = (i, year = false) =>
  new Date(DATA.dates[i] + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: year ? "long" : "short",
    year: year ? "numeric" : undefined,
  });
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;

function ridge(a) {
  const last = a.at(-1),
    x = { harga: last };
  for (const n of [1, 2, 5, 10, 20]) x["ubah_" + n] = last - a.at(-1 - n);
  for (const n of [5, 20]) {
    const w = a.slice(-n),
      m = mean(w);
    x["jarak_" + n] = last - m;
    x["simpangan_" + n] = Math.sqrt(
      w.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1),
    );
  }
  const correction = Object.entries(DATA.coef).reduce(
    (s, [k, v]) => s + x[k] * v,
    DATA.bias,
  );
  return Math.max(0, last + correction);
}

let index = DATA.dates.indexOf("2023-12-20"),
  custom = null,
  show = false;
function graph(a, pred, future) {
  const W = Math.max(260, $("plot").clientWidth),
    H = W < 450 ? 205 : 235;
  const min = Math.min(...a, pred, ...future),
    max = Math.max(...a, pred, ...future);
  const step = Math.max(1000, Math.ceil((max - min) / 4000) * 1000);
  const low = Math.floor(min / step) * step,
    high = low + 5 * step;
  const x = (i) => 45 + (i * (W - 60)) / 25,
    y = (v) => H - 33 - ((v - low) * (H - 50)) / (high - low);
  const line = (x1, y1, x2, y2, color, w = 1, dash = "") =>
    `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  const label = (xx, yy, text, anchor = "middle", fill = "#536961") =>
    `<text x="${xx}" y="${yy}" text-anchor="${anchor}" fill="${fill}" font-size="11">${text}</text>`;
  const path = (vals, offset = 0) =>
    vals.map((v, i) => (i ? "L" : "M") + x(i + offset) + "," + y(v)).join(" ");
  let s = `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Riwayat 21 harga dan prediksi rata-rata lima pencatatan, skala ribu rupiah per kg">
    <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#57b392" stop-opacity=".32"/><stop offset="1" stop-color="#57b392" stop-opacity=".02"/></linearGradient></defs>
    <rect x="${x(20)}" y="9" width="${x(25) - x(20) + 6}" height="${H - 40}" fill="#fff3ec" rx="6"/>`;
  for (let j = 0; j <= 5; j++) {
    const v = low + j * step;
    s +=
      line(x(0), y(v), x(25) + 5, y(v), "#dfe8e1", 1, "3 3") +
      label(36, y(v) + 4, v / 1000 + " rb", "end");
  }
  for (const j of W < 450 ? [0, 10, 20] : [0, 5, 10, 15, 20]) {
    s += label(x(j), H - 9, custom ? "#" + (j + 1) : fmt(index - 20 + j));
  }
  s += `<path d="${path(a)} L${x(20)},${y(low)} L${x(0)},${y(low)} Z" fill="url(#fill)"/>
        <path d="${path(a)}" stroke="#10644d" stroke-width="2.7" stroke-linejoin="round" fill="none"/>`;
  s +=
    line(x(20), y(a.at(-1)), x(21), y(pred), "#c13e24", 2, "3 3") +
    line(x(21), y(pred), x(25), y(pred), "#c13e24", 3, "6 3");
  if (future.length)
    s += `<path d="${path([a.at(-1), ...future], 20)}" fill="none" stroke="#57458b" stroke-width="2.4"/>`;
  [...a, ...future].forEach((v, j) => {
    s += `<circle cx="${x(j)}" cy="${y(v)}" r="${j === 20 ? 5 : 2.8}" stroke="white" fill="${j > 20 ? "#57458b" : "#10644d"}"><title>${custom ? "#" + (j + 1) : fmt(index - 20 + j)} · ${rp(v)}</title></circle>`;
  });
  s += `<circle cx="${x(25)}" cy="${y(pred)}" r="4" fill="#c13e24"/>`;
  $("plot").innerHTML = s + "</svg>";
}

function update() {
  const a = custom || DATA.prices.slice(index - 20, index + 1);
  const last = a.at(-1),
    pred = ridge(a),
    change = (pred / last - 1) * 100;
  $("date").value = custom ? "manual" : String(index);
  $("prev").disabled = !!custom || index === DATA.start;
  $("next").disabled = !!custom || index === DATA.end;
  $("pred").textContent = rp(pred);
  $("delta").textContent =
    (change > 0 ? "↑ " : change < 0 ? "↓ " : "") +
    Math.abs(change).toFixed(1).replace(".", ",") +
    "%";
  $("delta").classList.toggle("up", change > 0);
  $("last").textContent =
    "Harga terakhir " +
    rp(last) +
    "/kg" +
    (custom ? " · data sendiri" : " · " + fmt(index, true));
  $("detail").hidden = !!custom;
  $("legend").hidden = $("actual").hidden = !show;
  $("reveal").textContent = show
    ? "Sembunyikan realisasi"
    : "Bandingkan dengan realisasi";
  $("reveal").setAttribute("aria-expanded", String(show));
  const future = show ? DATA.prices.slice(index + 1, index + 6) : [];
  graph(a, pred, future);
  const kg = $("kg").valueAsNumber,
    ok = $("kg").checkValidity();
  const extra = $("buffer").checked ? DATA.buffer : 0;
  const total = (pred + extra) * kg;
  $("per").textContent = ok
    ? (kg / 5).toLocaleString("id-ID", { maximumFractionDigits: 2 }) +
      " kg per pembelian"
    : "Masukkan 0,1–1.000 kg, kelipatan 0,1 kg.";
  $("cost").textContent = ok ? rp(kg * pred) : "—";
  $("extra").textContent = ok
    ? rp(Math.round(total) - Math.round(kg * pred))
    : "—";
  $("total").textContent = ok ? rp(total) : "—";
  const kgText = ok ? kg.toLocaleString("id-ID", { maximumFractionDigits: 2 }) : "";
  const perKg = ok ? (kg / 5).toLocaleString("id-ID", { maximumFractionDigits: 2 }) : "";
  $("budget-formula").textContent = ok
    ? "Total anggaran = (harga prediksi/kg + cadangan/kg) × total kg. " +
      "(" + rp(pred) + " + " + rp(extra) + ") × " + kgText + " ≈ " + rp(total) + "."
    : "Masukkan jumlah kg yang valid untuk melihat rincian.";
  $("purchase-rows").innerHTML = ok
    ? Array.from({ length: 5 }, (_, i) =>
        "<tr><th scope=\"row\">" + (i + 1) + "</th><td>" + perKg +
        "</td><td>" + rp(pred) + "</td><td>" + rp(pred * kg / 5) +
        "</td><td>" + rp(extra * kg / 5) + "</td><td>" + rp(total / 5) + "</td></tr>"
      ).join("")
    : '<tr><td colspan="6">Jumlah kg belum valid.</td></tr>';
  $("cost-formula").textContent = ok ? rp(pred) + "/kg × " + kgText + " kg ≈ " + rp(kg * pred) : "Masukkan jumlah kg yang valid.";
  $("reserve-formula").textContent = ok ? rp(extra) + "/kg × " + kgText + " kg ≈ " + rp(kg * extra) : "—";
  $("purchase-total").textContent = ok ? rp(total / 5) + " (termasuk cadangan jika aktif)" : "—";
  if (custom) {
    $("explain").textContent = extra
      ? "Cadangan memakai galat validasi Bengkulu 2022. Kecukupan untuk harga masukan sendiri belum diuji."
      : "Anggaran memakai prediksi tanpa cadangan. Kecukupannya untuk harga masukan sendiri belum diuji.";
  } else {
    $("explain").textContent = extra
      ? "Cadangan " +
        rp(extra) +
        "/kg berasal dari galat validasi. Anggaran ini cukup pada 232 dari 253 simulasi tahun 2023."
      : "Tanpa cadangan, anggaran cukup pada 122 dari 253 simulasi tahun 2023.";
  }
  if (show) {
    const truth = mean(future),
      rest = total - truth * kg;
    $("actual").innerHTML =
      `<b>${rp(truth)}/kg · ${fmt(index + 1)} – ${fmt(index + 5)}</b>Selisih prediksi ${rp(Math.abs(pred - truth))}/kg` +
      (ok
        ? `<br>Biaya aktual ${rp(kg * truth)} · ${rest >= 0 ? "sisa" : "kurang"} ${rp(Math.abs(rest))}`
        : "");
  }
}
function choose(i) {
  index = i;
  custom = null;
  show = false;
  $("manual")?.remove();
  $("values").value = DATA.prices.slice(i - 20, i + 1).join(" ");
  $("error").textContent = "";
  update();
}
for (let i = DATA.end; i >= DATA.start; i--)
  $("date").add(new Option(fmt(i, true), String(i)));
$("date").onchange = () => choose(Number($("date").value));
$("prev").onclick = () => choose(index - 1);
$("next").onclick = () => choose(index + 1);
$("reveal").onclick = () => {
  show = !show;
  update();
};
$("kg").oninput = $("buffer").onchange = update;
for (const [id, step] of [
  ["minus", -0.5],
  ["plus", 0.5],
])
  $(id).onclick = () => {
    $("kg").value = Math.max(
      0.1,
      Math.min(1000, (Number($("kg").value) || 0) + step),
    ).toFixed(1);
    update();
  };
$("use").onclick = () => {
  const tokens = $("values").value.trim().split(/\s+/);
  if (
    tokens.length !== 21 ||
    tokens.some((t) => !/^\d{1,6}$/.test(t) || Number(t) < 1)
  ) {
    $("error").textContent =
      "Perlu tepat 21 harga, masing-masing bilangan bulat 1–999999 tanpa tanda ribuan.";
    return;
  }
  custom = tokens.map(Number);
  show = false;
  if (!$("manual")) {
    const option = new Option("Data sendiri", "manual");
    option.id = "manual";
    $("date").add(option);
  }
  $("error").textContent = "";
  update();
  window.scrollTo(0, 0);
};
$("reset").onclick = () => {
  choose(index);
  window.scrollTo(0, 0);
};
function tab(about) {
  $("sim").hidden = about;
  $("evaluation").hidden = !about;
  $("home").setAttribute("aria-pressed", String(!about));
  $("about").setAttribute("aria-pressed", String(about));
  if (!about) update();
  window.scrollTo(0, 0);
}
$("home").onclick = () => tab(false);
$("about").onclick = () => tab(true);
$("panel-evaluation").onclick = () => {
  tab(true);
  $("evaluation-title").focus();
};
$("fail").onclick = () => {
  choose(DATA.dates.indexOf("2023-10-25"));
  tab(false);
  show = true;
  update();
};
window.addEventListener("resize", () => {
  if (!$("sim").hidden) update();
});
choose(index);
