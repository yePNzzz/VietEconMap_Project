const State = {
  lang: "vi",
  tab: "overview",
  year: 2025,
  indicator: "grdp_per_capita_mn_vnd",
  region: "All",
  selectedProvince: null,
  compareList: ["Ho Chi Minh City", "Hanoi", "Hai Phong"],
  playing: false,
  playTimer: null,
  racePlaying: false,
  raceTimer: null,
  raceYear: 2015,
  brushedProvinces: new Set(),
  storyStep: 0,
  mapZoomTransform: d3.zoomIdentity,
  lastMapMode: null
};

const REGION_COLORS = {
  North: "#3b82f6",
  Centre: "#f59e0b",
  South: "#10b981",
  Highlands: "#ef4444"
};

// Tile-grid layout (col, row) approximating Vietnam's 34 provinces north-to-south
const TILE_POS = {
  "Lai Chau": [0, 0], "Dien Bien": [0, 1], "Lao Cai": [1, 0], "Tuyen Quang": [2, 0], "Cao Bang": [3, 0], "Lang Son": [4, 0],
  "Son La": [1, 1], "Phu Tho": [2, 1], "Thai Nguyen": [3, 1], "Bac Ninh": [4, 1], "Quang Ninh": [5, 1],
  "Hanoi": [2, 2], "Hung Yen": [3, 2], "Hai Phong": [4, 2],
  "Ninh Binh": [3, 3], "Thanh Hoa": [2, 3],
  "Nghe An": [2, 4], "Ha Tinh": [3, 4],
  "Quang Tri": [3, 5], "Hue": [4, 5],
  "Da Nang": [4, 6], "Quang Ngai": [4, 7],
  "Gia Lai": [3, 7], "Dak Lak": [3, 8], "Khanh Hoa": [4, 8],
  "Lam Dong": [3, 9], "Dong Nai": [2, 9],
  "Tay Ninh": [1, 9], "Ho Chi Minh City": [2, 10],
  "Dong Thap": [1, 10], "Vinh Long": [2, 11], "Can Tho": [1, 11],
  "An Giang": [0, 11], "Ca Mau": [1, 12]
};

const tooltip = d3.select("#tooltip");

function fmt(val, dec = 1) {
  if (val == null || isNaN(val)) return "—";
  return Number(val).toLocaleString("en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec
  });
}

function pName(rowOrObj) {
  return State.lang === "vi" ? rowOrObj.province_vi : rowOrObj.province;
}

function indMeta(key = State.indicator) {
  return (
    I18N[State.lang].indicators[key] ||
    (I18N[State.lang].extraIndicators && I18N[State.lang].extraIndicators[key]) ||
    { label: key, unit: "", short: key }
  );
}

function showTooltip(html, event) {
  tooltip.html(html).classed("hidden", false);
  const pad = 12;
  let x = event.clientX + pad;
  let y = event.clientY + pad;
  if (x + 240 > window.innerWidth) x = event.clientX - 250;
  if (y + 120 > window.innerHeight) y = event.clientY - 120;
  tooltip.style("left", x + "px").style("top", y + "px");
}

function hideTooltip() {
  tooltip.classed("hidden", true);
}

// =========================================================
// INITIALIZATION
// =========================================================
async function init() {
  await DataService.load();
  populateControls();
  bindEvents();
  applyLanguage();
  renderAll();
}

function populateControls() {
  const sel = d3.select("#indicatorSelect");
  sel.selectAll("option").remove();
  Object.entries(I18N[State.lang].indicators).forEach(([k, v]) => {
    sel.append("option").attr("value", k).text(v.label);
  });
  sel.property("value", State.indicator);

  const dl = d3.select("#provinceList");
  dl.selectAll("option").remove();
  DataService.provinces.forEach((p) => {
    dl.append("option").attr("value", p.province_vi);
    dl.append("option").attr("value", p.province);
  });
  // Also add 63 old province names for smart search
  const seen63 = new Set(DataService.provinces.map((p) => p.province_vi));
  DataService.rows63.forEach((r) => {
    if (!seen63.has(r.province_vi)) {
      seen63.add(r.province_vi);
      dl.append("option").attr("value", r.province_vi);
    }
  });

  const cSel = d3.select("#compareSelect");
  cSel.selectAll("option").remove();
  DataService.provinces.forEach((p) => {
    cSel.append("option").attr("value", p.province).text(`${p.province_vi} (${p.province})`);
  });

  const sxSel = d3.select("#scatterXSelect");
  const curSx = sxSel.property("value") || "fdi_registered_usd_mn";
  const sxOpts = State.lang === "vi" ? [
    ["fdi_registered_usd_mn", "Vốn FDI đăng ký (triệu USD)"],
    ["industry_share_pct", "Tỷ trọng Công nghiệp (%)"],
    ["agri_share_pct", "Tỷ trọng Nông nghiệp (%)"],
    ["avg_income_mn_vnd_month", "Thu nhập bình quân/tháng (triệu VND)"],
    ["pci_score", "Chỉ số PCI (điểm)"]
  ] : [
    ["fdi_registered_usd_mn", "Registered FDI (USD mn)"],
    ["industry_share_pct", "Industry Share (%)"],
    ["agri_share_pct", "Agriculture Share (%)"],
    ["avg_income_mn_vnd_month", "Avg Monthly Income (VND mn)"],
    ["pci_score", "PCI Score (pts)"]
  ];
  sxSel.selectAll("option").remove();
  sxOpts.forEach(([k, lbl]) => sxSel.append("option").attr("value", k).text(lbl));
  sxSel.property("value", curSx);
}

