# 大學申請備審資料自動化生成系統

> **N8N 整合式智能備審資料管理平台**
> 結合前端表單系統、AI 內容生成、自動化工作流程與專業排版引擎

---

## 📖 專案概述

### 1.1 專案簡介

本專案為一套完整的大學申請備審資料自動化生成系統，旨在協助學生透過結構化表單收集個人資料、學習歷程、專案經驗等資訊，並透過 N8N 工作流程引擎整合 AI 技術，自動生成符合大學申請規範的專業備審文件。

系統採用前後端分離架構，前端負責資料收集與視覺呈現，後端透過 N8N 實現資料處理、AI 內容生成與文件輸出等自動化流程。最終產出的備審資料採用專業的 A4 排版格式，可直接匯出為 PDF 檔案供申請使用。

### 1.2 核心功能

- **📝 智能表單系統**：支援動態新增項目，自動適應不同申請需求
- **🤖 AI 內容生成**：整合大型語言模型，協助學生撰寫自傳、讀書計畫等文字內容
- **📄 專業排版引擎**：採用 Tailwind CSS 實現標準 A4 紙張排版，無需額外編寫 CSS
- **💾 草稿管理機制**：支援本地儲存草稿，可隨時繼續編輯
- **🔄 自動化工作流程**：透過 N8N 整合資料處理、檔案管理與文件生成流程
- **🗄️ 資料庫持久化**：整合 MySQL 資料庫，支援多用戶與資料永久保存
- **🖼️ 檔案批次上傳**：支援大量證明文件與圖片上傳，自動分類管理

### 1.3 技術特色

#### **A4 Print Layout 實現方式**

本系統最大的技術亮點在於使用 **Tailwind CSS** 實現標準 A4 紙張排版，完全無需編寫額外的 CSS 樣式。透過 Tailwind 的 utility-first 設計理念，系統能夠：

- **精確控制頁面尺寸**：使用 `w-[210mm] h-[297mm]` 等 utility classes 精確定義 A4 紙張尺寸（210mm × 297mm）
- **響應式排版**：結合 Flexbox 與 Grid 系統實現複雜的多欄位排版
- **列印最佳化**：透過 CSS Print Media Queries 確保列印輸出與螢幕顯示一致
- **模組化設計**：每個區塊（封面、目錄、內容頁）皆為獨立元件，可重複使用

技術實現範例：

```javascript
// 建立標準 A4 頁面
const page = document.createElement("div");
page.className = "a4-page relative"; // 使用自定義 class 搭配 Tailwind

// 使用 Tailwind utilities 實現專業排版
content.innerHTML = `
  <div class="flex flex-col justify-between relative h-full">
    <div class="pl-16 pt-20">
      <h1 class="text-7xl font-black tracking-widest text-gray-900">學習歷程自述</h1>
    </div>
  </div>
`;
```

此架構帶來的優勢：

1. **快速開發**：無需從零編寫 CSS，大幅縮短開發時間
2. **易於維護**：樣式與結構分離，修改容易
3. **一致性高**：統一使用 Tailwind 設計系統，視覺風格統一
4. **效能優異**：Tailwind 自動移除未使用的 CSS，最終檔案體積小

---

## 🏗️ 系統架構

### 2.1 技術棧

#### **前端技術**

- **HTML5**：語意化標記，符合現代網頁標準
- **JavaScript (ES6+)**：模組化程式設計，採用原生 ES6 Modules
- **Tailwind CSS 3.x**：Utility-first CSS 框架，實現 A4 排版
- **Bootstrap 5.3**：響應式 UI 元件庫
- **Font Awesome 6.4**：圖示系統

#### **後端與工作流程**

- **N8N**：開源工作流程自動化平台
- **Docker & Docker Compose**：容器化部署
- **Nginx**：反向代理伺服器，處理 CORS 與 SSE 連線
- **MySQL 8.0+**：關聯式資料庫，持久化儲存

#### **第三方服務**

- **window.print()**：瀏覽器原生列印功能（向量 PDF 輸出）
- **@media print**：CSS 列印最佳化

### 2.2 前端模組架構

系統採用模組化設計，將功能拆分為 12 個獨立模組：

