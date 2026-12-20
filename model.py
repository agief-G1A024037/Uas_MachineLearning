"""Eksperimen harga cabai merah keriting di Bengkulu, 2020–2023."""
from hashlib import sha256
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "bengkulu.csv"
OUT = ROOT / "hasil"
SHA = "126770eead548fa07f72ea54458058202c8069ef48b5b39433d8f04585e4380c"
CHILI = "Cabai Merah Keriting"
BASE = "Harga terakhir"
HORIZON = 5


def load_data():
    if sha256(DATA.read_bytes()).hexdigest() != SHA:
        raise ValueError("Checksum CSV berbeda. Lihat data/README.md.")
    raw = pd.read_csv(DATA, parse_dates=["Tanggal"], index_col="Tanggal")
    if raw.index.has_duplicates or not raw.index.is_monotonic_increasing:
        raise ValueError("Tanggal harus unik dan terurut.")
    price = raw[CHILI].dropna()
    if not np.isfinite(price).all() or price.min() <= 0:
        raise ValueError("Harga harus positif dan berhingga.")
    return price


def features(p):
    """Fitur tersedia tepat setelah harga ke-t tercatat."""
    x = pd.DataFrame({"harga": p})
    for n in (1, 2, 5, 10, 20):
        x[f"ubah_{n}"] = p.diff(n)
    for n in (5, 20):
        x[f"jarak_{n}"] = p - p.rolling(n).mean()
        x[f"simpangan_{n}"] = p.rolling(n).std()
    return x


def samples(p):
    x = features(p)
    # Rata-rata t+1 sampai t+5. Tanggal t tidak ikut dalam target.
    x["aktual"] = p.rolling(HORIZON).mean().shift(-HORIZON)
    x["akhir"] = p.index.to_series().shift(-HORIZON)
    return x.dropna()


def split(s):
    # Buang jendela target yang melintasi batas periode.
    return (s[s.akhir < "2022-01-01"],
            s[(s.index >= "2022-01-01") & (s.akhir < "2023-01-01")],
            s[s.index >= "2023-01-01"])


def fit(train):
    x = train.drop(columns=["aktual", "akhir"])
    # Belajar koreksi atas harga terakhir agar acuan yang kuat tetap dipakai.
    y = train.aktual - train.harga
    models = {
        BASE: None,
        "Ridge": make_pipeline(StandardScaler(), Ridge(alpha=80)),
        "Random Forest": RandomForestRegressor(
            n_estimators=250, min_samples_leaf=10, max_features=.7, random_state=37),
    }
    for model in models.values():
        if model is not None:
            model.fit(x, y)
    return models


def predict(model, x):
    correction = 0 if model is None else model.predict(x)
    return (x.harga + correction).clip(lower=0)


def evaluate(models, frame):
    x = frame.drop(columns=["aktual", "akhir"])
    pred = pd.DataFrame({k: predict(m, x) for k, m in models.items()})
    err = pred.sub(frame.aktual, axis=0)
    scores = pd.DataFrame({
        "MAE": err.abs().mean(), "RMSE": np.sqrt(err.pow(2).mean()),
        "MAPE_pct": err.abs().div(frame.aktual, axis=0).mean() * 100,
    }).rename_axis("model")
    return scores, pred


def experiment(p):
    train, valid, test = split(samples(p))
    models = fit(train)
    val_scores, val_pred = evaluate(models, valid)
    chosen = val_scores.MAE.idxmin()
    # Satu sisi: kuantil 90% dari selisih aktual dikurangi prediksi.
    buffer = max(0., float((valid.aktual - val_pred[chosen]).quantile(.90)))
    test_scores, predictions = evaluate(models, test)
    metrics = pd.concat({"validasi": val_scores, "uji": test_scores}, names=["periode"])
    results = test[["akhir", "aktual"]].join(predictions)
    results["prediksi"] = predictions[chosen]
    results["dengan_cadangan"] = results.prediksi + buffer
    results["acuan_cadangan"] = results[BASE] + max(0., (valid.aktual - valid.harga).quantile(.90))
    results["galat_absolut"] = abs(results.aktual - results.prediksi)
    return models[chosen], chosen, buffer, metrics, results


def coverage(results):
    """Belanja dengan jumlah kg sama pada tiap tanggal. Ukur juga sisa anggaran."""
    rows = {}
    for key in (BASE, "prediksi", "acuan_cadangan", "dengan_cadangan"):
        rest = results[key] - results.aktual
        rows[key] = {"cukup": (rest >= 0).sum(), "cukup_pct": (rest >= 0).mean() * 100,
                     "rerata_sisa_Rp_kg": rest.clip(lower=0).mean(),
                     "rerata_kurang_Rp_kg": (-rest).clip(lower=0).mean()}
    return pd.DataFrame(rows).T.rename_axis("skenario")