function bindEvents() {
  // Tabs
  d3.selectAll(".tab-btn").on("click", function () {
    const tab = d3.select(this).attr("data-tab");
    switchTab(tab);
  });

  // Indicator & Year
  d3.select("#indicatorSelect").on("change", function () {
    State.indicator = this.value;
    renderAll();
  });

  d3.select("#yearSlider").on("input", function () {
    State.year = +this.value;
    State.selectedProvince = DataService.resolveSelectionForYear(State.selectedProvince, State.year);
    d3.select("#yearValue").text(State.year);
    renderAll();
  });

  d3.select("#playBtn").on("click", togglePlay);

  // Region pills
  d3.selectAll("#regionPills .pill").on("click", function () {
    State.region = d3.select(this).attr("data-region");
    d3.selectAll("#regionPills .pill").classed("active", false);
    d3.select(this).classed("active", true);
    renderAll();
  });

  // Search (supports both 34 new and 63 old province names)
  d3.select("#provinceSearch").on("change", function () {
    const q = this.value.trim().toLowerCase();
    const match34 = DataService.provinces.find(
      (p) => p.province.toLowerCase() === q || p.province_vi.toLowerCase() === q
    );
    const match63 = DataService.rows63.find(
      (r) => r.province.toLowerCase() === q || r.province_vi.toLowerCase() === q
    );
    if (State.year < 2025 && match63) {
      selectProvince(match63.province);
      this.value = "";
    } else if (match34) {
      selectProvince(match34.province);
      this.value = "";
    } else if (match63) {
      const target34 = DataService.provinces.find((p) => p.province_vi === match63.merged_into);
      if (target34) selectProvince(target34.province);
      this.value = "";
    }
  });

  // Reset / Close detail
  d3.select("#resetSelectionBtn").on("click", () => {
    State.mapZoomTransform = d3.zoomIdentity;
    State.lastMapMode = null;
    selectProvince(null);
  });
  d3.select("#closeDetailBtn").on("click", () => selectProvince(null));

  // Compare
  d3.select("#addToCompareBtn").on("click", () => {
    const p34 = DataService.resolveTo34Province(State.selectedProvince);
    if (p34 && !State.compareList.includes(p34)) {
      State.compareList.push(p34);
    }
    if (p34) switchTab("compare");
  });
  d3.select("#addCompareSelectBtn").on("click", () => {
    const p = d3.select("#compareSelect").property("value");
    if (p && !State.compareList.includes(p)) {
      State.compareList.push(p);
      renderCompareTab();
    }
  });

  // Race
  d3.select("#racePlayBtn").on("click", toggleRacePlay);

  // Drivers
  d3.select("#scatterXSelect").on("change", renderDriversTab);
  d3.select("#clearBrushBtn").on("click", () => {
    State.brushedProvinces.clear();
    renderDriversTab();
  });
  d3.select("#resetPcBrushBtn").on("click", renderParallelCoords);

  // Dark Mode (SF Symbols moon / sun)
  const ICON_MOON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  const ICON_SUN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
  const setThemeIcon = (dark) => d3.select("#themeToggle").html(dark ? ICON_SUN : ICON_MOON);

  if (localStorage.getItem("vieteconmap_dark") === "1") {
    document.body.classList.add("dark");
    setThemeIcon(true);
  } else {
    setThemeIcon(false);
  }
  d3.select("#themeToggle").on("click", () => {
    const isDark = document.body.classList.toggle("dark");
    setThemeIcon(isDark);
    localStorage.setItem("vieteconmap_dark", isDark ? "1" : "0");
  });

  // Language
  d3.select("#langToggle").on("click", () => {
    State.lang = State.lang === "vi" ? "en" : "vi";
    d3.select("#langToggle").text(State.lang === "vi" ? "EN" : "VI");
    populateControls();
    applyLanguage();
    renderAll();
  });

  // Methodology Modal
  d3.select("#methodBtn").on("click", () => d3.select("#methodModal").classed("hidden", false));
  d3.select("#closeMethodBtn").on("click", () => d3.select("#methodModal").classed("hidden", true));

  // Story Mode
  d3.select("#storyBtn").on("click", () => {
    State.storyStep = 0;
    d3.select("#storyBar").classed("hidden", false);
    applyStoryStep();
  });
  d3.select("#storyCloseBtn").on("click", () => d3.select("#storyBar").classed("hidden", true));
  d3.select("#storyPrevBtn").on("click", () => {
    if (State.storyStep > 0) { State.storyStep--; applyStoryStep(); }
  });
  d3.select("#storyNextBtn").on("click", () => {
    const steps = I18N[State.lang].storySteps;
    if (State.storyStep < steps.length - 1) { State.storyStep++; applyStoryStep(); }
  });

  // Exports
  d3.select("#exportMapPng").on("click", () => exportSvgToPng("#choroplethMap svg", `vieteconmap_${State.indicator}_${State.year}.png`));
  d3.select("#exportCsvBtn").on("click", exportCurrentCsv);
}

function switchTab(tab) {
  State.tab = tab;
  d3.selectAll(".tab-btn").classed("active", false);
  d3.select(`.tab-btn[data-tab="${tab}"]`).classed("active", true);
  d3.selectAll(".tab-panel").classed("active", false);
  d3.select(`#tab-${tab}`).classed("active", true);
  renderAll();
}

function applyLanguage() {
  const dict = I18N[State.lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key]) el.placeholder = dict[key];
  });
  d3.select("#methodBody").html(dict.methodHtml);
}

function applyStoryStep() {
  const steps = I18N[State.lang].storySteps;
  const s = steps[State.storyStep];
  d3.select("#storyStepBadge").text(`${State.storyStep + 1} / ${steps.length}`);
  d3.select("#storyTitle").text(s.title);
  d3.select("#storyText").text(s.text);
  State.indicator = s.indicator;
  State.year = s.year;
  State.selectedProvince = DataService.resolveSelectionForYear(State.selectedProvince, State.year);
  d3.select("#indicatorSelect").property("value", State.indicator);
  d3.select("#yearSlider").property("value", State.year);
  d3.select("#yearValue").text(State.year);
  switchTab(s.tab);
}

function togglePlay() {
  State.playing = !State.playing;
  d3.select("#playBtn").text(State.playing ? "⏸" : "▶");
  if (State.playing) {
    State.playTimer = setInterval(() => {
      State.year = State.year >= 2025 ? 2015 : State.year + 1;
      State.selectedProvince = DataService.resolveSelectionForYear(State.selectedProvince, State.year);
      d3.select("#yearSlider").property("value", State.year);
      d3.select("#yearValue").text(State.year);
      renderAll();
    }, 900);
  } else {
    clearInterval(State.playTimer);
  }
}

function selectProvince(province) {
  State.selectedProvince = province;
  renderOverviewTab();
}

function renderAll() {
  if (State.tab === "overview") renderOverviewTab();
  else if (State.tab === "compare") renderCompareTab();
  else if (State.tab === "rankings") renderRankingsTab();
  else if (State.tab === "drivers") renderDriversTab();
}

// =========================================================
// TAB 1: OVERVIEW MAP (DESIGN A)
// =========================================================
function renderOverviewTab() {
  renderNationalKpis();
  renderChoroplethMap();
  if (State.selectedProvince) {
    d3.select("#rankingCard").classed("hidden", true);
    d3.select("#detailCard").classed("hidden", false);
    renderDetailPanel(State.selectedProvince);
  } else {
    d3.select("#rankingCard").classed("hidden", false);
    d3.select("#detailCard").classed("hidden", true);
    renderTop10();
  }
}