```
js/modules/
├── utils.js                   # 工具函式庫（Toast 通知、日期格式化等）
├── filePreviewManager.js      # 檔案預覽管理（圖片、PDF 預覽）
├── fileUploadManager.js       # 檔案上傳處理（拖曳上傳、批次上傳）
├── formDataCollector.js       # 表單資料收集與格式化
├── dynamicFormManager.js      # 動態表單項目新增/刪除
├── navigationManager.js       # 側邊導航與頁面切換
├── n8nIntegration.js          # N8N Webhook 整合
├── draftManager.js            # 草稿儲存與載入（IndexedDB）
├── formSubmissionHandler.js   # 表單提交處理
├── resultHandler.js           # 結果頁面渲染與 A4 排版
├── pageEditor.js              # 即時編輯功能
└── pdfExporter.js             # PDF 匯出功能
```

**模組互動流程圖：**

```
使用者填寫表單
    ↓
[dynamicFormManager] 管理動態項目
    ↓
[fileUploadManager] 處理檔案上傳
    ↓
[formDataCollector] 收集所有表單資料
    ↓
[formSubmissionHandler] 準備提交資料
    ↓
[n8nIntegration] 發送到 N8N Webhook
    ↓
N8N 工作流程處理（AI 生成、檔案處理）
    ↓
[resultHandler] 接收結果並渲染 A4 頁面
    ↓
[pdfExporter] 匯出為 PDF 檔案
```

### 2.3 N8N 工作流程架構

```
Webhook 接收
    ↓
Session Manager（會話管理）
    ↓
    ├─→ MySQL 儲存表單資料
    ├─→ 檔案批次處理（寫入硬碟）
    └─→ AI Agent（內容生成）
        ↓
HTML Generator（生成排版 HTML）
    ↓
回傳前端顯示
```

---

## 📁 專案結構

```
n8n自動備審/
│
├── 📄 index.html                    # 主要表單頁面
├── 📄 package.json                  # NPM 專案配置
├── 📄 automation_portfolio.json     # N8N 工作流程定義檔
│
├── 📁 js/                          # JavaScript 程式碼
│   ├── app.js                       # 應用程式進入點
│   └── modules/                     # 功能模組（12 個檔案）
│       ├── utils.js
│       ├── filePreviewManager.js
│       ├── fileUploadManager.js
│       ├── formDataCollector.js
│       ├── dynamicFormManager.js
│       ├── navigationManager.js
│       ├── n8nIntegration.js
│       ├── draftManager.js
│       ├── formSubmissionHandler.js
│       ├── resultHandler.js
│       ├── pageEditor.js
│       └── pdfExporter.js
│
├── 📁 styles/                      # 樣式表
│   ├── style.css                    # 主要樣式（從 SCSS 編譯）
│   ├── style.scss                   # SCSS 原始檔
│   └── portfolioStyles.css          # A4 排版專用樣式
│
├── 📁 MySQL/                       # 資料庫相關檔案
│   ├── README.md                    # MySQL 整合說明
│   ├── session-manager-n8n-compatible.js  # Session 管理程式（N8N Code Node）
│   └── setup-database.sql           # 資料庫初始化腳本
│
└── 📁 html template/               # 設計參考模板
    └── template1.html               # A4 排版設計參考
```

### 檔案說明

| 檔案/目錄                     | 用途                                 | 重要性 |
| ----------------------------- | ------------------------------------ | ------ |
| `index.html`                  | 主要表單介面，包含所有輸入欄位       | ⭐⭐⭐ |
| `js/modules/resultHandler.js` | A4 排版引擎核心，實現 template1 設計 | ⭐⭐⭐ |
| `js/modules/pdfExporter.js`   | PDF 匯出功能                         | ⭐⭐⭐ |
| `automation_portfolio.json`   | N8N 工作流程配置                     | ⭐⭐⭐ |
| `styles/portfolioStyles.css`  | A4 列印樣式定義                      | ⭐⭐   |
| `MySQL/`                      | 資料庫相關檔案（可選功能）           | ⭐     |

---

## 🚀 使用指南

### 3.1 環境需求

**必要軟體：**

- 現代瀏覽器（Chrome 90+、Firefox 88+、Safari 14+）
- N8N 0.200.0+（若需使用自動化功能）
- Docker & Docker Compose（N8N 部署使用）
- MySQL 8.0+（若需資料庫持久化）

**可選軟體：**

- Node.js 16+（用於執行 MySQL 測試腳本）
- XAMPP / MAMP（本地 MySQL 開發環境）

### 3.2 快速開始（前端預覽）

**方式一：使用 VS Code Live Server**

1. 安裝 VS Code 的 "Live Server" 擴充套件
2. 在 VS Code 中開啟專案資料夾
3. 右鍵點擊 `index.html` → 選擇 "Open with Live Server"
4. 瀏覽器會自動開啟 `http://127.0.0.1:5500`

