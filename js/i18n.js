const I18N = {
  vi: {
    subtitle: "Economies of Vietnam's Provinces & Cities (2015–2025)",
    tabOverview: "Bản đồ & Tổng quan",
    tabCompare: "So sánh & Tập trung",
    tabRankings: "Biến động thứ hạng",
    tabDrivers: "Phân tích nhân tố",
    searchPlaceholder: "Tìm tỉnh/thành...",
    storyBtn: "Story",
    methodBtn: "Phương pháp",
    indicatorLabel: "Chỉ số:",
    regionLabel: "Vùng:",
    regAll: "Tất cả",
    regNorth: "Bắc",
    regCentre: "Trung",
    regSouth: "Nam",
    regHighlands: "Tây Nguyên",
    yearLabel: "Năm:",
    resetBtn: "Bỏ chọn",
    rankingTitle: "Top 10 tỉnh/thành dẫn đầu",
    addCompare: "+ So sánh",
    tsTitle: "Xu hướng 2015–2025 vs Trung bình cả nước",
    sectorTitle: "Cơ cấu ngành kinh tế (%)",
    compareTitle: "So sánh đa tỉnh/thành",
    addBtn: "+ Thêm",
    concTitle: "Mức độ tập trung kinh tế (2015–2025)",
    concDesc: "Tỷ trọng GRDP của Top 1, Top 3, Top 5 tỉnh lớn nhất và chỉ số Herfindahl-Hirschman (HHI) qua các năm.",
    raceTitle: "Đua thứ hạng theo năm (Bar Chart Race)",
    bumpTitle: "Biến động thứ hạng 2015–2025 (Bump Chart)",
    bumpDesc: "Di chuột vào một đường để làm nổi bật tỉnh đó và xem mức tăng/giảm hạng.",
    scatterTitle: "Tương quan nhân tố (Scatter & Brushing)",
    tileTitle: "Bản đồ ô vuông đồng diện tích (Tile-Grid Map)",
    tileDesc: "Mỗi ô là 1 tỉnh có diện tích bằng nhau. Khoanh vùng trên Scatter Plot để làm nổi bật các ô tương ứng.",
    clearBrush: "Xóa vùng chọn",
    pcTitle: "Biểu đồ tọa độ song song & Bảng dữ liệu lọc động (Parallel Coordinates)",
    methodTitle: "Phương pháp & Giới hạn dữ liệu",
    methodHtml: `
      <p><strong>1. Bối cảnh sáp nhập 63 → 34 đơn vị (2025):</strong> Từ 01/07/2025, Việt Nam giảm từ 63 xuống 34 đơn vị hành chính cấp tỉnh (28 tỉnh và 6 thành phố trực thuộc Trung ương).</p>
      <p><strong>2. Quy tắc tổng hợp chỉ số:</strong> Các chỉ số cộng dồn (GRDP, Dân số, FDI) được cộng trực tiếp; các chỉ số tỷ lệ (GRDP bình quân đầu người, cơ cấu ngành, tốc độ tăng trưởng) được tính lại từ tổng.</p>
      <p><strong>3. Giới hạn dữ liệu:</strong> Bộ dữ liệu hiện tại (<code>vieteconmap_synthetic_data.csv</code>) là <strong>dữ liệu mô phỏng (synthetic)</strong> phục vụ mục đích khám phá trực quan, không phải số liệu thống kê chính thức.</p>
      <p><strong>4. Nguồn bản đồ:</strong> Ranh giới 34 tỉnh/thành được chuẩn hóa từ nguồn mở GeoJSON sau sáp nhập 2025.</p>
    `,
    indicators: {
      grdp_current_bn_vnd: { label: "Tổng GRDP (tỷ VND)", unit: "tỷ VND", short: "GRDP" },
      grdp_per_capita_mn_vnd: { label: "GRDP bình quân đầu người (triệu VND)", unit: "tr. VND", short: "GRDP/người" },
      population_thousand: { label: "Dân số (nghìn người)", unit: "nghìn người", short: "Dân số" },
      grdp_real_growth_pct: { label: "Tăng trưởng GRDP thực (%)", unit: "%", short: "Tăng trưởng" },
      fdi_registered_usd_mn: { label: "Vốn FDI đăng ký (triệu USD)", unit: "tr. USD", short: "FDI" },
      pci_score: { label: "Chỉ số năng lực cạnh tranh (PCI)", unit: "điểm", short: "PCI" },
      avg_income_mn_vnd_month: { label: "Thu nhập bình quân/tháng (triệu VND)", unit: "tr. VND", short: "Thu nhập" }
    },
    extraIndicators: {
      industry_share_pct: { label: "Tỷ trọng Công nghiệp (%)", unit: "%", short: "Công nghiệp %" },
      agri_share_pct: { label: "Tỷ trọng Nông nghiệp (%)", unit: "%", short: "Nông nghiệp %" },
      services_share_pct: { label: "Tỷ trọng Dịch vụ (%)", unit: "%", short: "Dịch vụ %" }
    },
    tableHeaders: ["Tỉnh/Thành", "Vùng", "GRDP", "Tăng trưởng %", "GRDP/người", "FDI", "PCI"],
    storySteps: [
      { title: "Q1: Phân bố GRDP", text: "TP.HCM chiếm ~23.5% tổng GRDP cả nước năm 2025, nhưng xét theo GRDP/người thì Quảng Ninh, TP.HCM và Hà Nội dẫn đầu.", tab: "overview", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q2: Mức độ tập trung", text: "Top 5 tỉnh lớn nhất vẫn chiếm hơn 50% GRDP cả nước, dù chỉ số HHI giảm nhẹ từ 987 (2015) xuống 899 (2025).", tab: "compare", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q3: Tăng trưởng & Chuyển dịch", text: "Bắc Ninh, Hải Phòng, Quảng Ninh tăng trưởng nhanh nhất. Cơ cấu nông nghiệp giảm dần, công nghiệp tăng từ 32.7% lên 36.5%.", tab: "rankings", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q4: Nhân tố liên quan", text: "GRDP/người tương quan dương mạnh với Thu nhập (+0.78), Công nghiệp và FDI; tương quan âm với tỷ trọng Nông nghiệp (-0.74).", tab: "drivers", indicator: "grdp_per_capita_mn_vnd", year: 2025 },
      { title: "Q5: So sánh vùng miền", text: "Miền Bắc có trung vị GRDP/người cao nhất (101.6 tr), tiếp theo là Miền Trung (94.0 tr), Miền Nam (71.2 tr) và Tây Nguyên (61.7 tr).", tab: "overview", indicator: "grdp_per_capita_mn_vnd", year: 2025 }
    ]
  },
  en: {
    subtitle: "Economies of Vietnam's Provinces & Cities (2015–2025)",
    tabOverview: "Map & Overview",
    tabCompare: "Compare & Concentration",
    tabRankings: "Rankings & Race",
    tabDrivers: "Drivers & Multi-view",
    searchPlaceholder: "Search province...",
    storyBtn: "Story",
    methodBtn: "Methodology",
    indicatorLabel: "Indicator:",
    regionLabel: "Region:",
    regAll: "All",
    regNorth: "North",
    regCentre: "Centre",
    regSouth: "South",
    regHighlands: "Highlands",
    yearLabel: "Year:",
    resetBtn: "Clear",
    rankingTitle: "Top 10 Leading Provinces",
    addCompare: "+ Compare",
    tsTitle: "2015–2025 Trend vs National Average",
    sectorTitle: "Sector Structure (%)",
    compareTitle: "Multi-Province Comparison",
    addBtn: "+ Add",
    concTitle: "Economic Concentration (2015–2025)",
    concDesc: "GRDP share of Top 1, Top 3, Top 5 provinces and Herfindahl-Hirschman Index (HHI) over time.",
    raceTitle: "Animated Bar Chart Race",
    bumpTitle: "Rank Over Time 2015–2025 (Bump Chart)",
    bumpDesc: "Hover over a line to highlight a province and inspect rank changes.",
    scatterTitle: "Drivers Correlation (Scatter & Brushing)",
    tileTitle: "Equal-Area Tile-Grid Map",
    tileDesc: "Each tile represents 1 province. Brush on the Scatter Plot to highlight matching tiles.",
    clearBrush: "Clear Brush",
    pcTitle: "Parallel Coordinates & Filtered Data Table",
    methodTitle: "Methodology & Data Limitations",
    methodHtml: `
      <p><strong>1. 63 → 34 Merger Context (2025):</strong> Effective 1 July 2025, Vietnam consolidated 63 provincial units into 34 (28 provinces and 6 centrally governed cities).</p>
      <p><strong>2. Aggregation Rules:</strong> Additive indicators (GRDP, Population, FDI) are summed; ratios (GRDP per capita, sector shares, growth rates) are recomputed from totals.</p>
      <p><strong>3. Data Limitation:</strong> The dataset (<code>vieteconmap_synthetic_data.csv</code>) is <strong>simulated (synthetic)</strong> for exploratory visualization, not official statistics.</p>
      <p><strong>4. Map Source:</strong> 34-province boundaries adapted from open-source post-2025 merger GeoJSON.</p>
    `,
    indicators: {
      grdp_current_bn_vnd: { label: "Total GRDP (VND billion)", unit: "bn VND", short: "GRDP" },
      grdp_per_capita_mn_vnd: { label: "GRDP per Capita (VND million)", unit: "mn VND", short: "GRDP/cap" },
      population_thousand: { label: "Population (thousand)", unit: "k people", short: "Pop" },
      grdp_real_growth_pct: { label: "Real GRDP Growth (%)", unit: "%", short: "Growth" },
      fdi_registered_usd_mn: { label: "Registered FDI (USD million)", unit: "mn USD", short: "FDI" },
      pci_score: { label: "PCI Score (points)", unit: "pts", short: "PCI" },
      avg_income_mn_vnd_month: { label: "Avg Monthly Income (VND mn)", unit: "mn VND", short: "Income" }
    },
    extraIndicators: {
      industry_share_pct: { label: "Industry Share (%)", unit: "%", short: "Industry %" },
      agri_share_pct: { label: "Agriculture Share (%)", unit: "%", short: "Agri %" },
      services_share_pct: { label: "Services Share (%)", unit: "%", short: "Services %" }
    },
    tableHeaders: ["Province", "Region", "GRDP", "Growth %", "GRDP/cap", "FDI", "PCI"],
    storySteps: [
      { title: "Q1: GRDP Distribution", text: "HCMC accounts for ~23.5% of national GRDP in 2025, while Quang Ninh, HCMC, and Hanoi lead in GRDP per capita.", tab: "overview", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q2: Concentration", text: "The top 5 units still account for over 50% of national GRDP, though HHI dipped from 987 (2015) to 899 (2025).", tab: "compare", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q3: Growth & Structure", text: "Bac Ninh, Hai Phong, and Quang Ninh grew fastest. Agriculture share declined while industry rose from 32.7% to 36.5%.", tab: "rankings", indicator: "grdp_current_bn_vnd", year: 2025 },
      { title: "Q4: Drivers", text: "GRDP per capita correlates positively with Income (+0.78), Industry, and FDI; negatively with Agriculture share (-0.74).", tab: "drivers", indicator: "grdp_per_capita_mn_vnd", year: 2025 },
      { title: "Q5: Regional Comparison", text: "North has the highest median GRDP per capita (101.6 mn), followed by Centre (94.0 mn), South (71.2 mn), and Highlands (61.7 mn).", tab: "overview", indicator: "grdp_per_capita_mn_vnd", year: 2025 }
    ]
  }
};
