# 🚀 快速啟動指南（10 分鐘）

> 讓教授快速體驗系統的完整設定指南

---

## 📋 前置需求

- ✅ 已安裝 **Docker** 與 **Docker Compose**
- ✅ 已安裝 **MySQL**（或 XAMPP / MAMP）
- ✅ 已安裝 **現代瀏覽器**（Chrome / Firefox / Safari）
- ✅ 已註冊 **Groq API** 帳號（免費）

---

## ⚡ 六步驟啟動系統

### 步驟 1：啟動 N8N 後端（2 分鐘）

```bash
# 進入 n8n 部署目錄
cd n8n/

# 啟動 Docker 容器
docker-compose up -d

# 等待服務啟動（約 30 秒）
docker-compose logs -f n8n
# 看到 "Editor is now accessible via" 訊息即表示啟動完成
```

**驗證啟動成功**：開啟瀏覽器前往 http://localhost:5678

- 帳號：`admin`
- 密碼：`ko135790`

---

### 步驟 2：匯入 N8N Workflow（1 分鐘）

1. 登入 N8N 管理介面後，點擊右上角 **「+」** 按鈕
2. 選擇 **「Import from File」**
3. 選擇 `n8n/automation_portfolio.json` 檔案
4. 點擊 **「Import」** 完成匯入

⚠️ **先不要啟用！請繼續完成步驟 3 和 4 的設定**

**📝 記錄 Webhook URL（重要）**

匯入後，請記錄兩個 Webhook URL：

1. 點擊 **Webhook** 節點（第一個），複製 **Production URL**
2. 點擊 **Webhook1** 節點（第二個），複製 **Production URL**

如果您的 Webhook URL 與以下不同，**請在步驟 5 更新前端配置**：
```
第一個：http://localhost:5678/webhook/0259df40-bbf2-450a-88b8-718815cbe0c9
第二個：http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685
```

---

### 步驟 3：建立資料庫（2 分鐘）

**使用 phpMyAdmin（推薦）**

1. 開啟 phpMyAdmin：http://localhost/phpmyadmin
2. 點擊左側 **「新增」** 建立資料庫
3. 資料庫名稱輸入：`n8n_demo`（或你喜歡的名稱）
4. 字符集選擇：`utf8mb4_unicode_ci`
5. 點擊 **「建立」**

**匯入資料表結構**

1. 點擊剛建立的 `n8n_demo` 資料庫
2. 點擊上方的 **「匯入」** 標籤
3. 點擊 **「選擇檔案」**，依序匯入：
   - 先匯入：`database/sessions.sql`
   - 再匯入：`database/files.sql`
4. 點擊 **「執行」** 完成匯入

---

### 步驟 4：設定 N8N 憑證（2 分鐘）

**4.1 設定 MySQL 憑證**

1. 在 N8N 介面中，點擊左側選單的 **「Credentials」**
2. 點擊 **「+ Add Credential」**
3. 搜尋並選擇 **「MySQL」**
4. 填寫以下資訊：
   ```
   Name: MySQL account
   Host: host.docker.internal
   Database: n8n_demo（你在步驟 3 建立的資料庫名稱）
   User: root
   Password: （留空，不用填）
   Port: 3306
   ```

   > ⚠️ **重要說明**
   > - **Host** 必須使用 `host.docker.internal`（因為 n8n 運行在 Docker 容器中）
   > - **Password** 通常留空即可（XAMPP / MAMP 預設無密碼）
   > - 如果你的 MySQL 有設定密碼，請填入實際密碼

5. 點擊 **「Save」**（會自動測試連接）

**4.2 設定 Groq API 憑證**

1. 在 Credentials 頁面，點擊 **「+ Add Credential」**
2. 搜尋並選擇 **「Groq API」**
3. 填寫以下資訊：
   ```
   Name: Groq account 2
   API Key: 你的 Groq API Key
   ```

   > 💡 **如何取得 Groq API Key？**
   > 1. 前往 https://console.groq.com/keys
   > 2. 註冊或登入帳號
   > 3. 點擊 **「Create API Key」**
   > 4. 複製產生的 API Key

4. 點擊 **「Save」**

**4.3 啟用 Workflow**

1. 回到 Workflow 編輯頁面
2. 點擊 Workflow 右上角的開關，將狀態設為 **「Active」**
3. 確認狀態顯示為綠色的 **「Active」**

---

### 步驟 5：設定前端 Webhook URL（1 分鐘）