**方式二：使用 Python 簡易伺服器**

```bash
# 進入專案目錄
cd /path/to/n8n自動備審

# Python 3 (推薦)
python3 -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000

# 開啟瀏覽器訪問 http://localhost:8000
```

**方式三：直接開啟 HTML 檔案**

雙擊 `index.html` 即可在瀏覽器中開啟（功能受限，建議使用前兩種方式）。

### 3.3 N8N 工作流程部署

#### **步驟 1：匯入工作流程**

1. 登入 N8N 管理介面
2. 點擊右上角 "+" → "Import from File"
3. 選擇 `automation_portfolio.json`
4. 點擊 "Import" 完成匯入

#### **步驟 2：設定 Webhook URL**

工作流程匯入後，會自動生成 Webhook URL，格式如下：

```
http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685
```

將此 URL 設定到前端程式碼中：

1. 開啟 `js/modules/n8nIntegration.js`
2. 找到 `WEBHOOK_URL` 常數
3. 更新為你的 Webhook URL

```javascript
const N8NIntegration = {
  WEBHOOK_URL: "http://localhost:5678/webhook/你的-webhook-id",
  // ...
};
```

#### **步驟 3：啟用工作流程**

在 N8N 介面中，點擊工作流程右上角的開關，將狀態設為 "Active"。

### 3.4 Docker 部署（進階）

若需完整部署包含 nginx 反向代理的環境：

```bash
# 進入 n8n-project 目錄
cd /path/to/n8n-project

# 啟動 Docker 容器
docker-compose up -d

# 檢查容器狀態
docker-compose ps

# 查看日誌
docker-compose logs -f
```

**環境配置：**

- N8N 介面：`http://localhost:5678`
- Webhook 端點：`http://localhost/webhook/...`
- 基本認證：帳號 `admin` / 密碼 `ko135790`

---

## 💡 功能說明

### 4.1 表單填寫與動態項目管理

系統支援以下六大區塊的資料收集：

1. **基本資料（Section A）**

   - 個人資訊（姓名、Email、電話等）
   - 申請學校與科系
   - 大頭照上傳

2. **修課紀錄（Section B）**

   - 自動從文字描述中擷取課程資訊

3. **學生自述（Section C）**

   - 個人特質描述
   - 支援 AI 輔助撰寫

4. **學習成果（Section D）**

   - 專案/小論文/競賽榮譽
   - 支援動態新增項目
   - 每個項目可上傳多張證明圖片

5. **多元學習（Section E）**

   - 課外活動、證照認證
   - 支援檔案上傳

6. **學習計畫（Section F & G）**
   - 申請動機與讀書計畫
   - 個人經歷彙整

**動態項目新增：**

- 點擊 "+ 新增項目" 按鈕可新增更多經歷
- 每個項目可獨立上傳圖片與檔案
- 支援拖曳排序（未來功能）

### 4.2 草稿儲存與載入

系統使用瀏覽器的 **IndexedDB** 技術實現本地草稿儲存：

**儲存草稿：**

1. 點擊表單底部的「💾 另存草稿」按鈕
2. 輸入草稿名稱（例如：台大資工申請草稿）
3. 系統自動儲存所有表單資料與上傳檔案

**載入草稿：**

1. 點擊「📂 載入草稿」按鈕
2. 從列表中選擇要載入的草稿
3. 系統自動填入所有資料

**技術細節：**

- 草稿儲存在瀏覽器本地，無需網路連線
- 支援離線編輯
- 資料不會上傳到伺服器
- 每個瀏覽器獨立儲存（Chrome、Firefox 等不共用）

### 4.3 表單提交與 AI 處理

點擊「🚀 提交資料」按鈕後，系統會：

1. **資料驗證**：檢查必填欄位是否完整
2. **格式化資料**：將表單資料轉換為 JSON 格式
3. **批次上傳檔案**：將所有圖片/檔案編碼為 Base64 並上傳
4. **發送到 N8N**：透過 Webhook 發送到後端工作流程
5. **AI 內容生成**：N8N 呼叫 AI 模型生成自傳等文字內容
6. **HTML 生成**：後端生成排版好的 HTML
7. **結果顯示**：前端渲染 A4 格式的備審資料

### 4.4 結果預覽與編輯

提交成功後，系統會彈出預覽視窗，顯示生成的備審資料：

**預覽功能：**

