// N8N Compatible Session Manager - 不使用 mysql2，改用 N8N 內建功能
const inputData = $input.first().json.body;
console.log("接收到的資料:", JSON.stringify(inputData, null, 2));

const type = inputData.type;
const sessionId = inputData.sessionId;

// clientID 在 form_data 階段被確定，並在後續步驟中從 session 讀取
const clientID = inputData.clientID || `anonymous_${Date.now()}`;

console.log(`N8N Session Manager: 處理 ${type} 類型，Session ID: ${sessionId}`);

// 使用記憶體存儲作為緩存，MySQL 操作由其他節點處理
if (!global.sessions) {
  global.sessions = new Map();
}

// 清理過期session
const now = Date.now();
for (const [sid, session] of global.sessions.entries()) {
  const sessionTime = parseInt(sid.split("_")[1]) || 0;
  const expiresAt = session.expiresAt || sessionTime + 60 * 60 * 1000;

  if (expiresAt < now) {
    global.sessions.delete(sid);
    console.log(`清理過期session: ${sid}`);
  }
}

// 輔助函數：動態解析表單欄位
function parseFormData(formData) {
  const result = {
    staticFields: {},
    dynamicForms: {},
  };

  if (!formData) return result;

  if (formData.staticFields) {
    result.staticFields = { ...formData.staticFields };
  }

  if (formData.dynamicForms) {
    result.dynamicForms = { ...formData.dynamicForms };
  }

  Object.keys(formData).forEach((key) => {
    if (
      key !== "staticFields" &&
      key !== "dynamicForms" &&
      key !== "timestamp"
    ) {
      const dynamicMatch = key.match(/^(\w+)\[(\d+)\]\[(\w+)\]$/);
      if (dynamicMatch) {
        const [, formType, index, fieldName] = dynamicMatch;
        const arrayIndex = parseInt(index);

        if (!result.dynamicForms[formType + "List"]) {
          result.dynamicForms[formType + "List"] = [];
        }

        while (result.dynamicForms[formType + "List"].length <= arrayIndex) {
          result.dynamicForms[formType + "List"].push({});
        }

        result.dynamicForms[formType + "List"][arrayIndex][fieldName] =
          formData[key];
      } else {
        result.staticFields[key] = formData[key];
      }
    }
  });

  // 確保 autobiography 和 studyPlan 正確包裝在 dynamicForms 中
  if (result.dynamicForms.autobiography) {
    // autobiography 已經是正確的結構，不需要改變
  }
  if (result.dynamicForms.studyPlan) {
    // studyPlan 已經是正確的結構，不需要改變
  }

  return result;
}