**⚠️ 重要：如果您的 Webhook URL 與步驟 2 中的預設值不同，需要更新前端配置**

1. 開啟檔案：`frontend/js/modules/n8nIntegration.js`

2. 找到第 **457** 和 **471** 行，更新為您在步驟 2 記錄的 Webhook URL：

   ```javascript
   // 第 457 行：階段一 Webhook（檔案寫入）
   "http://localhost:5678/webhook/您的第一個webhook-id"

   // 第 471 行：階段二 Webhook（表單處理）
   "http://localhost:5678/webhook/您的第二個webhook-id"
   ```

3. 儲存檔案

**如果 URL 相同則跳過此步驟**

---

### 步驟 6：開啟前端介面（1 分鐘）

> ⚠️ **重要提醒：Live Server 自動重新載入問題**
>
> 如果使用 VS Code Live Server，在提交表單上傳檔案時，可能會因為 Live Server 的**自動重新載入功能**導致上傳過程中斷（頁面突然重新載入）。
>
> **解決方案（擇一）：**
> 1. **推薦：停止 Live Server，改用直接開啟檔案**
>    - 右鍵點擊 `frontend/index.html` → 選擇「在預設瀏覽器中開啟」
>    - 或直接拖曳 `index.html` 到瀏覽器視窗
>
> 2. **調整 Live Server 設定（不推薦）**
>    - 按 `Cmd + ,`（Mac）或 `Ctrl + ,`（Windows）打開 VS Code 設定
>    - 搜尋 "Live Server"
>    - 將 "Live Server > Settings: Wait" 設定為 5000（5秒）或更高
>    - 此方法僅延遲重新載入，不能完全避免問題
>
> 💡 **為什麼會發生這個問題？**
> Live Server 會監控專案檔案變更並自動重新載入頁面。在批次上傳大量檔案時（通常需要 10-30 秒），如果檔案有任何變動，Live Server 會立即重新載入頁面，導致上傳中斷。

**方式一：直接開啟 HTML 檔案（最推薦）**

1. 找到專案中的 `frontend/index.html` 檔案
2. 右鍵點擊 → 選擇「在預設瀏覽器中開啟」
3. 或直接拖曳檔案到瀏覽器視窗

**方式二：使用 Python HTTP Server**

```bash
# 進入前端目錄
cd frontend/

# 啟動簡易伺服器
python3 -m http.server 8080

# 開啟瀏覽器前往 http://localhost:8080
```

---

## 🎯 開始使用

1. **填寫表單**：在前端介面中填寫個人資料、上傳大頭照、輸入經歷等
2. **提交資料**：點擊「🚀 提交資料」按鈕
3. **查看結果**：系統會彈出預覽視窗，顯示生成的 A4 格式備審資料
4. **下載 PDF**：點擊「下載 PDF」按鈕匯出完整備審文件

---

## 🔍 驗證系統運作

### 檢查 N8N 執行狀態

1. 登入 N8N 介面：http://localhost:5678
2. 點擊左側選單的 **「Executions」**
3. 查看最新的執行記錄，狀態應顯示為綠色的 **「Success」**

### 檢查 Docker 容器狀態

```bash
cd n8n/
docker-compose ps

# 應顯示 n8n 與 nginx 容器為 "Up" 狀態
```

---

## 🛑 停止系統

```bash
cd n8n/
docker-compose down
```

---

## ❓ 遇到問題？

### 問題 1：無法連接到 N8N（ERR_CONNECTION_REFUSED）

```bash
# 重新啟動容器
cd n8n/
docker-compose down
docker-compose up -d

# 查看錯誤日誌
docker-compose logs n8n
```

### 問題 2：Workflow 無法啟用（"Please resolve outstanding issues"）

**原因**：缺少必要的憑證設定

**解決方法**：
1. 確認已完成步驟 3（建立資料庫）
2. 確認已完成步驟 4（設定 MySQL 和 Groq API 憑證）
3. 檢查 Workflow 中是否有紅色警告圖示的節點
4. 點擊紅色警告節點，重新選擇正確的憑證

### 問題 3：Workflow 執行失敗

**檢查方法**：
1. 登入 N8N 介面
2. 點擊左側選單的 **「Executions」**
3. 查看失敗的執行記錄，點擊查看錯誤訊息
4. 根據錯誤訊息進行排查

### 問題 4：MySQL 連接失敗