function renderNationalKpis() {
  const rows = DataService.getRanked(State.year, State.indicator, State.region);
  const totalGrdp = d3.sum(rows, (d) => d.grdp_current_bn_vnd);
  const avgVal = d3.mean(rows, (d) => d[State.indicator]);
  const top = rows[0];
  const bot = rows[rows.length - 1];
  const meta = indMeta();

  const cards = [
    { label: State.lang === "vi" ? "Tổng GRDP" : "Total GRDP", val: fmt(totalGrdp, 0), sub: State.lang === "vi" ? "tỷ VND" : "bn VND" },
    { label: State.lang === "vi" ? `TB ${meta.short}` : `Avg ${meta.short}`, val: fmt(avgVal, 1), sub: meta.unit },
    { label: State.lang === "vi" ? "Cao nhất" : "Highest", val: top ? pName(top) : "—", sub: top ? `${fmt(top[State.indicator], 1)} ${meta.unit}` : "" },
    { label: State.lang === "vi" ? "Thấp nhất" : "Lowest", val: bot ? pName(bot) : "—", sub: bot ? `${fmt(bot[State.indicator], 1)} ${meta.unit}` : "" }
  ];

  const container = d3.select("#nationalKpis").html("");
  cards.forEach((c) => {
    const div = container.append("div").attr("class", "kpi-card");
    div.append("div").attr("class", "kpi-label").text(c.label);
    div.append("div").attr("class", "kpi-val").text(c.val);
    div.append("div").attr("class", "kpi-sub").text(c.sub);
  });
}

function renderChoroplethMap() {
  const isPre = State.year < 2025;
  const mapMode = isPre ? "63" : "34";
  const activeGeo = DataService.getActiveGeojson(State.year);
  const unitCount = isPre ? 63 : 34;
  d3.select("#mapTitle").text(
    State.lang === "vi"
      ? `Bản đồ ${unitCount} tỉnh/thành (${isPre ? "Trước sáp nhập 2025" : "Sau sáp nhập 2025"})`
      : `${unitCount}-Province Map (${isPre ? "Pre-2025 Merger" : "Post-2025 Merger"})`
  );

  const container = d3.select("#choroplethMap");
  const width = container.node().clientWidth || 560;
  const height = 540;

  let svg = container.select("svg");
  let gMap = svg.select("g.map-layer");

  // Unified Vietnam + East Sea framing so 63-province and 34-province maps never jump scale
  const vnBounds = {
    type: "Feature",
    geometry: {
      type: "MultiPoint",
      coordinates: [[102.14, 8.2], [116.2, 23.4]]
    }
  };

  // Only rebuild SVG & paths if map mode (63 vs 34) changed or SVG not created yet
  if (svg.empty() || State.lastMapMode !== mapMode) {
    container.html("");
    State.lastMapMode = mapMode;
    svg = container.append("svg").attr("viewBox", `0 0 ${width} ${height}`).style("width", "100%").style("height", "100%");
    gMap = svg.append("g").attr("class", "map-layer");

    const zoomBehavior = d3.zoom()
      .scaleExtent([1, 8])
      .on("zoom", (event) => {
        State.mapZoomTransform = event.transform;
        gMap.attr("transform", event.transform);
      });

    svg.call(zoomBehavior);
    if (State.mapZoomTransform && (State.mapZoomTransform.k !== 1 || State.mapZoomTransform.x !== 0 || State.mapZoomTransform.y !== 0)) {
      svg.call(zoomBehavior.transform, State.mapZoomTransform);
    }

    const projection = d3.geoMercator().fitExtent([[16, 16], [width - 16, height - 16]], vnBounds);
    const path = d3.geoPath().projection(projection);

    gMap.selectAll("path.province-path")
      .data(activeGeo.features)
      .join("path")
      .attr("class", "province-path")
      .attr("d", path);

    // Sea label & Hoàng Sa / Trường Sa archipelagos
    const gSea = gMap.append("g").attr("class", "sea-annotations");
    const [seaX, seaY] = projection([112.8, 13.3]);
    gSea.append("text")
      .attr("x", seaX).attr("y", seaY)
      .attr("text-anchor", "middle")
      .attr("font-size", "11px")
      .attr("font-style", "italic")
      .attr("fill", "#64748b")
      .attr("opacity", 0.75)
      .attr("class", "sea-title");

    const archipelagos = [
      {
        id: "hoangsa",
        ownerVi: "Đà Nẵng",
        center: [112.0, 16.5],
        dots: [[-0.25, 0.15], [0.05, 0.22], [0.28, 0.08], [-0.12, -0.08], [0.18, -0.14], [0.35, -0.05]],
        vi: "QĐ. Hoàng Sa (Đà Nẵng)",
        en: "Hoang Sa (Da Nang)"
      },
      {
        id: "truongsa",
        ownerVi: "Khánh Hòa",
        center: [114.0, 9.8],
        dots: [[-0.45, 0.35], [-0.15, 0.45], [0.2, 0.3], [-0.3, 0.05], [0.05, 0.08], [0.38, -0.05], [-0.18, -0.25], [0.22, -0.28]],
        vi: "QĐ. Trường Sa (Khánh Hòa)",
        en: "Truong Sa (Khanh Hoa)"
      }
    ];

    archipelagos.forEach((arc) => {
      const [cx, cy] = projection(arc.center);
      const ga = gSea.append("g").attr("class", "archipelago-group").datum(arc);
      ga.append("ellipse")
        .attr("cx", cx).attr("cy", cy)
        .attr("rx", 24).attr("ry", 15)
        .attr("fill", "none")
        .attr("stroke", "#64748b")
        .attr("stroke-width", 0.9)
        .attr("stroke-dasharray", "3,2")
        .attr("opacity", 0.7);

      arc.dots.forEach(([dx, dy]) => {
        const [px, py] = projection([arc.center[0] + dx, arc.center[1] + dy]);
        ga.append("circle")
          .attr("cx", px).attr("cy", py)
          .attr("r", 2.3)
          .attr("stroke", "#ffffff")
          .attr("stroke-width", 0.6);
      });

      ga.append("text")
        .attr("x", cx).attr("y", cy + 26)
        .attr("text-anchor", "middle")
        .attr("font-size", "9.5px")
        .attr("font-weight", "600")
        .attr("fill", "#334155")
        .attr("class", "arc-label");
    });
  }

  const curRows = DataService.getRanked(State.year, State.indicator, "All");
  const prevRows = (State.year > 2015 && State.year !== 2025)
    ? DataService.getRanked(State.year - 1, State.indicator, "All")
    : (State.year === 2025 ? DataService.getHarmonizedRanked(2024, State.indicator, "All") : []);
  const byVi = new Map(curRows.map((d) => [d.province_vi, d]));
  const prevByVi = new Map(prevRows.map((d) => [d.province_vi, d]));

  const vals = curRows.map((d) => d[State.indicator]);
  const color = d3.scaleQuantize().domain([d3.min(vals), d3.max(vals)]).range(d3.schemeBlues[7]);
  const meta = indMeta();

  gMap.selectAll("path.province-path")
    .attr("class", (f) => {
      const row = byVi.get(f.properties.match_vi);
      let cls = "province-path";
      if (row && State.selectedProvince === row.province) cls += " selected";
      if (row && State.region !== "All" && row.region !== State.region) cls += " dimmed";
      return cls;
    })
    .attr("fill", (f) => {
      const row = byVi.get(f.properties.match_vi);
      return row ? color(row[State.indicator]) : "#e2e8f0";
    })
    .on("mousemove", (event, f) => {
      const row = byVi.get(f.properties.match_vi);
      if (!row) return;
      const prev = prevByVi.get(f.properties.match_vi);
      const diff = prev ? row[State.indicator] - prev[State.indicator] : null;
      const diffStr = diff != null ? `${diff >= 0 ? "+" : ""}${fmt(diff, 1)}` : "—";
      showTooltip(
        `<strong>${pName(row)}</strong> (${row.region})<br/>
        ${meta.short}: <b>${fmt(row[State.indicator], 1)}</b> ${meta.unit}<br/>
        Rank: #${row._rank} / ${unitCount}<br/>
        YoY: ${diffStr}`,
        event
      );
    })
    .on("mouseleave", hideTooltip)
    .on("click", (_, f) => {
      const row = byVi.get(f.properties.match_vi);
      if (row) selectProvince(row.province);
    });

  // Update Hoàng Sa & Trường Sa colors, labels, and tooltips
  gMap.select("text.sea-title").text(State.lang === "vi" ? "Biển Đông" : "East Sea");
  gMap.selectAll("g.archipelago-group").each(function (arc) {
    const g = d3.select(this);
    const ownerRow = byVi.get(arc.ownerVi);
    const fillCol = ownerRow ? color(ownerRow[State.indicator]) : "#60a5fa";
    const dimmed = ownerRow && State.region !== "All" && ownerRow.region !== State.region;
    g.style("opacity", dimmed ? 0.25 : 1);
    g.selectAll("circle").attr("fill", fillCol);
    g.select("text.arc-label").text(State.lang === "vi" ? arc.vi : arc.en);
    g.on("mousemove", (event) => {
      if (!ownerRow) return;
      showTooltip(
        `<strong>${State.lang === "vi" ? arc.vi : arc.en}</strong><br/>
        ${meta.short}: <b>${fmt(ownerRow[State.indicator], 1)}</b> ${meta.unit}<br/>
        Rank: #${ownerRow._rank} / ${unitCount}`,
        event
      );
    })
      .on("mouseleave", hideTooltip)
      .on("click", () => {
        if (ownerRow) selectProvince(ownerRow.province);
      });
  });

  // Legend
  const legend = d3.select("#mapLegend").html("");
  legend.append("span").text(fmt(d3.min(vals), 1));
  color.range().forEach((c) => {
    legend.append("span").style("display", "inline-block").style("width", "24px").style("height", "12px").style("background", c).style("border-radius", "2px");
  });
  legend.append("span").text(`${fmt(d3.max(vals), 1)} (${meta.unit})`);
}