- 📄 **分頁顯示**：以標準 A4 紙張格式呈現
- ✏️ **即時編輯**：點擊「啟用編輯模式」可直接修改內容
- 💾 **儲存修改**：編輯完成後可儲存變更
- 📥 **下載 PDF**：一鍵匯出為 PDF 檔案

**排版特色：**

- **封面頁**：包含學校、科系、學生姓名與目錄
- **左側導覽列**：每頁左側顯示章節標籤，目前章節會高亮顯示
- **圓形大頭照**：專業的個人資訊區塊設計
- **圖文混排**：專案與經歷區塊支援多張圖片展示
- **自動分頁**：內容超過一頁時自動分頁，保持排版完整性

### 4.5 PDF 匯出

點擊預覽視窗的「下載 PDF」按鈕，系統會：

1. 確保預覽 Modal 已開啟
2. 等待所有圖片載入完成
3. 動態設定檔名為「姓名_申請學校_申請科系」
4. 呼叫瀏覽器原生列印功能 (`window.print()`)

**匯出設定（Chrome 列印對話框）：**

- 紙張尺寸：A4 (210mm × 297mm)
- 邊界：**無 (None)** ← 必須
- 背景圖形：**勾選** ← 必須
- 檔案命名：`{姓名}_{申請學校}_{申請科系}.pdf`

**技術優勢：**
- ✅ 100% WYSIWYG（所見即所得）
- ✅ 向量文字輸出（可搜尋、可複製）
- ✅ 檔案小（< 1 MB）

---

## 🎨 技術亮點詳解

### 5.1 Tailwind CSS A4 排版技術

#### **核心理念**

傳統的 A4 排版需要大量的 CSS 代碼來控制尺寸、間距、字體等細節。本系統採用 **Tailwind CSS** 的 utility-first 設計理念，將所有樣式拆解為原子化的 utility classes，達到「零額外 CSS」的目標。

#### **技術實現**

**1. 精確尺寸控制**

使用 Tailwind 的任意值（Arbitrary Values）功能定義 A4 尺寸：

```css
/* portfolioStyles.css */
.a4-page {
  width: 210mm; /* A4 寬度 */
  height: 297mm; /* A4 高度 */
  background: white;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  margin: 20px auto;
  position: relative;
  overflow: hidden;
}
```

**2. Flexbox 排版系統**

利用 Tailwind 的 Flexbox utilities 實現複雜排版：

```html
<!-- 封面頁：垂直置中、底部對齊 -->
<div class="flex flex-col justify-between relative h-full">
  <!-- 頂部裝飾線 -->
  <div class="absolute left-10 top-10 bottom-10 w-1 bg-teal-600"></div>

  <!-- 主要內容：上方 -->
  <div class="pl-16 pt-20">
    <h1 class="text-7xl font-black tracking-widest text-gray-900">
      學習歷程自述
    </h1>
  </div>

  <!-- 底部資訊 -->
  <div class="pl-16 pb-20">
    <h2 class="text-5xl font-black text-gray-900">林建勳</h2>
  </div>
</div>
```

**3. 響應式設計**

雖然目標是 A4 列印，但系統仍支援螢幕預覽時的響應式調整：

```javascript
// 根據螢幕尺寸調整預覽縮放
const scale = Math.min(
  window.innerWidth / 794, // A4 寬度對應像素
  window.innerHeight / 1123 // A4 高度對應像素
);
```

**4. 列印最佳化**

使用 CSS Print Media Queries 確保列印效果：

```css
@media print {
  .a4-page {
    margin: 0;
    box-shadow: none;
    page-break-after: always;
  }

  /* 隱藏不需要列印的元素 */
  .no-print {
    display: none !important;
  }
}
```

#### **優勢分析**

| 比較項目 | 傳統 CSS               | Tailwind CSS                   |
| -------- | ---------------------- | ------------------------------ |
| 開發速度 | 慢（需編寫大量 CSS）   | 快（直接使用 utility classes） |
| 維護性   | 低（CSS 與 HTML 分離） | 高（樣式即在標籤中，易於理解） |
| 檔案大小 | 大（包含未使用的樣式） | 小（自動移除未使用的 CSS）     |
| 一致性   | 需人工維護             | 內建設計系統，自動一致         |
| 學習曲線 | 平緩                   | 陡峭但回報高                   |

### 5.2 模組化 JavaScript 架構

系統採用 **原生 ES6 Modules** 實現模組化，每個模組負責單一職責：

**優點：**

- ✅ 無需 Webpack / Vite 等打包工具
- ✅ 瀏覽器原生支援，效能優異
- ✅ 模組間相依性清晰
- ✅ 易於測試與維護

