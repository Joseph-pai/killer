# 跨平台檔案整理與重複檔案清理桌面應用程式 — 開發計劃書

本計劃書依據 [檔案管理開發文件.md](./檔案管理開發文件.md) 分析整理，目標為使用 **Electron + React + TypeScript + Tailwind CSS** 搭配 **`electron-builder`** 開發支援 macOS 與 Windows 的本機／外接儲存裝置檔案整理與重複檔案清理桌面應用程式，並嚴格依照 **Task 1 至 Task 7** 順序推進。

---

## 一、 系統架構與技術選型

### 1. 技術棧規劃
| 層級 | 選型 | 說明 |
| :--- | :--- | :--- |
| **桌面執行環境** | Electron (Main + Preload + Renderer) | `contextIsolation: true`、`nodeIntegration: false`，透過 `contextBridge` 暴露型別安全的 IPC API |
| **前端建置與 UI** | Vite + React 18 + TypeScript + Tailwind CSS | 快速開發與打包，搭配 Lucide Icons 呈現桌面三欄式介面 |
| **單元與邏輯測試** | Vitest | 測試磁碟解析、排序、安全檢查、重複檔案／資料夾比對演算法與 UI 狀態邏輯 |
| **跨平台打包** | `electron-builder` | 產出 Windows NSIS (`.exe`) 與 macOS (`.dmg`) |
| **CI/CD 自動建置** | GitHub Actions (`.github/workflows/build.yml`) | 使用 `macos-latest` 與 `windows-latest` runner 自動建置並上傳產物 |

### 2. 目錄結構規劃
```text
killer/
├── electron/
│   ├── main/                 # Main Process：視窗、IPC handlers、檔案系統、磁碟偵測、比對引擎、Audit Log
│   │   ├── index.ts
│   │   ├── ipc/              # 分模組註冊 IPC（drives, fs, dedup, media, audit）
│   │   └── services/         # 核心服務（driveDetector, scanner, fileOps, dedupEngine, auditLogger, thumbnailer）
│   └── preload/
│       └── index.ts          # 安全暴露 window.electronAPI
├── src/                      # Renderer Process (React)
│   ├── components/
│   │   ├── layout/           # TopBar, LeftSidebar, MainWorkspace, RightInspector, BottomBar
│   │   ├── browser/          # TreeView, FileList, ThumbnailGrid
│   │   ├── dedup/            # DedupSourcePanel, DedupGroupList, SmartKeepSelector
│   │   ├── audit/            # AuditLogView
│   │   ├── media/            # ImagePreview, AudioPlayerBar
│   │   └── modals/           # ConfirmActionModal, NewFolderModal, ProgressModal
│   ├── hooks/                # 選取狀態（單選/Shift/Cmd+Ctrl）、排序、掃描進度監聽
│   ├── types/                # 共用型別定義（DriveInfo, FileNode, DedupGroup, AuditEntry 等）
│   └── App.tsx
├── tests/                    # Vitest 單元測試（對齊各 Task 核心邏輯）
├── .github/workflows/build.yml
├── electron-builder.yml
└── package.json
```

---

## 二、 關鍵技術與安全設計重點

1. **跨平台磁碟與外接裝置偵測**
   - **macOS**：掃描 `/Volumes` 掛載點並區分本機磁碟（`/`、`~`）與外接硬碟／記憶卡，透過 `diskutil` 或檔案系統資訊標註裝置類型與可用容量。
   - **Windows**：偵測 `A:`–`Z:` 磁碟機代號（透過 PowerShell `Get-PSDrive` / Node `fs.statfs`），區分本機固定磁碟與可卸除式外接裝置／記憶卡。
2. **非同步可取消掃描與大目錄分批載入**
   - 目錄展開與全盤掃描使用非同步佇列／分批回傳進度（`scan:progress` IPC 事件），支援透過 `AbortController` / `taskId` 即時取消。