function renderTop10() {
  const data = DataService.getRanked(State.year, State.indicator, State.region).slice(0, 10);
  const container = d3.select("#top10Chart").html("");
  const width = container.node().clientWidth || 440;
  const height = 280;
  const margin = { top: 8, right: 54, bottom: 20, left: 115 };

  const svg = container.append("svg").attr("viewBox", `0 0 ${width} ${height}`).style("width", "100%").style("height", "100%");
  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d[State.indicator]) || 1]).range([margin.left, width - margin.right]);
  const y = d3.scaleBand().domain(data.map((d) => pName(d))).range([margin.top, height - margin.bottom]).padding(0.22);

  svg.selectAll("rect")
    .data(data)
    .join("rect")
    .attr("x", margin.left)
    .attr("y", (d) => y(pName(d)))
    .attr("width", (d) => Math.max(2, x(d[State.indicator]) - margin.left))
    .attr("height", y.bandwidth())
    .attr("rx", 4)
    .attr("fill", (d, i) => (i === 0 ? "#1d4ed8" : "#60a5fa"))
    .style("cursor", "pointer")
    .on("click", (_, d) => selectProvince(d.province));

  svg.selectAll(".lbl")
    .data(data)
    .join("text")
    .attr("x", margin.left - 6)
    .attr("y", (d) => y(pName(d)) + y.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .attr("font-size", "11.5px")
    .attr("fill", "#334155")
    .text((d, i) => `${i + 1}. ${pName(d)}`);

  svg.selectAll(".val")
    .data(data)
    .join("text")
    .attr("x", (d) => x(d[State.indicator]) + 5)
    .attr("y", (d) => y(pName(d)) + y.bandwidth() / 2 + 4)
    .attr("font-size", "11px")
    .attr("font-weight", "600")
    .attr("fill", "#0f172a")
    .text((d) => fmt(d[State.indicator], 1));
}

