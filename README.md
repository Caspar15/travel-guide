# Caspar Travel

手機優先的旅遊導覽。目前收錄上海六天五夜 A+ 方案。

## 本機開發

使用 Node.js 22。

```sh
npm ci
npm run dev
```

`npm run build` 會輸出 `dist/`。用 `npm run preview` 預覽正式版，並第一次連線開啟 `/travel-guide/` 以啟用離線快取。行程、照片與景點標記可離線閱覽，街道底圖、導航與外部網站需要連線。

## 旅程資料

新增旅程時，依照 `src/trips.json` 中的結構新增一筆。照片放在 `public/photos/`，座標使用 WGS84，尚未確認的資訊以 `notice` 顯示。勾選狀態和人民幣記帳記錄保留在各自的瀏覽器，不會同步。

## GitHub Pages

專案使用 `/travel-guide/` 子路徑。公開前先確認適合公開的行程內容，再於 GitHub 專案的 Settings → Pages 選擇 GitHub Actions。網頁透過 `.github/workflows/pages.yml` 建置與部署。
