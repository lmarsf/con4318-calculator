# IVE Civil Exam Calc Portal（Vite MPA + Tailwind v4 + PWA）

IVE 土木工程多科 Casio fx-50FH / fx-3650P 離線模擬器與 FSRS-6 智能錯題系統（涵蓋 **CON4318**、**CON4334**、**CON4342**、**CON4388**）。

## 專案架構

```text
├── .github/workflows/deploy.yml   # Node 22 自動化 CI + Playwright + GitHub Pages 部署
├── public/                        # icon.svg 及 4 套 PNG PWA / Apple Touch 圖示
├── src/
│   ├── shared/
│   │   ├── safe-math.js           # 零 eval / 零 new Function 遞迴下降運算式解析器
│   │   ├── license-core.js        # 四科統一 25-Scope 離線授權核驗核心
│   │   ├── pwa-register.js        # vite-plugin-pwa 註冊與新版即時更新橫幅
│   │   └── visit-tracker.js       # 離線即時短路 + sessionStorage IP 快取追蹤
│   └── styles/
│       └── main.css               # Tailwind CSS v4 靜態編譯入口
├── scripts/
│   ├── test-safe-math.mjs         # 24 項安全求值與注入攔截測試
│   ├── test-license.mjs           # 四科授權碼往返與防篡改測試
│   └── audit-static.mjs           # 語法、零 eval、零 Tailwind CDN、跨科儲存隔離門禁
├── tests/
│   └── smoke.spec.js              # Playwright 5 頁建置後煙霧測試
├── index.html / con4318.html / con4334.html / con4342.html / con4388.html
├── vite.config.js                 # Vite MPA + Tailwind v4 + Workbox v7 PWA + SRI
└── package.json
```

## 本地開發與驗證（需要 Node.js ≥ 20.19）

```bash
npm install
npm run check       # 執行 safe-math + license 單元測試及全站靜態安全門禁
npm run dev         # 本地開發預覽
npm run build       # 建置 dist/（含靜態 Tailwind CSS、Workbox PWA 與 SRI 雜湊）
npm run test:e2e    # 對 dist/ 執行 Playwright 5 頁煙霧測試
```

## 推送至 GitHub Pages（`lmarsf/ive-civil`）

1. 將此壓縮檔解壓覆蓋至本地 `lmarsf/ive-civil` 倉庫根目錄並推上 `main` 分支：
   ```bash
   git add -A
   git commit -m "feat: migrate to Vite MPA + Tailwind v4 + PWA + SRI + Playwright CI"
   git push origin main
   ```
2. 於 GitHub 倉庫頁面確認一次設定：**Settings → Pages → Build and deployment → Source 選取 `GitHub Actions`**。
3. 之後每次推送至 `main`，GitHub Actions 會自動執行 `npm run check` → `npm run build` → `Playwright 5 頁煙霧測試` → 全部通過後自動部署至 `https://lmarsf.github.io/ive-civil/`。