**範例：utils.js 工具模組**

```javascript
// js/modules/utils.js
const Utils = {
  showToast: (title, message, type = "success") => {
    // 顯示通知訊息
  },

  formatDate: (date) => {
    // 格式化日期
  },

  debounce: (func, wait) => {
    // 防抖函式
  },
};

// 匯出為全域物件供其他模組使用
window.Utils = Utils;
```

### 5.3 N8N 工作流程整合

N8N 提供視覺化的工作流程編輯器，無需編寫後端代碼即可實現複雜的自動化邏輯：

**工作流程節點說明：**

1. **Webhook 節點**：接收前端 POST 請求
2. **Code 節點（Session Manager）**：
   - 解析表單資料
   - 處理動態欄位（如 `projects[0][name]`）
   - 管理用戶 Session
3. **Switch 節點**：根據動作類型路由到不同處理分支
4. **MySQL 節點**：儲存資料到資料庫
5. **Write Binary File 節點**：將上傳檔案寫入硬碟
6. **AI Agent 節點**（可選）：呼叫 OpenAI API 生成內容
7. **Code 節點（HTML Generator）**：生成 A4 排版 HTML
8. **Respond to Webhook 節點**：回傳結果給前端

**關鍵程式碼：Session Manager**

```javascript
// MySQL/session-manager-n8n-compatible.js
const inputData = $input.first().json.body;
const sessionId = inputData.sessionId;

// 解析動態表單欄位
function parseFormField(key, value) {
  // 處理 projects[0][name] → { projects: [{ name: value }] }
  const match = key.match(/^(\w+)\[(\d+)\]\[(\w+)\]$/);
  if (match) {
    const [, field, index, subfield] = match;
    // 建立巢狀結構
  }
}

// 儲存到全域 Session
global.sessions.set(sessionId, {
  formData: parsedData,
  status: "in_progress",
  createdAt: Date.now(),
});
```

### 5.4 IndexedDB 草稿系統

使用瀏覽器內建的 **IndexedDB API** 實現本地儲存：

**特點：**

- 💾 儲存容量大（通常 50MB+，依瀏覽器而定）
- 🔒 安全性高（僅該網域可存取）
- ⚡ 非同步操作，不阻塞 UI
- 📦 支援複雜資料結構（JSON、Blob 等）

**程式碼範例：**

```javascript
// js/modules/draftManager.js
const DraftManager = {
  DB_NAME: "PortfolioDrafts",
  STORE_NAME: "drafts",

  // 儲存草稿
  saveDraft: async (draftName, formData) => {
    const db = await DraftManager.openDB();
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    await store.put({
      name: draftName,
      data: formData,
      timestamp: Date.now(),
    });
  },

  // 載入草稿
  loadDraft: async (draftName) => {
    const db = await DraftManager.openDB();
    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);

    return await store.get(draftName);
  },
};
```

---

## 🗄️ 資料庫架構（MySQL）

### 6.1 資料表設計

#### **sessions 表 - 用戶會話管理**

| 欄位名稱             | 資料型態     | 說明                           |
| -------------------- | ------------ | ------------------------------ |
| `sessionID`          | VARCHAR(255) | 主鍵，唯一會話識別碼           |
| `clientID`           | VARCHAR(255) | 用戶識別碼（通常為 Email）     |
| `appliedSchool`      | VARCHAR(255) | 申請學校                       |
| `appliedMajor`       | VARCHAR(255) | 申請科系                       |
| `formData`           | JSON         | 完整表單資料                   |
| `confirmedAIContent` | JSON         | 已確認的 AI 生成內容           |
| `status`             | ENUM         | 狀態（in_progress, completed） |
| `createdAt`          | TIMESTAMP    | 建立時間                       |
| `updatedAt`          | TIMESTAMP    | 更新時間                       |

#### **files 表 - 檔案存儲管理**

| 欄位名稱           | 資料型態     | 說明                    |
| ------------------ | ------------ | ----------------------- |
| `fileID`           | INT          | 主鍵，自動遞增          |
| `clientID`         | VARCHAR(255) | 關聯用戶                |
| `sessionID`        | VARCHAR(255) | 關聯會話                |
| `storagePath`      | VARCHAR(500) | 檔案儲存路徑            |
| `originalFilename` | VARCHAR(255) | 原始檔名                |
| `mimeType`         | VARCHAR(100) | 檔案類型                |
| `fileSize`         | INT          | 檔案大小（bytes）       |
| `inputName`        | VARCHAR(255) | 表單欄位名稱            |
| `status`           | ENUM         | 狀態（active, deleted） |
| `uploadedAt`       | TIMESTAMP    | 上傳時間                |