3. **安全防誤刪機制（Safety Guardrails）**
   - **垃圾桶優先**：預設使用 `shell.trashItem(path)`；若偵測為不支援垃圾桶的外接設備或刪除失敗，不靜默永久刪除，而是明確標示並要求使用者二次確認是否永久刪除。
   - **系統關鍵目錄保護**：攔截 `/`, `/System`, `/Applications`, `/Users`, `C:\Windows`, `C:\Program Files` 等根目錄或系統目錄之刪除／移動操作。
   - **「至少保留一份」防呆**：重複群組勾選若導致群組內「全數刪除」，UI 顯示警告並阻擋直接送出或要求強制確認。
   - **Audit Log**：所有刪除／移動寫入本機 JSON 日誌（`app.getPath('userData')/audit-log.json`），支援於「清理紀錄與復原」分頁查閱。
4. **重複檔案與「內容完全一致」資料夾比對引擎**
   - **檔案比對鍵**：`name` + `size` + `mtimeMs`（支援秒級容差，如 ±2 秒，以相容 exFAT/FAT32 與 APFS/NTFS）。
   - **資料夾比對（遞迴完全一致）**：僅當兩個以上資料夾「名稱相同」且「內部所有子資料夾與檔案的相對結構、名稱、大小、修改時間完全一致」時，才歸類為同一重複資料夾群組。
5. **本機媒體安全載入（圖片縮圖與音訊試聽）**
   - 在 Electron Main Process 註冊自訂安全協定（`app-media://`）與縮圖快取服務，讓 Renderer 能安全載入本機圖片縮圖、大圖預覽與音訊串流。

---

## 三、 分階段開發 Task 清單

- **Task 1：專案初始化、三欄式 UI 框架與 GitHub 遠端設定**
  - 建立 Electron + React + TypeScript + Tailwind CSS 專案結構，建立 Main / Preload / Renderer IPC 通訊骨架，完成三欄式版面與底部列外框，設定 GitHub 遠端。
  - 驗證：`npm run typecheck` 與 `npm run build` 通過。
- **Task 2：磁碟／外接設備偵測、根狀圖（Tree View）與多維度排序**
  - 實作 macOS / Windows 磁碟與外接硬碟／記憶卡掛載點掃描、根狀圖目錄瀏覽、非同步掃描進度與取消，以及依名稱、大小、日期時間、類型排序。
  - 驗證：撰寫單元測試並執行 `npm test` 與 `npm run build` 通過。
- **Task 3：單選／多選檔案操作（新增、移動、刪除）與安全防誤刪流程**
  - 實作單選/多選、新增資料夾、移動檔案/資料夾、垃圾桶優先刪除、防整組誤刪提醒、二次確認 Modal 與操作紀錄（Audit Log）。
  - 驗證：測試移動、刪除防呆與錯誤處理邏輯，`npm test` 與 `npm run build` 通過。
- **Task 4：重複檔案與「內容完全一致」重複資料夾比對引擎與勾選清理 UI**
  - 實作依「名稱、大小、日期時間」比對重複檔案，以及遞迴比對名稱相同且內部檔案完全一致的重複資料夾；完成比對結果列表、智慧保留與勾選刪除/移動流程。
  - 驗證：針對重複檔案與巢狀重複資料夾比對邏輯撰寫單元測試，`npm test` 與 `npm run build` 通過。
- **Task 5：圖片縮圖顯示（可調大小）與音樂檔案內建試聽播放器**
  - 實作圖片縮圖產生/快取與縮圖大小滑桿調整；實作音樂檔案播放試聽列（播放/暫停、進度、音量、上下首）。
  - 驗證：`npm test` 與 `npm run build` 通過。
- **Task 6：跨平台打包設定（`.exe` 與 `.dmg`）與 GitHub Actions 自動建置**
  - 設定 `electron-builder` 產出 Windows（NSIS `.exe`）與 macOS（`.dmg`）安裝檔，並建立 `.github/workflows/build.yml`。
  - 驗證：檢查 workflow 語法與本機打包腳本設定，`npm run build` 通過。
- **Task 7：全流程整合檢視與最終驗收**
  - 檢查六大功能、三欄式介面與防誤刪流程串接完整，更新 `README.md`。
  - 驗證：完整執行 `npm run typecheck`、`npm test` 與 `npm run build` 通過。
