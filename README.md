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

首頁會列出 `src/trips.json` 中的旅程。新增一筆旅程時，為它指定唯一的 `id`，例如 `shanghai-2027`。連結 `?trip=shanghai-2027` 會開啟上海行程，加入 `&day=2` 會直接開啟第二天。保留既有的 `id`，已分享的連結就能繼續使用。

照片放在 `public/photos/`，座標使用 WGS84，尚未確認的資訊以 `notice` 顯示。勾選狀態和人民幣記帳記錄保留在各自的瀏覽器，不會同步。

行程的 `meals` 可列出用餐區域、附近景點的 `nearStopId` 與料理候選。餐點 `id` 在同一旅程中須保持唯一，個人紀錄依此識別。分享網址加上 `&view=food` 會直接開啟美食分頁。個人餐點、心得與自選照片儲存在該裝置的瀏覽器。

## GitHub Pages

專案使用 `/travel-guide/` 子路徑。公開前先確認適合公開的行程內容，再於 GitHub 專案的 Settings → Pages 選擇 GitHub Actions。網頁透過 `.github/workflows/pages.yml` 建置與部署。
