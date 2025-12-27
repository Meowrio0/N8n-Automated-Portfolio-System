# 🚀 N8N 自動備審系統 - 部署與設置指南

> **最新版本**：`automation_portfolio.json` > **更新日期**：2024 年 11 月 25 日
> **開發者**：林健勛

---

## 📋 目錄

1. [系統需求](#系統需求)
2. [Docker 部署（推薦）](#docker-部署推薦)
3. [匯入 N8N Workflow](#匯入-n8n-workflow)
4. [前端設定](#前端設定)
5. [MySQL 資料庫設定（可選）](#mysql-資料庫設定可選)
6. [測試與驗證](#測試與驗證)
7. [常見問題排除](#常見問題排除)

---

## 🔧 系統需求

### 必要軟體

- **Docker** 20.10+ 與 **Docker Compose** 1.29+
- **現代瀏覽器**：Chrome 90+、Firefox 88+、Safari 14+
- **MySQL** 8.0+（可選，若需資料庫持久化）

### 可選軟體

- **Node.js** 16+（用於執行測試腳本）
- **XAMPP** / **MAMP**（本地 MySQL 開發環境）

---

## 🐳 Docker 部署（推薦）

### 步驟 1：複製專案檔案

確保您有以下檔案：

```
n8n-project/
├── docker-compose.yml    # Docker Compose 配置
├── Dockerfile            # N8N 自訂映像檔
├── nginx.conf            # Nginx 反向代理配置
└── automation_portfolio.json  # N8N Workflow 配置
```

**注意**：專案檔案位於 `/Users/linjianxun/Desktop/n8n-project/`

### 步驟 2：啟動 Docker 容器

在 `n8n-project` 目錄中執行：

```bash
cd /Users/linjianxun/Desktop/n8n-project

# 啟動所有服務（n8n + nginx）
docker-compose up -d

# 檢查容器狀態
docker-compose ps

# 查看日誌（若有問題）
docker-compose logs -f
```

### 步驟 3：驗證服務運行

- **N8N 管理介面**：http://localhost:5678
- **Webhook 端點**：http://localhost/webhook/...
- **基本認證**：
  - 帳號：`你的帳號`
  - 密碼：`你的密碼`

### 停止與重啟服務

```bash
# 停止所有容器
docker-compose down

# 重啟服務
docker-compose restart

# 查看服務狀態
docker-compose ps
```

---

## 📦 匯入 N8N Workflow

### 步驟 1：登入 N8N 管理介面

1. 開啟瀏覽器，前往 http://localhost:5678
2. 使用以下帳號登入：
   - 帳號：`你的帳號`
   - 密碼：`你的密碼`

### 步驟 2：匯入 Workflow

1. 點擊 N8N 介面右上角的 **「+」** 按鈕
2. 選擇 **「Import from File」**
3. 選擇專案根目錄中的 **`automation_portfolio.json`** 檔案
4. 點擊 **「Import」** 完成匯入

### 步驟 3：檢查 Workflow 結構

匯入後，您應該看到以下節點結構：

```
Webhook (接收前端資料)
    ↓
Session Manager (Code 節點 - 處理資料)
    ↓
Switch (根據 action 分流)
    ├─ save_session → MySQL (儲存會話)
    ├─ update_session → MySQL (更新會話)
    └─ save_file → Write Binary File → MySQL (儲存檔案)
```

### 步驟 4：取得 Webhook URL

1. 點擊 **Webhook** 節點
2. 在右側面板中，找到 **「Webhook URLs」** 區塊
3. 複製 **Production URL**，格式如下：

```
http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685
```

**注意**：您的 Webhook ID 可能與上述範例不同，請使用您自己的實際 URL。

### 步驟 5：啟用 Workflow

1. 點擊 Workflow 視窗右上角的 **「Inactive」** 開關
2. 將狀態切換為 **「Active」**
3. 確認狀態顯示為綠色的 **「Active」**

---

## 🔗 前端設定

### 步驟 1：開啟前端配置檔案

使用文字編輯器開啟：

```
/Users/linjianxun/Desktop/n8n自動備審/js/modules/n8nIntegration.js
```

### 步驟 2：更新 Webhook URL

找到以下程式碼區塊：

```javascript
const N8NIntegration = {
  WEBHOOK_URL: "http://localhost:5678/webhook/你的-webhook-id",
  // ...
};
```

將 `WEBHOOK_URL` 更新為您在 N8N 中取得的實際 Webhook URL：

```javascript
const N8NIntegration = {
  WEBHOOK_URL:
    "http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685",
  // ...
};
```

### 步驟 3：儲存並測試

1. 儲存 `n8nIntegration.js` 檔案
2. 使用 **VS Code Live Server** 或其他方式開啟 `index.html`
3. 填寫表單並測試提交功能

---

## 🗄️ MySQL 資料庫設定（可選）

若您需要使用 MySQL 資料庫持久化儲存，請執行以下步驟：

### 步驟 1：啟動 MySQL 伺服器

```bash
# 使用 XAMPP
sudo /Applications/XAMPP/xamppfiles/xampp startmysql

# 或使用 MAMP
# 開啟 MAMP 應用程式並啟動 MySQL
```

### 步驟 2：建立資料庫

1. 開啟 phpMyAdmin：http://localhost/phpmyadmin
2. 點擊 **「新增」** 建立資料庫
3. 資料庫名稱：`n8n_auto_protfolio`
4. 字符集：`utf8mb4_unicode_ci`

### 步驟 3：匯入資料庫結構

執行以下 SQL 腳本建立資料表：

```bash
# 方式一：透過 phpMyAdmin
# 1. 點擊 n8n_auto_protfolio 資料庫
# 2. 點擊「匯入」標籤
# 3. 選擇 MySQL/setup-database.sql 檔案
# 4. 點擊「執行」

# 方式二：使用 MySQL CLI
mysql -u root -p n8n_auto_protfolio < MySQL/setup-database.sql
```

### 步驟 4：設定 N8N MySQL 連線

1. 在 N8N 介面中，點擊左側選單的 **「Credentials」**
2. 點擊 **「+ Add Credential」**
3. 選擇 **「MySQL」**
4. 填寫以下資訊：
   - **Host**: `host.docker.internal`（Docker 環境）或 `localhost`
   - **Database**: `n8n_auto_protfolio`
   - **User**: `root`
   - **Password**: （您的 MySQL 密碼，XAMPP 預設為空）
   - **Port**: `3306`
5. 點擊 **「Save」**

### 步驟 5：更新 Workflow 中的 MySQL 節點

1. 開啟 `automation_portfolio` workflow
2. 點擊任一 **MySQL** 節點
3. 在 **「Credential to connect with」** 下拉選單中選擇您剛才建立的憑證
4. 對所有 MySQL 節點重複此步驟
5. 點擊右上角的 **「Save」** 儲存 Workflow

---

## ✅ 測試與驗證

### 測試前端提交功能

1. **開啟前端**：使用 Live Server 開啟 `index.html`
2. **填寫表單**：輸入個人資料、上傳檔案
3. **提交資料**：點擊「🚀 提交資料」按鈕
4. **檢查回應**：確認收到成功訊息

### 驗證 N8N Workflow 執行

1. 登入 N8N 管理介面：http://localhost:5678
2. 點擊左側選單的 **「Executions」**
3. 查看最新的執行記錄：
   - **狀態**：應顯示綠色的「Success」
   - **執行時間**：應在合理範圍內（< 5 秒）
4. 點擊執行記錄查看詳細資料流向

### 驗證 MySQL 資料儲存（若已啟用）

```sql
-- 檢查會話資料
SELECT * FROM sessions ORDER BY createdAt DESC LIMIT 5;

-- 檢查檔案資料
SELECT * FROM files ORDER BY uploadedAt DESC LIMIT 10;

-- 檢查預覽歷史
SELECT * FROM preview_history ORDER BY createdAt DESC LIMIT 10;
```

---

## 🔧 常見問題排除

### 問題 1：無法連接到 N8N（ERR_CONNECTION_REFUSED）

**原因**：Docker 容器未正常啟動

**解決方法**：

```bash
# 檢查容器狀態
docker-compose ps

# 若顯示 "Exit" 或容器未運行，重新啟動
docker-compose down
docker-compose up -d

# 查看錯誤日誌
docker-compose logs n8n
```

### 問題 2：CORS 錯誤（Cross-Origin Request Blocked）

**原因**：前端與 N8N 跨域請求被阻擋

**解決方法**：

確認 Nginx 配置正確：

1. 檢查 `nginx.conf` 是否包含 CORS headers
2. 確認 Docker Compose 已啟動 Nginx 容器
3. 使用 `http://localhost/webhook/...` 而非 `http://localhost:5678/webhook/...`

### 問題 3：MySQL 連線失敗（Error: connect ECONNREFUSED）

**原因**：N8N 容器無法連接到 MySQL

**解決方法**：

```bash
# 確認 MySQL 正在運行
ps aux | grep mysql

# 檢查 host.docker.internal 解析
docker exec -it n8n_n8n_1 ping host.docker.internal

# 若無法解析，修改 docker-compose.yml 加入：
# extra_hosts:
#   - "host.docker.internal:host-gateway"
```

### 問題 4：檔案上傳失敗或逾時

**原因**：檔案過大或批次處理問題

**解決方法**：

1. **檢查檔案大小**：單檔建議不超過 5MB
2. **確認批次設定**：前端應自動分批上傳（每批 10 個檔案）
3. **增加逾時時間**：在 `nginx.conf` 中增加 timeout 設定

### 問題 5：Webhook 回應 404 Not Found

**原因**：Workflow 未啟用或 Webhook URL 錯誤

**解決方法**：

1. **確認 Workflow 已啟用**：檢查 N8N 介面中狀態是否為「Active」
2. **驗證 Webhook URL**：確認前端設定的 URL 與 N8N 生成的完全一致
3. **重新啟用 Workflow**：關閉再重新啟用 Workflow

---

## 📊 系統架構概覽

### 完整資料流程

```
[前端表單 (index.html)]
       ↓ HTTP POST
[Nginx 反向代理 (處理 CORS)]
       ↓
[N8N Webhook 節點]
       ↓
[Session Manager (Code 節點)]
  - 解析表單資料
  - 處理檔案批次
  - 生成 sessionID
       ↓
[Switch 節點 (根據 action 分流)]
       ├─ save_session → [MySQL] 儲存會話
       ├─ update_session → [MySQL] 更新會話
       └─ save_file → [Write Binary File] → [MySQL] 儲存檔案
```

### 環境變數說明

**Docker Compose 環境變數** (`docker-compose.yml`):

```yaml
environment:
  - N8N_BASIC_AUTH_ACTIVE=true # 啟用基本認證
  - N8N_BASIC_AUTH_USER=你的帳號 # 管理員帳號
  - N8N_BASIC_AUTH_PASSWORD=你的密碼 # 管理員密碼
  - N8N_HOST=localhost # 主機名稱
  - N8N_PORT=5678 # N8N 內部 Port
  - N8N_EDITOR_BASE_URL=http://localhost # 編輯器 URL
  - WEBHOOK_URL=http://localhost/ # Webhook 基礎 URL
  - N8N_PUSH_BACKEND=sse # Server-Sent Events
  - TZ=Asia/Taipei # 時區設定
```

---

## 📚 相關文件

- **專案說明書**：[README.md](README.md)
- **開發流程報告**：[Development_Report.md](Development_Report.md)
- **MySQL 資料庫說明**：[MySQL/README.md](MySQL/README.md)

---

## 👤 開發者資訊

- **開發者**：林健勛
- **Email**：johnson020416@gmail.com
- **GitHub**：https://github.com/Meowrio0

---

## 📝 更新記錄

| 版本 | 日期       | 說明                                       |
| ---- | ---------- | ------------------------------------------ |
| 1.0  | 2024-11-25 | 初始版本，基於 `automation_portfolio.json` |

---

**🎉 部署完成！如有任何問題，請參考上述故障排除指南或查看 N8N 執行日誌。**
