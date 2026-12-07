# VietEconMap — Vietnam Provincial Economies (2015–2025)

Interactive web-based data visualization for Vietnam's 34 post-merger provincial-level administrative units (2015–2025), built for the **Data Science and Data Visualization** course.

## Features
- **Design A (Overview Map)**: Interactive 34-province Choropleth Map, Year Slider (2015–2025) with Play/Pause, 7 Economic Indicators, Region Filter, Province Search (VI/EN), Linked Top-10 Ranking, and Province Detail Panel (Time-Series vs National Avg + Sector Structure).
- **Compare & Concentration**: Multi-province comparison charts + Top-1 / Top-3 / Top-5 Share & HHI concentration trends.
- **Design B (Rankings & Race)**: Animated Bar Chart Race + Interactive Bump Chart (2015–2025).
- **Design C (Drivers & Multi-view)**: Scatter/Bubble Plot with regression & Pearson/Spearman correlation linked via 2-way brushing to an Equal-Area Tile-Grid Map + Parallel Coordinates with dynamic filtered table.
- **Utilities**: Bilingual **VI / EN** toggle, **Story Mode** (5-step guided tour), **Methodology & Data Limitations** modal, and **Export PNG / CSV**.

## How to Run Locally in VS Code
1. Open this folder in **VS Code**.
2. Install the **Live Server** extension (by *Ritwick Dey*), right-click `index.html` $\rightarrow$ **Open with Live Server**.
   - *Or* run `python -m http.server 8000` in the VS Code terminal and open `http://localhost:8000`.

## Deploy to GitHub Pages
1. Push this folder to your GitHub repository.
2. Go to **Settings $\rightarrow$ Pages**, select branch `main` and folder `/ (root)`, then click **Save**.
