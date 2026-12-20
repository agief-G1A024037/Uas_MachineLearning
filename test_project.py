"""Jalankan dengan python -m unittest -v."""
import unittest

import numpy as np
import pandas as pd

from model import (BASE, OUT, coverage, experiment, features, load_data,
                   predict, samples, split)


class TestCabai(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.p = load_data()
        cls.s = samples(cls.p)
        cls.model, cls.name, cls.buffer, cls.metrics, cls.r = experiment(cls.p)

    def test_dataset(self):
        self.assertEqual(len(self.p), 994)
        self.assertEqual(self.p.index[-1], pd.Timestamp("2023-12-29"))

    def test_forward_mean(self):
        for date, row in self.s.iterrows():
            i = self.p.index.get_loc(date)
            self.assertEqual(row.akhir, self.p.index[i + 5])
            self.assertAlmostEqual(row.aktual, self.p.iloc[i+1:i+6].mean())

    def test_features_ignore_future(self):
        temp = self.p.copy()
        temp.iloc[500:] *= 10
        pd.testing.assert_frame_equal(features(temp).iloc[:500], features(self.p).iloc[:500])

    def test_split(self):
        tr, va, te = split(self.s)
        self.assertEqual([len(tr), len(va), len(te)], [465, 241, 253])
        self.assertLess(tr.akhir.max(), va.index.min())
        self.assertLess(va.akhir.max(), te.index.min())
        self.assertEqual(self.model[0].n_samples_seen_, len(tr))

    def test_selection(self):
        self.assertEqual(self.name, self.metrics.loc["validasi"].MAE.idxmin())
        self.assertEqual(self.name, "Ridge")
        self.assertEqual(self.metrics.loc[("uji", BASE), "MAE"], 3010)
        self.assertAlmostEqual(self.metrics.loc[("uji", self.name), "MAE"], 2766.31, places=2)

    def test_calibration(self):
        valid = split(self.s)[1]
        err = valid.aktual - predict(self.model, valid.drop(columns=["aktual", "akhir"]))
        self.assertAlmostEqual(err.quantile(.90), self.buffer)
        self.assertEqual(coverage(self.r).loc["dengan_cadangan", "cukup"], 232)

    def test_csv_reproduces(self):
        saved = pd.read_csv(OUT / "prediksi.csv", index_col=0, parse_dates=[0, 1])
        self.assertTrue(saved.index.equals(self.r.index))
        np.testing.assert_allclose(saved.prediksi, self.r.prediksi, atol=1e-5, rtol=0)


if __name__ == "__main__":
    unittest.main()
