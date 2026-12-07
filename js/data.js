const DataService = {
  rows: [],
  rows63: [],
  geojson: null,
  geojson63: null,
  provinces: [], // unique 34 units: { province, province_vi, type, region }
  provinces63: [], // unique 63 units: { province, province_vi, merged_into, type, region }
  years: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  numericCols: [
    "grdp_current_bn_vnd",
    "population_thousand",
    "grdp_per_capita_mn_vnd",
    "grdp_real_growth_pct",
    "agri_share_pct",
    "industry_share_pct",
    "services_share_pct",
    "fdi_registered_usd_mn",
    "pci_score",
    "avg_income_mn_vnd_month"
  ],

  async load() {
    const parseRow = (d) => {
      const obj = {
        province: d.province,
        province_vi: d.province_vi,
        merged_into: d.merged_into || null,
        type: d.type,
        region: d.region,
        year: +d.year,
        is_synthetic: +d.is_synthetic
      };
      this.numericCols.forEach((c) => {
        obj[c] = +d[c];
      });
      return obj;
    };

    const [csvData, csv63, gj, gj63] = await Promise.all([
      d3.csv("data/vieteconmap_synthetic_data.csv", parseRow),
      d3.csv("data/vieteconmap_63_provinces_2015_2024.csv", parseRow),
      d3.json("data/vietnam_34_provinces.geojson"),
      d3.json("data/vietnam_63_provinces.geojson")
    ]);

    this.rows = csvData;
    this.rows63 = csv63;
    this.geojson = gj;
    this.geojson63 = gj63;

    // Normalize GeoJSON province name to match CSV province_vi
    this.geojson.features.forEach((f) => {
      let name = f.properties.ten_tinh || "";
      if (name === "TP. Hồ Chí Minh") name = "Hồ Chí Minh";
      f.properties.match_vi = name;
    });
    this.geojson63.features.forEach((f) => {
      f.properties.match_vi = f.properties.name || "";
    });

    const seen = new Map();
    this.rows.forEach((r) => {
      if (!seen.has(r.province)) {
        seen.set(r.province, {
          province: r.province,
          province_vi: r.province_vi,
          type: r.type,
          region: r.region
        });
      }
    });
    this.provinces = Array.from(seen.values()).sort((a, b) =>
      a.province.localeCompare(b.province)
    );

    const seen63 = new Map();
    this.rows63.forEach((r) => {
      if (!seen63.has(r.province)) {
        seen63.set(r.province, {
          province: r.province,
          province_vi: r.province_vi,
          merged_into: r.merged_into,
          type: r.type,
          region: r.region
        });
      }
    });
    this.provinces63 = Array.from(seen63.values()).sort((a, b) =>
      a.province_vi.localeCompare(b.province_vi, "vi")
    );
  },

  getActiveGeojson(year) {
    return year < 2025 ? this.geojson63 : this.geojson;
  },

  getYearData(year, region = "All") {
    const src = year < 2025 ? this.rows63 : this.rows;
    return src.filter(
      (r) => r.year === year && (region === "All" || r.region === region)
    );
  },

  getHarmonizedYearData(year, region = "All") {
    return this.rows.filter(
      (r) => r.year === year && (region === "All" || r.region === region)
    );
  },

  getHarmonizedRanked(year, indicator, region = "All") {
    const list = this.getHarmonizedYearData(year, region).slice();
    list.sort((a, b) => d3.descending(a[indicator], b[indicator]));
    list.forEach((d, i) => (d._rank = i + 1));
    return list;
  },

  getProvinceSeries(province, yearContext = 2025) {
    if (yearContext < 2025) {
      const s63 = this.rows63.filter((r) => r.province === province);
      if (s63.length > 0) return s63.sort((a, b) => a.year - b.year);
    }
    const s34 = this.rows.filter((r) => r.province === province);
    if (s34.length > 0) return s34.sort((a, b) => a.year - b.year);
    return this.rows63
      .filter((r) => r.province === province)
      .sort((a, b) => a.year - b.year);
  },

  resolveSelectionForYear(selectedProvince, year) {
    if (!selectedProvince) return null;
    if (year >= 2025) {
      if (this.provinces.some((p) => p.province === selectedProvince)) {
        return selectedProvince;
      }
      const oldObj = this.provinces63.find((p) => p.province === selectedProvince);
      if (oldObj && oldObj.merged_into) {
        const target = this.provinces.find((p) => p.province_vi === oldObj.merged_into);
        if (target) return target.province;
      }
      return null;
    } else {
      if (this.provinces63.some((p) => p.province === selectedProvince)) {
        return selectedProvince;
      }
      const newObj = this.provinces.find((p) => p.province === selectedProvince);
      if (newObj) {
        const exact = this.provinces63.find(
          (p) =>
            p.province_vi === newObj.province_vi ||
            (newObj.province_vi === "Hồ Chí Minh" && p.province_vi === "Hồ Chí Minh city") ||
            (newObj.province_vi === "Huế" && p.province_vi === "Thừa Thiên - Huế")
        );
        if (exact) return exact.province;
        const firstMember = this.provinces63.find((p) => p.merged_into === newObj.province_vi);
        if (firstMember) return firstMember.province;
      }
      return null;
    }
  },

  resolveTo34Province(provName) {
    if (!provName) return null;
    if (this.provinces.some((p) => p.province === provName)) return provName;
    const oldObj = this.provinces63.find((p) => p.province === provName);
    if (oldObj && oldObj.merged_into) {
      const target = this.provinces.find((p) => p.province_vi === oldObj.merged_into);
      if (target) return target.province;
    }
    return null;
  },

  getNationalAvgSeries(indicator, use63 = false) {
    if (use63) {
      const yrs = this.years.filter((y) => y < 2025);
      return yrs.map((y) => {
        const yrRows = this.rows63.filter((r) => r.year === y);
        return {
          year: y,
          value: d3.mean(yrRows, (d) => d[indicator])
        };
      });
    }
    return this.years.map((y) => {
      const yrRows = this.rows.filter((r) => r.year === y);
      return {
        year: y,
        value: d3.mean(yrRows, (d) => d[indicator])
      };
    });
  },

  getRanked(year, indicator, region = "All") {
    const list = this.getYearData(year, region).slice();
    list.sort((a, b) => d3.descending(a[indicator], b[indicator]));
    list.forEach((d, i) => (d._rank = i + 1));
    return list;
  },

  getAllRanksForIndicator(indicator) {
    // Returns map: year -> Map(province -> rank) across the 34 harmonized units (2015-2025)
    const map = new Map();
    this.years.forEach((y) => {
      const ranked = this.rows
        .filter((r) => r.year === y)
        .slice()
        .sort((a, b) => d3.descending(a[indicator], b[indicator]));
      const m = new Map();
      ranked.forEach((d, i) => m.set(d.province, i + 1));
      map.set(y, m);
    });
    return map;
  },

  getConcentrationSeries() {
    // Always compute across the 34 harmonized units so 2015-2025 is consistent (HHI 987 -> 899)
    return this.years.map((y) => {
      const yr = this.getHarmonizedRanked(y, "grdp_current_bn_vnd", "All");
      const total = d3.sum(yr, (d) => d.grdp_current_bn_vnd);
      const top1 = (yr[0].grdp_current_bn_vnd / total) * 100;
      const top3 = (d3.sum(yr.slice(0, 3), (d) => d.grdp_current_bn_vnd) / total) * 100;
      const top5 = (d3.sum(yr.slice(0, 5), (d) => d.grdp_current_bn_vnd) / total) * 100;
      const hhi = d3.sum(yr, (d) => Math.pow((d.grdp_current_bn_vnd / total) * 100, 2));
      return { year: y, top1, top3, top5, hhi };
    });
  },

  pearson(x, y) {
    const n = x.length;
    if (n < 2) return 0;
    const mx = d3.mean(x);
    const my = d3.mean(y);
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      const vx = x[i] - mx;
      const vy = y[i] - my;
      num += vx * vy;
      dx += vx * vx;
      dy += vy * vy;
    }
    return dx && dy ? num / Math.sqrt(dx * dy) : 0;
  },

  spearman(x, y) {
    const rank = (arr) => {
      const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
      const ranks = new Array(arr.length);
      sorted.forEach((item, idx) => (ranks[item.i] = idx + 1));
      return ranks;
    };
    return this.pearson(rank(x), rank(y));
  },

  linearRegression(x, y) {
    const n = x.length;
    const mx = d3.mean(x);
    const my = d3.mean(y);
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      num += (x[i] - mx) * (y[i] - my);
      den += (x[i] - mx) * (x[i] - mx);
    }
    const slope = den ? num / den : 0;
    const intercept = my - slope * mx;
    return { slope, intercept };
  }
};