function renderDetailPanel(province) {
  const isPre = State.year < 2025;
  const series = DataService.getProvinceSeries(province, State.year);
  const cur = series.find((d) => d.year === State.year) || series[series.length - 1];
  const feat = DataService.geojson.features.find((f) => f.properties.match_vi === cur.province_vi);
  const merger = cur.merged_into
    ? (State.lang === "vi" ? `Sáp nhập 2025 vào: ${cur.merged_into}` : `Merges in 2025 into: ${cur.merged_into}`)
    : (feat ? `${State.lang === "vi" ? "Sáp nhập từ:" : "Merged from:"} ${feat.properties.sap_nhap}` : "");

  d3.select("#detailName").text(`${pName(cur)} (${cur.type})`);
  d3.select("#detailMeta").text(`${cur.region} · ${merger}`);

  const kpis = [
    { label: "GRDP", val: fmt(cur.grdp_current_bn_vnd, 0), sub: State.lang === "vi" ? "tỷ VND" : "bn VND" },
    { label: State.lang === "vi" ? "GRDP/người" : "GRDP/cap", val: fmt(cur.grdp_per_capita_mn_vnd, 1), sub: State.lang === "vi" ? "tr. VND" : "mn VND" },
    { label: State.lang === "vi" ? "Tăng trưởng" : "Growth", val: fmt(cur.grdp_real_growth_pct, 2) + "%", sub: `PCI: ${fmt(cur.pci_score, 1)}` }
  ];
  const kpiBox = d3.select("#detailKpis").html("");
  kpis.forEach((k) => {
    const c = kpiBox.append("div").attr("class", "kpi-card");
    c.append("div").attr("class", "kpi-label").text(k.label);
    c.append("div").attr("class", "kpi-val").text(k.val);
    c.append("div").attr("class", "kpi-sub").text(k.sub);
  });

  // Time series vs National Avg (matched to 63-unit or 34-unit baseline)
  const tsBox = d3.select("#detailTsChart").html("");
  const nat = DataService.getNationalAvgSeries(State.indicator, isPre && !!cur.merged_into);
  const w = 260, h = 165, m = { top: 10, right: 12, bottom: 22, left: 42 };
  const svg = tsBox.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const minYr = d3.min(series, (d) => d.year) || 2015;
  const maxYr = d3.max(series, (d) => d.year) || 2025;
  const x = d3.scaleLinear().domain([minYr, maxYr]).range([m.left, w - m.right]);
  const maxY = d3.max([...series.map((d) => d[State.indicator]), ...nat.map((d) => d.value)]) * 1.1;
  const y = d3.scaleLinear().domain([0, maxY || 1]).range([h - m.bottom, m.top]);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("d"))).selectAll("text").attr("font-size", "9px");
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(4)).selectAll("text").attr("font-size", "9px");

  const lineProv = d3.line().x((d) => x(d.year)).y((d) => y(d[State.indicator]));
  const lineNat = d3.line().x((d) => x(d.year)).y((d) => y(d.value));

  svg.append("path").datum(nat).attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-width", 1.8).attr("stroke-dasharray", "4,3").attr("d", lineNat);
  svg.append("path").datum(series).attr("fill", "none").attr("stroke", "#2563eb").attr("stroke-width", 2.4).attr("d", lineProv);

  const tsLeg = tsBox.append("div").attr("class", "mini-legend");
  tsLeg.html(
    `<span><i class="legend-dot" style="background:#2563eb"></i>${pName(cur)}</span>` +
    `<span><i class="legend-dot" style="background:#94a3b8"></i>${State.lang === "vi" ? "TB cả nước" : "National Avg"}</span>`
  );

  // Sector stacked bar
  const secBox = d3.select("#detailSectorChart").html("");
  const svg2 = secBox.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const keys = ["agri_share_pct", "industry_share_pct", "services_share_pct"];
  const secColors = { agri_share_pct: "#22c55e", industry_share_pct: "#f59e0b", services_share_pct: "#3b82f6" };
  const stack = d3.stack().keys(keys)(series);
  const x2 = d3.scaleBand().domain(series.map((d) => d.year)).range([m.left, w - m.right]).padding(0.2);
  const y2 = d3.scaleLinear().domain([0, 100]).range([h - m.bottom, m.top]);

  svg2.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x2).tickValues([2015, 2018, 2021, 2025].filter((yr) => yr <= maxYr))).selectAll("text").attr("font-size", "9px");
  svg2.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y2).ticks(4)).selectAll("text").attr("font-size", "9px");

  svg2.selectAll("g.layer")
    .data(stack)
    .join("g")
    .attr("fill", (d) => secColors[d.key])
    .selectAll("rect")
    .data((d) => d)
    .join("rect")
    .attr("x", (d) => x2(d.data.year))
    .attr("y", (d) => y2(d[1]))
    .attr("height", (d) => Math.max(0, y2(d[0]) - y2(d[1])))
    .attr("width", x2.bandwidth());

  const secLeg = secBox.append("div").attr("class", "mini-legend");
  secLeg.html(
    State.lang === "vi"
      ? `<span><i class="legend-dot" style="background:#22c55e"></i>Nông nghiệp</span><span><i class="legend-dot" style="background:#f59e0b"></i>Công nghiệp</span><span><i class="legend-dot" style="background:#3b82f6"></i>Dịch vụ</span>`
      : `<span><i class="legend-dot" style="background:#22c55e"></i>Agri</span><span><i class="legend-dot" style="background:#f59e0b"></i>Industry</span><span><i class="legend-dot" style="background:#3b82f6"></i>Services</span>`
  );

  // Merger Breakdown (shown in 2025 for merged provinces)
  const mbBox = d3.select("#mergerBreakdown").html("");
  if (State.year >= 2025 && !cur.merged_into) {
    const old2024 = DataService.rows63.filter((r) => r.year === 2024 && r.merged_into === cur.province_vi);
    if (old2024.length > 1) {
      mbBox.classed("hidden", false);
      const total24 = d3.sum(old2024, (d) => d.grdp_current_bn_vnd);
      mbBox.append("h4").style("font-size", "12.5px").style("color", "#64748b").style("margin-bottom", "6px")
        .text(State.lang === "vi" ? "Đóng góp từ các tỉnh cũ (theo GRDP 2024):" : "Pre-merger contribution (2024 GRDP share):");
      old2024.sort((a, b) => d3.descending(a.grdp_current_bn_vnd, b.grdp_current_bn_vnd)).forEach((o) => {
        const pct = (o.grdp_current_bn_vnd / total24) * 100;
        const row = mbBox.append("div").style("display", "flex").style("align-items", "center").style("gap", "8px").style("margin-bottom", "4px").style("font-size", "12px");
        row.append("span").style("width", "120px").text(o.province_vi);
        row.append("div").style("flex", "1").style("height", "8px").style("background", "#e2e8f0").style("border-radius", "4px").style("overflow", "hidden")
          .append("div").style("width", `${pct.toFixed(1)}%`).style("height", "100%").style("background", "#2563eb");
        row.append("span").style("width", "48px").style("text-align", "right").style("font-weight", "600").text(`${pct.toFixed(1)}%`);
      });
    } else {
      mbBox.classed("hidden", true);
    }
  } else {
    mbBox.classed("hidden", true);
  }
}

