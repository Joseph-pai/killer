# Killer File Manager — 跨平台本機與外接儲存裝置檔案整理與重複清理工具

使用 **Electron + React + TypeScript + Tailwind CSS** 開發，搭配 **`electron-builder`** 打包支援 **macOS (`.dmg`)** 與 **Windows (`.exe`)**。

---

## 核心功能

1. **全目錄與外接設備樹狀瀏覽與排序**
   - 自動偵測 macOS（本機目錄、`/`、`/Volumes/*`）與 Windows（`A:`–`Z:` 本機／外接／網路磁碟）。
   - 左側根狀圖（Tree View）懶載入展開，大目錄支援非同步分批掃描與即時取消。
   - 支援依「名稱、大小、修改日期時間、類型」進行升冪／降冪排序。
2. **單選／多選與增刪移**
   - 支援單選、`Shift` 連選、`Cmd/Ctrl` 多選與全選。
   - 支援「新增資料夾」、「移動到…」（含跨磁碟移動）與「移至垃圾桶」。
3. **多層安全防誤刪流程（Safety Guardrails）**
   - 刪除預設呼叫系統垃圾桶／資源回收筒 API；若外接硬碟／記憶卡不支援垃圾桶，絕不靜默永久抹除，而是明確提示並要求二次確認。
   - 系統關鍵目錄與外接裝置掛載根目錄自動防呆攔截。
   - 操作前預覽確認視窗（顯示數量、容量、目標路徑與外接裝置警示）。
   - 所有新增、移動、刪除與失敗項目皆寫入本機操作紀錄（Audit Log）。
4. **指定硬碟／資料夾重複檔案與「內容完全一致」資料夾比對**
   - 依「名稱、大小、修改日期時間（支援 ±2 秒檔案系統容差）」比對重複檔案。
   - 遞迴比對名稱相同且內部所有子資料夾與檔案結構、名稱、大小、修改時間完全一致的重複資料夾。
   - 支援「智慧保留一份」（保留最舊／最新／路徑最短）與「至少保留一份」整組清空防呆警告。
5. **圖片縮圖顯示與尺寸調整**
   - 支援列表檢視與縮圖網格檢視切換，可透過頂部滑桿即時調整縮圖大小（小／中／大／特大），並於右側面板顯示大圖預覽。
6. **內建音訊試聽播放器**
   - 底部播放器支援雙擊或點選音訊檔直接播放，提供播放／暫停、進度條拖曳、音量／靜音與上一首／下一首切歌。

---

## 開發與測試指令

```bash
# 安裝相依套件
npm install

# 啟動開發模式（Vite + Electron）
npm run dev

# 型別檢查
npm run typecheck

# 執行單元測試（Vitest）
npm test

# 建置生產版本
npm run build
```

---

## 跨平台打包與 GitHub Actions 自動建置

### 本機打包
```bash
# macOS (.dmg)
npm run pack:mac

# Windows (.exe NSIS 安裝檔)
npm run pack:win
```

### GitHub Actions 自動建置
本專案已配置 [.github/workflows/build.yml](.github/workflows/build.yml)：
- 推送至 `main` 分支或手動觸發 `workflow_dispatch` 時，會自動在 `macos-latest` 與 `windows-latest` runner 上執行測試與建置，並將 `.dmg` 與 `.exe` 上傳為 **Workflow Artifacts**。
- 推送版本標籤（例如 `git tag v0.1.0 && git push origin v0.1.0`）時，會自動建立 **GitHub Release** 並附上 `.dmg` 與 `.exe` 安裝檔。
