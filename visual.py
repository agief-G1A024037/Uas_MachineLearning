"""Grafik eksplorasi dari periode latih dan diagnostik periode uji."""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from model import OUT, experiment, load_data

GREEN, RED, INK = "#00695a", "#d2472f", "#15362d"


def save(ax, name, title, unit):
    ax.set_title(title, loc="left", pad=14, fontweight="bold", color=INK, fontsize=14)
    ax.set_ylabel(unit)
    ax.set_axisbelow(True)
    ax.grid(axis="y", color="#e1ebe7")
    ax.spines[:].set_visible(False)
    ax.tick_params(colors=INK, length=0, pad=7)
    ax.figure.savefig(OUT / f"{name}.png", dpi=145, bbox_inches="tight")
    plt.close(ax.figure)


def draw(p, r):
    OUT.mkdir(exist_ok=True)
    train = p.loc[:"2021-12-31"] / 1000
    _, ax = plt.subplots(figsize=(9, 3.2))
    ax.plot(train, color="#82b9ac", lw=1.4, label="Harga tercatat")
    ax.plot(train.rolling(20).mean(), color=GREEN, label="Rata-rata 20 catatan")
    ax.legend(frameon=False, ncol=2, loc="upper left")
    ax.set_ylim(10, 76)
    save(ax, "01_tren", "Harga cabai merah keriting di Bengkulu, 2020–2021", "Ribu Rp/kg")

    _, ax = plt.subplots(figsize=(9, 3.2))
    ax.hist(train, bins=range(15, 71, 5), color=GREEN, edgecolor="white")
    ax.axvline(train.median(), color=RED, label=f"Median Rp{train.median()*1000:,.0f}/kg")
    ax.legend(frameon=False)
    ax.set_xlabel("Ribu Rp/kg")
    save(ax, "02_distribusi", "Sebaran harga pada periode latih", "Jumlah catatan")

    _, ax = plt.subplots(figsize=(9, 3.2))
    changes = train.diff()
    ax.scatter(changes.shift(), changes, color=GREEN, alpha=.45, s=19, linewidths=0)
    ax.axhline(0, color=INK, lw=.6)
    ax.axvline(0, color=INK, lw=.6)
    ax.set_xlabel("Perubahan sebelumnya (ribu Rp/kg)")
    save(ax, "03_perubahan", f"Perubahan berurutan berkorelasi {changes.autocorr():.2f}",
         "Perubahan saat ini (ribu Rp/kg)")

    _, ax = plt.subplots(figsize=(9, 3.2))
    ax.plot(r.aktual / 1000, color=INK, label="Rata-rata aktual")
    ax.plot(r.prediksi / 1000, color=RED, label="Prediksi", lw=1.5)
    ax.legend(frameon=False)
    ax.set_xlabel("Tanggal acuan")
    save(ax, "04_uji", "Prediksi dan realisasi untuk lima catatan berikutnya, 2023", "Ribu Rp/kg")


if __name__ == "__main__":
    price = load_data()
    draw(price, experiment(price)[-1])