// =========================================================
// TAB 2: COMPARE & CONCENTRATION
// =========================================================
function renderCompareTab() {
  const chips = d3.select("#compareChips").html("");
  State.compareList.forEach((p) => {
    const obj = DataService.provinces.find((x) => x.province === p);
    const chip = chips.append("span").attr("class", "chip").text(obj ? pName(obj) : p);
    chip.append("button").text("×").on("click", () => {
      State.compareList = State.compareList.filter((x) => x !== p);
      renderCompareTab();
    });
  });

  // Bar comparison for current year
  const barBox = d3.select("#compareBarChart").html("");
  const w = barBox.node().clientWidth || 520, h = 260, m = { top: 20, right: 20, bottom: 30, left: 60 };
  const svg = barBox.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const curRows = State.compareList.map((p) => DataService.rows.find((r) => r.province === p && r.year === State.year)).filter(Boolean);
  const x = d3.scaleBand().domain(curRows.map((d) => pName(d))).range([m.left, w - m.right]).padding(0.35);
  const y = d3.scaleLinear().domain([0, d3.max(curRows, (d) => d[State.indicator]) * 1.15 || 1]).range([h - m.bottom, m.top]);
  const palette = d3.schemeTableau10;

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x));
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(5));
  svg.selectAll("rect")
    .data(curRows)
    .join("rect")
    .attr("x", (d) => x(pName(d)))
    .attr("y", (d) => y(d[State.indicator]))
    .attr("width", x.bandwidth())
    .attr("height", (d) => h - m.bottom - y(d[State.indicator]))
    .attr("rx", 4)
    .attr("fill", (_, i) => palette[i % 10]);

  // Multi-line time series
  const lineBox = d3.select("#compareLineChart").html("");
  const svgL = lineBox.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const allSeries = State.compareList.map((p) => DataService.getProvinceSeries(p));
  const xL = d3.scaleLinear().domain([2015, 2025]).range([m.left, w - m.right]);
  const maxL = d3.max(allSeries.flat(), (d) => d[State.indicator]) * 1.1 || 1;
  const yL = d3.scaleLinear().domain([0, maxL]).range([h - m.bottom, m.top]);

  svgL.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(xL).tickFormat(d3.format("d")));
  svgL.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(yL).ticks(5));

  const lineGen = d3.line().x((d) => xL(d.year)).y((d) => yL(d[State.indicator]));
  allSeries.forEach((s, i) => {
    svgL.append("path").datum(s).attr("fill", "none").attr("stroke", palette[i % 10]).attr("stroke-width", 2.4).attr("d", lineGen);
  });

  // Concentration & HHI
  const conc = DataService.getConcentrationSeries();
  const cBox = d3.select("#concentrationChart").html("");
  const svgC = cBox.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const yC = d3.scaleLinear().domain([0, 65]).range([h - m.bottom, m.top]);
  svgC.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(xL).tickFormat(d3.format("d")));
  svgC.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(yC).ticks(5).tickFormat((d) => d + "%"));

  [["top1", "#2563eb", "Top 1"], ["top3", "#f59e0b", "Top 3"], ["top5", "#10b981", "Top 5"]].forEach(([k, col, lbl]) => {
    svgC.append("path").datum(conc).attr("fill", "none").attr("stroke", col).attr("stroke-width", 2.4)
      .attr("d", d3.line().x((d) => xL(d.year)).y((d) => yC(d[k])));
    const last = conc[conc.length - 1];
    svgC.append("text").attr("x", xL(2025) - 36).attr("y", yC(last[k]) - 6).attr("font-size", "11px").attr("font-weight", "700").attr("fill", col).text(`${lbl}: ${fmt(last[k], 1)}%`);
  });

  const hBox = d3.select("#hhiChart").html("");
  const svgH = hBox.append("svg").attr("viewBox", `0 0 ${w} 200`).style("width", "100%");
  const yH = d3.scaleLinear().domain([750, 1050]).range([170, 20]);
  svgH.append("g").attr("transform", `translate(0,170)`).call(d3.axisBottom(xL).tickFormat(d3.format("d")));
  svgH.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(yH).ticks(4));
  svgH.append("path").datum(conc).attr("fill", "none").attr("stroke", "#ef4444").attr("stroke-width", 2.4)
    .attr("d", d3.line().x((d) => xL(d.year)).y((d) => yH(d.hhi)));
  svgH.append("text").attr("x", m.left + 8).attr("y", 28).attr("font-size", "12px").attr("font-weight", "700").attr("fill", "#ef4444").text("HHI Index (2015: 987 → 2025: 899)");
}

// =========================================================
// TAB 3: RANKINGS & RACE (DESIGN B)
// =========================================================
function renderRankingsTab() {
  renderRaceChart(State.year);
  renderBumpChart();
}

function toggleRacePlay() {
  State.racePlaying = !State.racePlaying;
  d3.select("#racePlayBtn").text(State.racePlaying ? "⏸ Pause" : "▶ Play Race");
  if (State.racePlaying) {
    State.raceYear = 2015;
    renderRaceChart(State.raceYear);
    renderBumpChart(State.raceYear);
    State.raceTimer = setInterval(() => {
      if (State.raceYear >= 2025) {
        State.racePlaying = false;
        d3.select("#racePlayBtn").text("▶ Play Race");
        clearInterval(State.raceTimer);
      } else {
        State.raceYear++;
        renderRaceChart(State.raceYear, true);
        renderBumpChart(State.raceYear);
      }
    }, 650);
  } else {
    clearInterval(State.raceTimer);
  }
}

function renderRegionLegendHtml() {
  const dict = I18N[State.lang];
  return [
    ["North", dict.regNorth],
    ["Centre", dict.regCentre],
    ["South", dict.regSouth],
    ["Highlands", dict.regHighlands]
  ].map(([k, lbl]) => `<span><i class="legend-dot" style="background:${REGION_COLORS[k]}"></i>${lbl}</span>`).join("");
}

function renderRaceChart(year, animate = false) {
  d3.select("#raceYearBadge").text(year);
  const data = DataService.getHarmonizedRanked(year, State.indicator, State.region).slice(0, 15);
  const box = d3.select("#raceChart");
  const w = box.node().clientWidth || 540, h = 460, m = { top: 10, right: 68, bottom: 16, left: 115 };

  let svg = box.select("svg");
  if (svg.empty()) {
    box.html("");
    svg = box.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
    box.append("div").attr("class", "mini-legend race-legend").style("justify-content", "center");
  }
  box.select("div.race-legend").html(renderRegionLegendHtml());

  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d[State.indicator]) || 1]).range([m.left, w - m.right]);
  const y = d3.scaleBand().domain(data.map((d) => d.province)).range([m.top, h - m.bottom]).padding(0.2);
  const dur = animate ? 520 : 0;

  svg.selectAll("rect.race-bar")
    .data(data, (d) => d.province)
    .join(
      (enter) => enter.append("rect")
        .attr("class", "race-bar")
        .attr("x", m.left)
        .attr("y", (d) => y(d.province))
        .attr("height", y.bandwidth())
        .attr("rx", 4)
        .attr("fill", (d) => REGION_COLORS[d.region] || "#3b82f6")
        .attr("width", (d) => Math.max(2, x(d[State.indicator]) - m.left)),
      (update) => update.call((u) => u.transition().duration(dur).ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.province))
        .attr("height", y.bandwidth())
        .attr("width", (d) => Math.max(2, x(d[State.indicator]) - m.left))),
      (exit) => exit.remove()
    );

  svg.selectAll("text.race-name")
    .data(data, (d) => d.province)
    .join(
      (enter) => enter.append("text")
        .attr("class", "race-name")
        .attr("x", m.left - 6)
        .attr("y", (d) => y(d.province) + y.bandwidth() / 2 + 4)
        .attr("text-anchor", "end")
        .attr("font-size", "11px")
        .text((d) => pName(d)),
      (update) => update.text((d) => pName(d)).call((u) => u.transition().duration(dur).ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.province) + y.bandwidth() / 2 + 4)),
      (exit) => exit.remove()
    );

  svg.selectAll("text.race-val")
    .data(data, (d) => d.province)
    .join(
      (enter) => enter.append("text")
        .attr("class", "race-val")
        .attr("x", (d) => x(d[State.indicator]) + 5)
        .attr("y", (d) => y(d.province) + y.bandwidth() / 2 + 4)
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .text((d) => fmt(d[State.indicator], 1)),
      (update) => update.text((d) => fmt(d[State.indicator], 1)).call((u) => u.transition().duration(dur).ease(d3.easeCubicOut)
        .attr("x", (d) => x(d[State.indicator]) + 5)
        .attr("y", (d) => y(d.province) + y.bandwidth() / 2 + 4)),
      (exit) => exit.remove()
    );
}