### 6.2 資料庫初始化

執行以下 SQL 腳本建立資料表：

```bash
# 方式一：使用 phpMyAdmin
# 1. 登入 phpMyAdmin
# 2. 建立資料庫 "n8n_auto_protfolio"
# 3. 匯入 MySQL/setup-database.sql

# 方式二：使用命令列
mysql -u root -p < MySQL/setup-database.sql
```

---

## 🔧 進階配置

### 7.1 自訂 Webhook URL

若你的 N8N 部署在不同的伺服器或使用不同的 Webhook ID，需修改前端配置：

**檔案：js/modules/n8nIntegration.js**

```javascript
const N8NIntegration = {
  // 修改為你的 Webhook URL
  WEBHOOK_URL: "https://your-n8n-domain.com/webhook/your-webhook-id",

  submitForm: async (formData) => {
    // ... 提交邏輯
  },
};
```

### 7.2 自訂 A4 樣式

若要調整封面或內頁的設計，修改以下檔案：

**檔案：js/modules/resultHandler.js**

```javascript
// 修改封面頁
createCoverPage: () => {
  // 調整顏色、字體、排版等
  content.innerHTML = `
    <div class="flex flex-col justify-between relative h-full">
      <!-- 修改這裡的 HTML 與 Tailwind classes -->
    </div>
  `;
};
```

### 7.3 新增表單欄位

若要新增新的輸入欄位：

1. 在 `index.html` 中加入表單 input
2. 在 `js/modules/formDataCollector.js` 中加入資料收集邏輯
3. 在 `js/modules/resultHandler.js` 中加入渲染邏輯
4. （可選）在 N8N 的 Session Manager 中處理新欄位

---

## 📝 開發筆記

### 8.1 已知限制

1. **瀏覽器相容性**：需要支援 ES6 Modules 的現代瀏覽器（IE 不支援）
2. **檔案大小限制**：Base64 編碼後的檔案會增加約 33% 體積，建議單檔不超過 5MB
3. **IndexedDB 容量**：草稿功能受限於瀏覽器儲存配額（約 50MB ～無限制）
4. **PDF 匯出品質**：圖片品質受限於 html2canvas，複雜 CSS 可能有渲染問題
5. **CORS 問題**：前端與 N8N 必須在同域或正確配置 CORS headers

### 8.2 未來改進方向

- [ ] 支援拖曳排序動態項目
- [ ] 加入更多 A4 模板選擇
- [ ] 整合雲端儲存（Google Drive / Dropbox）
- [ ] 多語系支援（英文備審資料）
- [ ] 批次生成多份備審資料（申請多所學校）
- [ ] AI 輔助改善建議（分析內容品質）
- [ ] 線上協作編輯（多人共同編輯）
- [ ] 版本控制（追蹤歷史修改）

---

## 📝 更新日誌

### v2.0.0 (2025-11-25)
- 🔥 **PDF 輸出重構**：從 html2canvas 遷移到 window.print()，實現 100% WYSIWYG
- ✅ 修正 Bootstrap Modal 列印問題
- ✅ 動態 PDF 檔名（姓名_學校_科系）
- ✅ n8n 超時設定提升到 5 分鐘，增加智能重試
- ✅ 改進錯誤回報機制

---

## 📚 參考資料

### 技術文件

- [Tailwind CSS 官方文件](https://tailwindcss.com/docs)
- [N8N 官方文件](https://docs.n8n.io/)
- [IndexedDB API - MDN](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js)

### 相關專案

- [大學申請備審資料範本](https://www.cac.edu.tw/)
- [學習歷程檔案平台](https://www.pmsh.tyc.edu.tw/)

---

## 📄 授權條款

本專案採用 **MIT License** 授權。

```
MIT License

Copyright (c) 2024 N8N Portfolio System

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 👥 開發團隊

- **專案架構設計**：林健勛
- **前端開發**：林健勛
- **N8N 工作流程開發**：林健勛
- **UI/UX 設計**：基於 template1.html 改編

---

## 📧 聯絡方式

如有任何問題或建議，歡迎透過以下方式聯絡：

- **Email**：johnson020416@gmail.com
- **GitHub**：https://github.com/Meowrio0

---

**最後更新日期：2024 年 11 月 25 日**