// 主要處理邏輯 - 準備資料給後續的 MySQL 節點
switch (type) {
  case "form_data":
    if (!global.sessions.has(sessionId)) {
      global.sessions.set(sessionId, {
        formData: null,
        files: [],
        completed: false,
        receivedTypes: [],
        batchInfo: {
          receivedBatches: 0,
          totalBatches: 0,
          totalFiles: 0,
        },
        confirmedAIContent: {},
        sectionStatus: {},
        previewHistory: {},
        clientID: null, // 初始化 clientID
      });
    }

    const formSession = global.sessions.get(sessionId);
    formSession.formData = parseFormData(inputData.formData);
    formSession.receivedTypes.push("form_data");
    formSession.clientID = clientID; // 【修改】將 clientID 存入記憶體 session

    console.log(`表單數據已處理，Session: ${sessionId}`);

    // 返回資料給 MySQL 節點處理
    return [
      {
        json: {
          action: "save_session",
          sessionId: sessionId,
          clientID: clientID,
          // 【新增】新增 appliedSchool 和 appliedMajor
          appliedSchool:
            formSession.formData.staticFields.sections?.["1_personalInfo"]?.data
              ?.appliedSchool || null,
          appliedMajor:
            formSession.formData.staticFields.sections?.["1_personalInfo"]?.data
              ?.appliedMajor || null,
          formData: JSON.stringify(formSession.formData),
          status: "in_progress",
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          imageServerPort: global.imageServerPort, // 傳遞圖片伺服器端口
        },
      },
    ];

  case "files_batch":
    // 建立虛擬磁碟系統（如果不存在的話）
    if (typeof global.imageStorage === 'undefined') {
      global.imageStorage = new Map();
      console.log('初始化全域圖片儲存庫');
    }

    // 建立簡單的HTTP伺服器來提供圖片（如果還沒建立）
    if (typeof global.imageServer === 'undefined') {
      const http = require('http');

      global.imageServer = http.createServer((req, res) => {
        const url = req.url;
        const storagePath = url.replace('/', '');

        if (global.imageStorage.has(storagePath)) {
          const imageData = global.imageStorage.get(storagePath);

          console.log(`虛擬磁碟請求: ${storagePath}`);

          res.writeHead(200, {
            'Content-Type': imageData.mimeType,
            'Cache-Control': 'no-cache',
            'Access-Control-Allow-Origin': '*'
          });

          const buffer = Buffer.from(imageData.base64Data, 'base64');
          res.end(buffer);
        } else {
          console.log(`虛擬磁碟找不到檔案: ${storagePath}`);
          res.writeHead(404, {'Content-Type': 'text/plain'});
          res.end('Image not found');
        }
      });

      const port = 8555; // 使用固定端口便於調試

      global.imageServer.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`端口 ${port} 已被佔用，假設伺服器已經在運行`);
          global.imageServerPort = port;
        } else {
          console.error('圖片伺服器錯誤:', err);
        }
      });

      global.imageServer.listen(port, () => {
        console.log(`圖片伺服器啟動於 localhost:${port}`);
        global.imageServerPort = port;
      });
    } else {
      console.log('圖片伺服器已存在，跳過啟動');
      // 確保端口號設定正確
      if (!global.imageServerPort) {
        global.imageServerPort = 8555;
      }
    }

    if (!global.sessions.has(sessionId)) {
      global.sessions.set(sessionId, {
        formData: null,
        files: [],
        completed: false,
        receivedTypes: [],
        batchInfo: {
          receivedBatches: 0,
          totalBatches: 0,
          totalFiles: 0,
        },
        confirmedAIContent: {},
        sectionStatus: {},
        previewHistory: {},
      });
    }

    const fileSession = global.sessions.get(sessionId);

    if (inputData.batchInfo) {
      fileSession.batchInfo.totalBatches = inputData.totalBatches || 0;
      fileSession.batchInfo.totalFiles = inputData.batchInfo.totalFiles || 0;
      fileSession.batchInfo.receivedBatches += 1;
    }

    if (inputData.files && Array.isArray(inputData.files)) {
      fileSession.files.push(...inputData.files);
    }
    fileSession.receivedTypes.push("files_batch");

    console.log(`文件批次已處理，Session: ${sessionId}`);

    // 準備檔案資料給 MySQL 節點，同時建立虛擬磁碟URL
    const filesToSave =
      inputData.files?.map((file, index) => {
        // 【修改】使用 inputName + itemIndex + index 命名，不用時間戳
        let fileName;
        if (file.inputName) {
          fileName = file.inputName;
          if (file.itemIndex !== null && file.itemIndex !== undefined) {
            fileName += `_${file.itemIndex}`;
          }
          fileName += `_${index}`;
        } else {
          fileName = `file_${index}`;
        }

        // 保留原始副檔名
        const originalExt = file.fileData?.name?.split('.').pop() || 'unknown';
        fileName += `.${originalExt}`;

        const storagePath = `uploads/${clientID}/${sessionId}/${fileName}`;

        // 如果是圖片，存入虛擬磁碟
        if (file.fileData?.type?.startsWith('image/') && file.fileData?.data) {
          // 以完整路徑作為 key 儲存到全域儲存庫
          global.imageStorage.set(storagePath, {
            base64Data: file.fileData.data,
            mimeType: file.fileData.type,
            fileName: fileName,
            originalName: file.fileData.name
          });

          console.log(`圖片 ${file.fileData.name} 已存入虛擬磁碟，路徑: ${storagePath}`);
        }

        return {
          action: "save_file",
          sessionId: sessionId,
          clientID: clientID,
          originalFilename: file.fileData?.name || "",
          mimeType: file.fileData?.type || "",
          fileSize: file.fileData?.size || 0,
          status: "active",
          inputName: file.inputName || null,
          itemIndex: file.itemIndex || null,
          storagePath: storagePath, // 統一格式的路徑
          base64Data: file.fileData?.data, // 【修正】保留所有檔案的 base64Data 用於寫入硬碟
        };
      }) || [];

    return [
      {
        json: {
          action: "update_session",
          sessionId: sessionId,
          clientID: clientID || "unknown",
          // 【修改】移除 receivedFiles 和 totalFiles
          batchProgress: `${fileSession.batchInfo.receivedBatches}/${fileSession.batchInfo.totalBatches}`,
          filesToSave: filesToSave,
          imageServerPort: global.imageServerPort, // 傳遞圖片伺服器端口
        },
      },
    ];

  case "preview_request":
    const { sectionType } = inputData;
    console.log(`預覽請求：Session ${sessionId}, Section: ${sectionType}`);

    return [
      {
        json: {
          sessionId: sessionId,
          formData: inputData.currentFormData,
          sectionType: sectionType,
          isPreview: true,
          timestamp: Date.now(),
        },
      },
    ];

  case "confirm_preview":
    const { sectionType: confirmSection, aiGeneratedContent } = inputData;
    const confirmSession = global.sessions.get(sessionId);

    if (!confirmSession) {
      return [
        {
          json: {
            type: "confirm_error",
            error: "Session not found",
          },
        },
      ];
    }

    // 【修改】從記憶體 session 獲取 clientID
    const previewClientID = confirmSession.clientID || "unknown";

    confirmSession.confirmedAIContent[confirmSection] = {
      content: aiGeneratedContent,
      confirmedAt: Date.now(),
    };
    confirmSession.sectionStatus[confirmSection] = "confirmed";

    return [
      {
        json: {
          action: "save_preview",
          sessionId: sessionId,
          // 【新增】新增 clientID
          clientID: previewClientID,
          sectionType: confirmSection,
          aiContent: aiGeneratedContent,
          confirmedAIContent: JSON.stringify(confirmSession.confirmedAIContent),
          sectionStatus: JSON.stringify(confirmSession.sectionStatus),
        },
      },
    ];

  case "submission_complete":
    console.log(`處理提交完成請求，Session: ${sessionId}`);
    console.log("當前 global.sessions 內容:", Array.from(global.sessions.keys()));

    // 檢查記憶體中的 session
    if (!global.sessions.has(sessionId)) {
        console.log(`❌ 記憶體中找不到 session ${sessionId}`);
        console.log(`批次上傳模式：從資料庫查詢檔案路徑，設置檔案系統虛擬磁碟`);

        // 直接返回指示去資料庫查詢，然後設置檔案系統虛擬磁碟
        return [{
            json: {
                action: "query_and_setup_filesystem_disk",
                sessionId: sessionId,
                clientID: clientID
            }
        }];
    }

    const completeSession = global.sessions.get(sessionId);

    // 檢查是否有檔案資料
    if (!completeSession.files || completeSession.files.length === 0) {
        console.log(`❌ Session ${sessionId} 中沒有檔案資料`);
        return [{
            json: {
                type: "error",
                error: "Session 中沒有檔案資料，無法生成文件。",
                suggestion: "請重新上傳檔案。"
            }
        }];
    }

    console.log(`✅ 記憶體中找到完整 session: ${sessionId}`);
    console.log(`📁 檔案數量: ${completeSession.files.length}`);

    // 重建虛擬磁碟（如果需要）
    if (!global.imageStorage || global.imageStorage.size === 0) {
        console.log('🔧 重建虛擬磁碟...');

        if (!global.imageStorage) {
            global.imageStorage = new Map();
        }

        // 將所有檔案重新存入虛擬磁碟
        completeSession.files.forEach((file, index) => {
            if (file.fileData?.type?.startsWith('image/') && file.fileData?.data) {
                const timestamp = Date.now();
                const storagePath = `uploads/${clientID}/${sessionId}/${timestamp + index}-${file.fileData.name}`;

                global.imageStorage.set(storagePath, {
                    base64Data: file.fileData.data,
                    mimeType: file.fileData.type,
                    fileName: file.fileData.name,
                    originalName: file.fileData.name
                });

                console.log(`📸 重建圖片到虛擬磁碟: ${file.fileData.name} -> ${storagePath}`);
            }
        });

        console.log(`✅ 虛擬磁碟重建完成，圖片數量: ${global.imageStorage.size}`);
    }

    // 組織 portfolioData 結構
    const portfolioData = {};

    // 處理個人照片
    const profilePhotoFiles = completeSession.files.filter(f => f.inputName === 'profilePhoto');
    if (profilePhotoFiles.length > 0) {
        portfolioData.profilePhoto = {
            personalInfo: completeSession.formData?.staticFields?.sections?.["1_personalInfo"]?.data || {},
            storagePaths: profilePhotoFiles.map(f => {
                const timestamp = Date.now();
                return `uploads/${clientID}/${sessionId}/${timestamp}-${f.fileData.name}`;
            })
        };
    }

    // 處理成績單
    const transcriptFiles = completeSession.files.filter(f => f.inputName === 'transcriptFiles');
    if (transcriptFiles.length > 0) {
        portfolioData.transcriptFiles = {
            storagePaths: transcriptFiles.map(f => {
                const timestamp = Date.now();
                return `uploads/${clientID}/${sessionId}/${timestamp}-${f.fileData.name}`;
            })
        };
    }

    // 處理動態表單數據
    Object.keys(completeSession.formData?.dynamicForms || {}).forEach(key => {
        if (key.endsWith("List")) {
            const listData = completeSession.formData.dynamicForms[key];
            if (Array.isArray(listData)) {
                listData.forEach((item, itemIndex) => {
                    // 找出這個項目相關的檔案
                    const relatedFiles = completeSession.files.filter(f =>
                        f.section === key && f.itemIndex === itemIndex
                    );

                    if (relatedFiles.length > 0) {
                        const storagePaths = relatedFiles.map(f => {
                            const timestamp = Date.now();
                            return `uploads/${clientID}/${sessionId}/${timestamp}-${f.fileData.name}`;
                        });

                        // 將檔案路徑加到 portfolioData 中
                        const sectionKey = `${key}[${itemIndex}]`;
                        portfolioData[sectionKey] = {
                            data: item,
                            storagePaths: storagePaths
                        };
                    }
                });
            }
        }
    });

    console.log(`📦 組織完成 portfolioData，包含 ${Object.keys(portfolioData).length} 個區塊`);

    // 返回給 HTML 生成器的完整資料
    return [{
        json: {
            action: "generate_document",
            sessionId: sessionId,
            clientID: clientID,
            portfolioData: portfolioData,
            imageServerPort: global.imageServerPort,
            timestamp: Date.now()
        }
    }];

  default:
    console.log(`未知的資料類型: ${type}`);
    return [
      {
        json: {
          type: "session_error",
          error: `Unknown data type: ${type}`,
        },
      },
    ];
}