function renderBumpChart(activeYear = State.year) {
  const rankMap = DataService.getAllRanksForIndicator(State.indicator);
  const topProvs = DataService.getHarmonizedRanked(2025, State.indicator, "All").slice(0, 12).map((d) => d.province);
  const box = d3.select("#bumpChart").html("");
  const w = box.node().clientWidth || 540, h = 480, m = { top: 20, right: 95, bottom: 28, left: 36 };
  const svg = box.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");

  const x = d3.scaleLinear().domain([2015, 2025]).range([m.left, w - m.right]);
  const y = d3.scaleLinear().domain([1, 20]).range([m.top, h - m.bottom]);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x).tickFormat(d3.format("d")));
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(10));

  // Vertical year marker synced with Race / Year slider
  svg.append("line")
    .attr("x1", x(activeYear)).attr("x2", x(activeYear))
    .attr("y1", m.top).attr("y2", h - m.bottom)
    .attr("stroke", "#2563eb").attr("stroke-width", 2).attr("stroke-dasharray", "4,3");

  const line = d3.line().x((d) => x(d.year)).y((d) => y(Math.min(20, d.rank)));

  topProvs.forEach((prov) => {
    const pts = DataService.years.map((yr) => ({ year: yr, rank: rankMap.get(yr).get(prov) }));
    const obj = DataService.provinces.find((p) => p.province === prov);
    const g = svg.append("g").style("cursor", "pointer");

    g.append("path").datum(pts).attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-width", 2).attr("d", line);
    g.append("text").attr("x", x(2025) + 6).attr("y", y(Math.min(20, pts[pts.length - 1].rank)) + 4)
      .attr("font-size", "10.5px").attr("fill", "#334155").text(obj ? pName(obj) : prov);

    g.on("mouseenter", function () {
      svg.selectAll("path").attr("stroke", "#e2e8f0").attr("stroke-width", 1.5);
      d3.select(this).select("path").attr("stroke", "#dc2626").attr("stroke-width", 3.5);
      d3.select(this).raise();
    }).on("mouseleave", function () {
      svg.selectAll("path").attr("stroke", "#94a3b8").attr("stroke-width", 2);
    });
  });
}

// =========================================================
// TAB 4: DRIVERS & MULTI-VIEW (DESIGN C)
// =========================================================
function renderDriversTab() {
  renderScatterAndTile();
  renderParallelCoords();
}

