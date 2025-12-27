# 🗄️ N8N 自動備審系統 - MySQL 整合

> 完整的 MySQL 資料庫整合方案，支援用戶身份識別、檔案批次處理和 AI 預覽功能

## 📋 檔案說明

| 檔案 | 用途 | 狀態 |
|------|------|------|
| `session-manager-n8n-compatible.js` | **N8N Code 節點** 程式碼備份 | ✅ 使用中 |
| `setup-database.sql` | 資料庫結構建立腳本 | ✅ 已更新 |
| `mysql-schema-optimized.sql` | 優化的資料庫結構 | 📝 參考用 |
| `README.md` | 本說明檔案 | 📚 文件 |

## 🚀 部署狀態

### ✅ 已完成部署
- **N8N Workflow** - 完整的 MySQL 整合 workflow
- **phpMyAdmin** - 資料庫管理介面
- **檔案系統存儲** - 透過 Write Binary File 節點
- **用戶身份識別** - 使用 email 作為 clientID

### 📍 N8N 節點架構
```
Webhook → Code (Session Manager) → Switch →
├── Route 1: save_session → Edit Fields → MySQL (sessions)
├── Route 2: update_session → Edit Fields → MySQL (sessions)
└── Route 3: save_file → Edit Fields → Code → Write Binary File → MySQL (files)
```

## 📊 資料庫結構

### **n8n_auto_protfolio** (主資料庫)

#### 1. **sessions 表** - 用戶會話管理
```sql
- sessionID (主鍵) - 唯一會話識別
- clientID - 用戶 email 身份識別
- appliedSchool - 申請學校
- appliedMajor - 申請系所
- formData (JSON) - 完整表單資料
- confirmedAIContent (JSON) - 已確認的 AI 內容
- status - 會話狀態 (in_progress/completed)
- createdAt/updatedAt - 時間戳記
```

#### 2. **files 表** - 檔案存儲管理
```sql
- fileID (主鍵) - 檔案唯一識別
- clientID - 用戶 email 識別
- sessionID - 關聯會話
- storagePath - 伺服器檔案路徑
- originalFilename - 原始檔名
- mimeType - 檔案類型
- fileSize - 檔案大小
- inputName - 表單欄位名稱 (如: awards[0][proofs][])
- status - 檔案狀態 (active/deleted)
```

#### 3. **preview_history 表** - AI 預覽歷史
```sql
- historyID (主鍵) - 預覽記錄識別
- sessionID - 關聯會話
- clientID - 用戶識別
- sectionType - 預覽區塊類型
- aiContent - AI 生成內容
- createdAt - 建立時間
```

## ⚙️ 環境設定

### N8N Docker 環境變數
```yaml
environment:
  - DB_HOST=host.docker.internal
  - DB_USER=root
  - DB_PASSWORD=
  - DB_NAME=n8n_auto_protfolio
  - DB_PORT=3306
```

### MySQL 設定需求
- **字符集**: utf8mb4
- **排序規則**: utf8mb4_unicode_ci
- **最低版本**: MySQL 5.7+ / MariaDB 10.3+

## 🎯 功能特色

### ✅ 已實現功能
- 📝 **表單資料持久化** - 完整保存用戶填寫內容
- 📁 **檔案批次處理** - 支援 46+ 檔案同時上傳
- 👤 **用戶身份識別** - email 作為唯一識別碼
- 🗄️ **檔案系統存儲** - 檔案存在伺服器，資料庫僅存路徑
- 👁️ **AI 預覽追蹤** - 記錄所有 AI 內容預覽歷史
- 🔄 **自動清理機制** - 過期 session 自動清理

### 📈 效能優化
- **索引優化** - clientID, sessionID, status 等關鍵欄位建立索引
- **存儲分離** - 檔案內容與 metadata 分離存儲
- **批次處理** - 避免大量檔案造成的 HTTP 超時
- **記憶體緩存** - 使用 global.sessions 提升處理速度

## 🛠️ 維護指南

### 建立新資料庫
```bash
# 在 phpMyAdmin 或 MySQL CLI 中執行
source setup-database.sql
```

### 檢視資料狀態
```sql
-- 查看活躍會話
SELECT sessionID, clientID, appliedSchool, status, createdAt
FROM sessions
WHERE status = 'in_progress'
ORDER BY createdAt DESC;

-- 查看檔案統計
SELECT clientID, COUNT(*) as file_count, SUM(fileSize) as total_size
FROM files
WHERE status = 'active'
GROUP BY clientID;
```

### 清理過期資料
```sql
-- 清理 30 天前的完成會話
DELETE FROM sessions
WHERE status = 'completed'
AND updatedAt < DATE_SUB(NOW(), INTERVAL 30 DAY);
```

## 🔧 故障排除

### 常見問題
1. **連接失敗** → 檢查 `host.docker.internal` 設定
2. **檔案上傳失敗** → 確認 uploads 資料夾權限
3. **clientID 為 unknown** → 檢查前端 email 欄位是否填寫
4. **資料庫欄位錯誤** → 執行 `setup-database.sql` 更新結構

### Debug 模式
N8N Code 節點包含詳細的 console.log 輸出，可在 N8N 執行日誌中查看處理過程。

---

**🎉 系統狀態**: 生產環境就緒，支援多用戶併發使用！