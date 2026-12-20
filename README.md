# CabaiKita · Prediksi harga cabai merah keriting di Bengkulu

**Proyek akhir Machine Learning · Informatika, Universitas Bengkulu · Tema ekonomi**

Berapa anggaran yang perlu disiapkan UMKM kuliner untuk lima kali membeli cabai? CabaiKita memperkirakan harga rata-rata dari 21 catatan terakhir dan menghitung biaya untuk jumlah kilogram yang dibagi rata. Simulasi memakai harga historis Bengkulu tahun 2020–2023.

[Unduh proyek ZIP](https://github.com/agief-G1A024037/Uas_MachineLearning/archive/refs/heads/main.zip) · [Notebook dengan hasil](Analisis.ipynb) · [Dataset dan sumber](data/README.md) · [Prediksi per tanggal](hasil/prediksi.csv)

![Tampilan aplikasi CabaiKita dengan simulasi tanggal 20 Desember 2023](hasil/demo.png)

## Menjalankan demo

1. Unduh ZIP dan ekstrak seluruh folder. Buka **index.html** di Chrome atau Edge. Aplikasi bisa dipakai tanpa server, koneksi internet, atau instalasi Python.
2. Pilih **20 Desember 2023** dan kebutuhan **10 kg**. Total pembelian dibagi menjadi lima kali 2 kg. Prediksi rata-rata Rp55.494/kg menghasilkan biaya sekitar Rp554.942. Dengan cadangan, anggarannya Rp612.748.
3. Klik **Bandingkan dengan realisasi**. Rata-rata aktual Rp52.810/kg menghasilkan biaya Rp528.100. Ubah jumlah kg atau matikan cadangan dan amati perubahan sisa dana. Semua biaya memakai nilai sebelum pembulatan.
4. Buka **Evaluasi model** lalu pilih contoh 25 Oktober. Lonjakan pada periode itu membuat anggaran kurang meskipun cadangan aktif.
5. Untuk data sendiri, masukkan 21 harga berurutan tanpa tanda ribuan. Perhitungan berlangsung di browser. Data masukan tidak dikirim atau disimpan.

## Pertanyaan, asumsi, dan rancangan

Harga cabai dapat berubah tajam. Sebagai contoh lokal, [ANTARA Bengkulu melaporkan perubahan harga di Rejang Lebong](https://bengkulu.antaranews.com/amp/berita/341238/harga-jual-cabai-merah-keriting-di-rejang-lebong-bengkulu-naik). Berita tersebut memberi konteks masalah dan tidak menjadi data pelatihan.

Asumsi awalnya, memakai harga terakhir sudah memadai untuk memperkirakan biaya. Dua rancangan dipertimbangkan.

- **Grafik prediksi** menampilkan harga rata-rata per kg. Pengguna masih harus menghitung biaya dan menentukan dana cadangan sendiri.
- **Kalkulator anggaran** memakai prediksi yang sama, memperhitungkan volume pembelian dan menampilkan cadangan opsional. Pengguna dapat membuka realisasi setelah melihat hasil untuk memeriksa kekurangan atau kelebihan dana.

Rancangan kedua dipilih karena kesalahan kecil pun dapat membuat uang belanja kurang. Dalam uji historis, prediksi tunggal hanya mencukupi 122 dari 253 skenario. Revisi teknis menambahkan cadangan dari galat validasi dan pembanding realisasi. Efektivitas operasional diukur melalui proporsi anggaran cukup, sisa, serta kekurangan dana.

## Data dan eksperimen

[Data ifpd Bengkulu](data/README.md) mencakup 1.043 tanggal. Setelah mengeluarkan 49 nilai kosong, tersisa 994 harga. Target adalah rata-rata lima **pencatatan yang tersedia** sesudah tanggal acuan. Pada 246 dari 253 kasus uji, catatan kelima jatuh tujuh hari kalender kemudian. Sisanya memerlukan 8–11 hari.

- **Latih 2020–2021** sebanyak 465 contoh, **validasi 2022** sebanyak 241, dan **uji 2023** sebanyak 253. Dua puluh tanggal awal diperlukan untuk riwayat, lima tanggal akhir belum memiliki target lengkap, dan sepuluh contoh dibuang karena target melintasi batas periode.
- [Tren](hasil/01_tren.png), [distribusi](hasil/02_distribusi.png), dan [perubahan berurutan](hasil/03_perubahan.png) dianalisis pada periode latih. Model memakai harga terakhir, perubahan harga, jarak dari rata-rata bergerak, dan simpangan baku.
- Ridge dan Random Forest mempelajari selisih target terhadap harga terakhir. Standardisasi Ridge hanya dipelajari pada data latih. Setiap prediksi memakai riwayat hingga tanggal acuan. Parameter tetap selama validasi dan uji.

| Metode | MAE validasi | MAE uji | RMSE uji | MAPE uji |
| --- | ---: | ---: | ---: | ---: |
| Harga terakhir | Rp3.652 | Rp3.010 | Rp4.360 | 6,99% |
| **Ridge** | **Rp3.216** | Rp2.766 | Rp4.259 | 6,34% |
| Random Forest | Rp3.346 | Rp2.762 | Rp4.170 | 6,49% |

**Ridge dipilih berdasarkan MAE validasi terkecil.** Pada uji, MAE Ridge turun 8,10% dibanding harga terakhir. Random Forest mengungguli Ridge sekitar Rp4/kg pada MAE uji. Pemilihan tetap mengikuti validasi agar hasil uji tidak dipakai untuk memilih model. [Lihat metrik lengkap](hasil/metrik.csv).

![Perbandingan prediksi dan realisasi pada tahun 2023](hasil/04_uji.png)

Kesalahan terbesar terjadi pada 15 Desember 2023. Model memprediksi Rp80.831/kg ketika rata-rata aktual turun menjadi Rp59.700/kg. Pada 25 Oktober prediksi terlalu rendah sekitar Rp20.347/kg. Riwayat harga saja belum cukup untuk mengantisipasi perubahan mendadak.

## Pengujian anggaran

Cadangan dihitung dari persentil ke-90 selisih aktual dikurangi prediksi pada validasi. Hasilnya Rp5.781/kg untuk Ridge dan Rp4.660/kg untuk pembanding. Besaran ini tetap saat pengujian.

| Strategi | Cukup dari 253 | Rata-rata sisa/kg | Rata-rata kurang/kg |
| --- | ---: | ---: | ---: |
| Harga terakhir | 132 | Rp1.409 | Rp1.601 |
| Ridge | 122 | Rp1.128 | Rp1.638 |
| Harga terakhir + cadangan | 226 | Rp4.845 | Rp377 |
| Ridge + cadangan | 232 | Rp5.603 | Rp332 |

Sisa dan kekurangan dihitung atas seluruh skenario dengan nilai nol jika tidak terjadi. [Hasil simulasi](hasil/anggaran.csv) menunjukkan tambahan enam skenario tercukupi dibanding pembanding dengan cadangan, dengan rata-rata sisa dana sekitar Rp758/kg lebih besar. Dana tersisa tidak sama dengan penghematan. Jendela pengujian bertumpang tindih, jadi 253 skenario bukan 253 pengguna independen.

## Mengulang eksperimen

Gunakan Python 3.12–3.14. Versi yang diuji adalah Python 3.14, NumPy 2.5.5, pandas 3.1.2, scikit-learn 1.10.0, dan Matplotlib 3.11.2. Jalankan dari direktori utama dengan lingkungan virtual aktif.

```bash
python -m pip install -r requirements.txt
python export.py
python -m unittest -v
python -m jupyter nbconvert --to notebook --execute --inplace Analisis.ipynb
```

- [model.py](model.py) memuat CSV, membuat fitur, melatih model, dan mengukur galat. [visual.py](visual.py) membuat empat grafik.
- [export.py](export.py) memperbarui berkas hasil serta [parameter Ridge](static/data.js). Browser [menghitung fitur dan prediksi](static/app.js) secara lokal. Teks ringkasan evaluasi pada halaman dan README merujuk pada eksperimen ini dan perlu disesuaikan bila mengganti data.
- [test_project.py](test_project.py) menguji urutan waktu, target, kebocoran fitur, pemilihan model, cadangan, dan kesesuaian CSV. Uji antarmuka opsional memerlukan Chrome dan Node.js dengan Playwright. Jalankan `npm install --no-save --package-lock=false playwright` lalu `node test_browser.cjs`.

## Batas penggunaan

Prototipe ini merupakan simulasi historis. Harga wilayah dapat berbeda dari harga pemasok tertentu. Data sendiri di luar periode uji belum divalidasi. Belum ada bukti pengujian oleh dua pengguna. [Protokol uji](UJI_PENGGUNA.md) memisahkan hasil teknis dari umpan balik manusia.

Verifikasi teknis mencakup checksum data, eksekusi notebook, tujuh tes Python, dan perbandingan seluruh 253 prediksi browser dengan Python.
