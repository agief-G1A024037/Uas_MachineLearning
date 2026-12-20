"""Ekspor parameter regresi dan data ke JavaScript agar demo bisa berjalan luring."""
import json
from model import ROOT, experiment, load_data, OUT, coverage
from visual import draw


def export(p, model, name, buffer, metrics, result):
    if name != "Ridge":
        raise ValueError("Demo mengimplementasikan Ridge. Sesuaikan inferensi jika model berubah.")
    scaler, ridge = model.steps[0][1], model.steps[1][1]
    weights = ridge.coef_ / scaler.scale_
    data = {
        "dates": p.index.strftime("%Y-%m-%d").tolist(), "prices": p.astype(int).tolist(),
        "start": int(p.index.get_loc(result.index[0])), "end": int(p.index.get_loc(result.index[-1])),
        "coef": dict(zip(scaler.feature_names_in_, weights.tolist())),
        "bias": float(ridge.intercept_ - weights @ scaler.mean_),
        "buffer": buffer, "mae": metrics.loc[("uji", name), "MAE"],
    }
    (ROOT / "static" / "data.js").write_text(
        "// Dibuat oleh export.py dari data/bengkulu.csv\nconst DATA = " +
        json.dumps(data, allow_nan=False, ensure_ascii=False) + ";\n", encoding="utf-8")
    OUT.mkdir(exist_ok=True)
    for table, stem in [(metrics, "metrik"), (result, "prediksi"), (coverage(result), "anggaran")]:
        table.to_csv(OUT / f"{stem}.csv", float_format="%.6f", lineterminator="\n")
    draw(p, result)


if __name__ == "__main__":
    price = load_data()
    export(price, *experiment(price))