**可能原因**：
- MySQL 服務未啟動
- 資料庫名稱、使用者名稱或密碼錯誤
- Host 設定錯誤（最常見）

**解決方法**：

1. **確認 MySQL 服務正在運行**：
   ```bash
   # XAMPP
   sudo /Applications/XAMPP/xamppfiles/xampp status

   # 或檢查 phpMyAdmin
   # 開啟 http://localhost/phpmyadmin
   ```

2. **檢查 Host 設定**（最重要）：
   - ✅ **正確**：`host.docker.internal`（n8n 在 Docker 中運行）
   - ❌ **錯誤**：`localhost`（Docker 容器無法訪問）
   - ❌ **錯誤**：`127.0.0.1`（同上）

3. **重新測試連接**：
   - 在 N8N Credentials 頁面
   - 修正 Host 為 `host.docker.internal`
   - 點擊 **「Save」** 重新測試

### 問題 5：CORS 錯誤（Cross-Origin Request Blocked）

**原因**：前端與後端跨域請求被阻擋

**解決方法**：
1. 確認 Nginx 容器正常運行：`docker-compose ps`
2. 確認 `nginx.conf` 包含正確的 CORS headers
3. 使用 `http://localhost/webhook/...` 而非 `http://localhost:5678/webhook/...`

### 問題 6：檔案上傳權限錯誤（permission denied, mkdir）

**錯誤訊息**：
```
permission denied, mkdir '/home/node/uploads/...'
```

**原因**：Docker 容器內沒有建立 `uploads` 目錄或權限不正確

**解決方法**：

1. **停止容器**：
   ```bash
   cd n8n/
   docker-compose down
   ```

2. **重新建立 Docker 映像**：
   ```bash
   docker-compose build --no-cache
   ```

3. **啟動容器**：
   ```bash
   docker-compose up -d
   ```

4. **驗證目錄已建立**（可選）：
   ```bash
   docker exec n8n-n8n-1 ls -la /home/node/uploads
   ```

> 💡 **說明**：Dockerfile 已更新，會自動建立 `uploads` 目錄並設定正確權限。如果您是從舊版本更新，需要重新建立映像。

### 問題 7：前端批次上傳中斷（只上傳第一批就停止）

**症狀**：
- 點擊提交後，只上傳了第一批檔案（1/24）
- 頁面突然重新載入
- 控制台日誌顯示 "Navigated to http://..."

**原因**：Live Server 的自動重新載入功能在上傳過程中觸發

**解決方法**：

1. **立即停止 Live Server**：
   - 在 VS Code 底部狀態列找到 "Port: 5500" 或 "Go Live" 按鈕
   - 點擊停止 Live Server

2. **改用直接開啟 HTML 檔案**：
   - 右鍵點擊 `frontend/index.html`
   - 選擇「在預設瀏覽器中開啟」
   - 或直接拖曳檔案到瀏覽器視窗

3. **重新測試**：
   - 在瀏覽器中開啟 Console（F12）
   - 啟用 "Preserve log" 選項
   - 再次提交表單
   - 應該能看到完整的批次上傳日誌（1/24 → 2/24 → ... → 24/24）

> 💡 **詳細說明**：請參考**步驟 6：開啟前端介面**中的「重要提醒：Live Server 自動重新載入問題」

### 問題 8：前端沒有批次傳送資料（其他原因）

**原因**：前端 Webhook URL 設定錯誤或 N8N 未啟用

**檢查方法**：
1. 開啟瀏覽器開發者工具（F12）→ Console 標籤
2. 點擊提交表單
3. 查看是否有錯誤訊息（如 404、CORS 錯誤）

**解決方法**：
1. 確認您已完成**步驟 5：設定前端 Webhook URL**
2. 檢查 `frontend/js/modules/n8nIntegration.js` 中的 Webhook URL 是否正確
3. 確認 N8N Workflow 已啟用（狀態為綠色 Active）

---

## 📚 需要更詳細的說明？

- **完整部署指南**：[docs/n8n-setup-instructions.md](docs/n8n-setup-instructions.md)
- **專案說明文件**：[docs/README.md](docs/README.md)
- **開發流程報告**：[docs/Development_Report.md](docs/Development_Report.md)

---

## 📧 聯絡資訊

- **開發者**：林健勛
- **Email**：johnson020416@gmail.com
- **GitHub**：https://github.com/Meowrio0

---

**🎉 系統啟動完成！現在可以開始體驗自動化備審資料生成系統了！**