function renderScatterAndTile() {
  const xKey = d3.select("#scatterXSelect").property("value");
  const yKey = "grdp_per_capita_mn_vnd";
  const rows = DataService.getHarmonizedYearData(State.year, State.region);
  const xMeta = indMeta(xKey);
  const yMeta = indMeta(yKey);

  const xs = rows.map((d) => d[xKey]);
  const ys = rows.map((d) => d[yKey]);
  const r = DataService.pearson(xs, ys);
  const rho = DataService.spearman(xs, ys);
  d3.select("#corrBadge").text(`Pearson r = ${r.toFixed(2)} | Spearman ρ = ${rho.toFixed(2)}`);

  const box = d3.select("#scatterChart").html("");
  const w = box.node().clientWidth || 540, h = 305, m = { top: 16, right: 20, bottom: 32, left: 52 };
  const svg = box.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");

  const x = d3.scaleLinear().domain([0, d3.max(xs) * 1.08 || 1]).range([m.left, w - m.right]);
  const y = d3.scaleLinear().domain([0, d3.max(ys) * 1.1 || 1]).range([h - m.bottom, m.top]);
  const pop = d3.scaleSqrt().domain([0, d3.max(rows, (d) => d.population_thousand)]).range([4, 18]);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`).call(d3.axisBottom(x).ticks(6));
  svg.append("g").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(5));

  // Regression line
  const reg = DataService.linearRegression(xs, ys);
  const x1 = 0, x2 = d3.max(xs);
  svg.append("line")
    .attr("x1", x(x1)).attr("y1", y(reg.intercept))
    .attr("x2", x(x2)).attr("y2", y(reg.slope * x2 + reg.intercept))
    .attr("stroke", "#dc2626").attr("stroke-width", 1.8).attr("stroke-dasharray", "5,4");

  const brush = d3.brush()
    .extent([[m.left, m.top], [w - m.right, h - m.bottom]])
    .on("end", ({ selection }) => {
      State.brushedProvinces.clear();
      if (selection) {
        const [[x0, y0], [x1, y1]] = selection;
        rows.forEach((d) => {
          const cx = x(d[xKey]), cy = y(d[yKey]);
          if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) State.brushedProvinces.add(d.province);
        });
      }
      renderTileGrid(rows);
    });

  svg.append("g").call(brush);

  svg.selectAll("circle")
    .data(rows)
    .join("circle")
    .attr("cx", (d) => x(d[xKey]))
    .attr("cy", (d) => y(d[yKey]))
    .attr("r", (d) => pop(d.population_thousand))
    .attr("fill", (d) => REGION_COLORS[d.region])
    .attr("fill-opacity", 0.78)
    .attr("stroke", "#fff")
    .on("mousemove", (event, d) => {
      showTooltip(`<strong>${pName(d)}</strong><br/>${yMeta.short}: <b>${fmt(d[yKey], 1)}</b> ${yMeta.unit}<br/>${xMeta.short}: <b>${fmt(d[xKey], 1)}</b> ${xMeta.unit}`, event);
    })
    .on("mouseleave", hideTooltip);

  box.append("div").attr("class", "mini-legend").style("justify-content", "center").html(renderRegionLegendHtml());

  renderTileGrid(rows);
}

function renderTileGrid(rows) {
  const box = d3.select("#tileGridMap").html("");
  const w = box.node().clientWidth || 500, h = 330;
  const svg = box.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");
  const size = 23, gap = 4, offsetX = (w - 6 * (size + gap)) / 2, offsetY = 12;

  const vals = rows.map((d) => d[State.indicator]);
  const palette = d3.schemeBlues[6];
  const color = d3.scaleQuantize().domain([d3.min(vals), d3.max(vals)]).range(palette);
  const darkBins = new Set(palette.slice(3));
  const hasBrush = State.brushedProvinces.size > 0;

  const g = svg.selectAll("g.tile")
    .data(rows)
    .join("g")
    .attr("transform", (d) => {
      const [c, r] = TILE_POS[d.province] || [0, 0];
      return `translate(${offsetX + c * (size + gap)}, ${offsetY + r * (size + gap)})`;
    });

  g.append("rect")
    .attr("width", size).attr("height", size).attr("rx", 4)
    .attr("fill", (d) => (hasBrush && State.brushedProvinces.has(d.province) ? "#ef4444" : color(d[State.indicator])))
    .attr("opacity", (d) => (!hasBrush || State.brushedProvinces.has(d.province) ? 1 : 0.28))
    .attr("stroke", "#fff");

  g.append("text")
    .attr("x", size / 2).attr("y", size / 2 + 3.5).attr("text-anchor", "middle")
    .attr("font-size", "8px").attr("font-weight", "700")
    .attr("class", (d) => {
      const isBrushed = hasBrush && State.brushedProvinces.has(d.province);
      const isDarkFill = isBrushed || darkBins.has(color(d[State.indicator]));
      return isDarkFill ? "tile-text-light" : "tile-text-dark";
    })
    .text((d) => d.province.slice(0, 3).toUpperCase());
}

function renderParallelCoords() {
  const rows = DataService.getHarmonizedYearData(State.year, State.region);
  const dims = ["grdp_current_bn_vnd", "grdp_real_growth_pct", "grdp_per_capita_mn_vnd", "fdi_registered_usd_mn", "industry_share_pct", "pci_score"];
  const box = d3.select("#parallelChart").html("");
  const w = box.node().clientWidth || 1000, h = 250, m = { top: 26, right: 30, bottom: 16, left: 30 };
  const svg = box.append("svg").attr("viewBox", `0 0 ${w} ${h}`).style("width", "100%");

  const x = d3.scalePoint().domain(dims).range([m.left, w - m.right]).padding(0.2);
  const y = {};
  dims.forEach((d) => {
    y[d] = d3.scaleLinear().domain(d3.extent(rows, (r) => r[d])).range([h - m.bottom, m.top]);
  });

  const line = (d) => d3.line()(dims.map((p) => [x(p), y[p](d[p])]));
  const paths = svg.append("g").selectAll("path").data(rows).join("path")
    .attr("d", line).attr("fill", "none").attr("stroke", "#3b82f6").attr("stroke-opacity", 0.45).attr("stroke-width", 1.5);

  const actives = new Map();
  const updateTable = (filtered) => {
    const thead = d3.select("#filteredTable thead").html("");
    const trH = thead.append("tr");
    const hdrs = I18N[State.lang].tableHeaders || ["Province", "Region", "GRDP", "Growth %", "GRDP/cap", "FDI", "PCI"];
    hdrs.forEach((h) => trH.append("th").text(h));
    const tbody = d3.select("#filteredTable tbody").html("");
    filtered.forEach((d) => {
      const tr = tbody.append("tr");
      tr.append("td").text(pName(d));
      tr.append("td").text(d.region);
      tr.append("td").text(fmt(d.grdp_current_bn_vnd, 0));
      tr.append("td").text(fmt(d.grdp_real_growth_pct, 2));
      tr.append("td").text(fmt(d.grdp_per_capita_mn_vnd, 1));
      tr.append("td").text(fmt(d.fdi_registered_usd_mn, 1));
      tr.append("td").text(fmt(d.pci_score, 1));
    });
  };
  updateTable(rows);

  const axes = svg.selectAll("g.axis").data(dims).join("g").attr("transform", (d) => `translate(${x(d)},0)`);
  axes.each(function (d) { d3.select(this).call(d3.axisLeft(y[d]).ticks(4)); });
  axes.append("text").attr("y", 14).attr("text-anchor", "middle").attr("fill", "#0f172a").attr("font-size", "10.5px").attr("font-weight", "700")
    .text((d) => indMeta(d).short);

  axes.append("g").each(function (dim) {
    d3.select(this).call(
      d3.brushY().extent([[-10, m.top], [10, h - m.bottom]]).on("brush end", ({ selection }) => {
        if (selection) actives.set(dim, selection.map(y[dim].invert));
        else actives.delete(dim);
        const kept = [];
        paths.attr("stroke-opacity", (d) => {
          const ok = Array.from(actives.entries()).every(([k, [maxV, minV]]) => d[k] >= minV && d[k] <= maxV);
          if (ok) kept.push(d);
          return ok ? 0.85 : 0.08;
        }).attr("stroke", (d) => (kept.includes(d) && actives.size ? "#dc2626" : "#3b82f6"));
        updateTable(kept);
      })
    );
  });
}

// =========================================================
// EXPORTS
// =========================================================
function exportCurrentCsv() {
  const rows = DataService.getRanked(State.year, State.indicator, State.region);
  const cols = Object.keys(rows[0] || {}).filter((k) => k !== "_rank");
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => r[c]).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `vieteconmap_${State.year}_${State.region}.csv`;
  a.click();
}

function exportSvgToPng(selector, filename) {
  const svgEl = document.querySelector(selector);
  if (!svgEl) return;
  const isDark = document.body.classList.contains("dark");
  const clone = svgEl.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.querySelectorAll("path.province-path").forEach((p) => {
    p.setAttribute("stroke", isDark ? "#38383a" : "#ffffff");
    p.setAttribute("stroke-width", p.classList.contains("selected") ? "2.2" : "0.7");
    if (p.classList.contains("selected")) p.setAttribute("stroke", "#dc2626");
    if (p.classList.contains("dimmed")) p.setAttribute("opacity", "0.2");
  });
  clone.querySelectorAll("text").forEach((t) => {
    if (!t.classList.contains("tile-text-dark") && !t.classList.contains("tile-text-light")) {
      t.setAttribute("fill", isDark ? "#e2e8f0" : "#0f172a");
    }
  });
  const xml = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = (svgEl.clientWidth || 560) * 2;
    canvas.height = (svgEl.clientHeight || 540) * 2;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = isDark ? "#1c1c1e" : "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const a = document.createElement("a");
    a.download = filename;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };
  img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(xml)));
}

init();
