# Data harga pangan Bengkulu

Berkas [bengkulu.csv](bengkulu.csv) adalah ekspor tabel **Bengkulu** dari paket R **ifpd 0.1.0**. CSV disertakan apa adanya. Pengolahan berlangsung di memori saat program dijalankan.

- Fadhlul Mubarak, Vinny Yuliani Sundara, Nurniswah dan Fakhrur Razi (2024). *Indonesia Food Prices Data*. [CRAN](https://doi.org/10.32614/CRAN.package.ifpd) · [Dokumentasi tabel](https://mubarakfadhlul.r-universe.dev/ifpd/doc/manual.html) · [Unduh CSV](https://mubarakfadhlul.r-universe.dev/ifpd/data/Bengkulu/csv).
- Lisensi paket sumber [GPL-3](GPL-3.0.txt). Deret di `static/data.js` merupakan turunan tabel ini yang disaring ke harga tersedia dan dibentuk oleh `export.py`.
- SHA-256 berkas CSV `126770eead548fa07f72ea54458058202c8069ef48b5b39433d8f04585e4380c`.
- 1.043 tanggal unik dari 1 Januari 2020 hingga 29 Desember 2023. Terdapat satu kolom tanggal dan 31 seri harga pangan. Tabel berskala wilayah Bengkulu. Tidak ada identitas pemasok, lokasi kios atau transaksi pelanggan.

| Variabel | Arti dan penggunaan |
| --- | --- |
| Tanggal | Tanggal acuan dalam format YYYY-MM-DD. Menentukan urutan dan periode evaluasi. |
| Cabai Merah Keriting | Harga komoditas yang dipakai untuk fitur serta pembentukan target masa depan. |
| 30 kolom lainnya | Seri pangan yang tidak digunakan dalam model. |
| aktual | Kolom turunan di tabel hasil, rata-rata harga pada lima pencatatan sesudah tanggal acuan. |
| akhir | Tanggal terakhir yang ikut dalam perhitungan target. |

Aplikasi menafsirkan angka harga sebagai rupiah per kg mengikuti konvensi komoditas cabai merah keriting di [PIHPS Bank Indonesia](https://www.bi.go.id/Hargapangan/). Dokumentasi ifpd tidak mencantumkan satuan pada nama kolom. Sumber berkas yang dipakai adalah ifpd.

Sebanyak 49 tanggal tanpa harga cabai dikeluarkan. Lima pencatatan ke depan bisa memakan lebih dari satu minggu kalender. Perubahan pada hari tanpa data tidak diketahui. Tidak dilakukan interpolasi, penyalinan harga terakhir ke tanggal kosong, atau pembuangan lonjakan riil.
