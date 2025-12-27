// =========================================================================
// N8N WEBHOOK INTEGRATION SYSTEM
// =========================================================================

// N8N integration configuration
const N8N_CONFIG = {
  webhookUrl:
    "http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685", // 直接連接到 n8n 生產環境
  timeout: 300000, // 🔥 5 minutes timeout (5 * 60 * 1000)
  retryAttempts: 2, // 🔥 重試 1 次（總共嘗試 2 次）
  retryDelay: 3000, // 🔥 3 seconds delay between retries
};

const N8nIntegration = {
  /**
   * Set webhook URL (can be called from console or external config)
   */
  setWebhookUrl: (url) => {
    N8N_CONFIG.webhookUrl = url;
    console.log("Webhook URL set:", url);
  },

  /**
   * Convert files to n8n compatible format
   */
  convertFilesForN8N: async (files) => {
    const convertedFiles = [];

    for (const file of files) {
      try {
        // For n8n, we can send files as base64 with metadata
        const fileData = {
          name: file.name,
          type: file.type,
          size: file.size,
          lastModified: file.lastModified,
          data: file.data, // Already in base64 format from IndexedDB
        };
        convertedFiles.push(fileData);
      } catch (error) {
        console.error("Error converting file:", file.name, error);
      }
    }

    return convertedFiles;
  },

  /**
   * Get all files from all inputs for n8n export
   */
  getAllFilesForExport: async () => {
    const allFiles = [];
    console.log("🔍 Starting file collection...");

    // Get static files (like transcript and profile photo) - exclude dynamic form inputs
    const staticFileInputs = document.querySelectorAll(
      'input[type="file"]:not([data-dynamic])'
    );
    console.log(`📂 Found ${staticFileInputs.length} static file inputs`);

    // Filter out inputs that are inside dynamic forms
    const trulyStaticInputs = Array.from(staticFileInputs).filter((input) => {
      const isDynamic = input.closest(
        ".project-item, .essay-item, .award-item, .activity-item, .certification-item, .experience-item"
      );
      return !isDynamic;
    });

    console.log(
      `📂 After filtering, ${trulyStaticInputs.length} truly static inputs`
    );

    trulyStaticInputs.forEach((input, inputIndex) => {
      const fileCount = input._uploadedFiles ? input._uploadedFiles.length : 0;
      console.log(
        `📂 Static input ${inputIndex} (${
          input.name || input.id
        }): ${fileCount} files`
      );

      if (input._uploadedFiles && input._uploadedFiles.length > 0) {
        input._uploadedFiles.forEach((file, fileIndex) => {
          console.log(`  📄 Adding static file: ${file.name}`);
          allFiles.push({
            source: "static",
            inputIndex,
            fileIndex,
            inputName: input.name || input.id,
            file,
          });
        });
      }
    });

    // Get dynamic form files
    const formSections = [
      { listId: "projectsList", itemSelector: ".project-item" },
      { listId: "essaysList", itemSelector: ".essay-item" },
      { listId: "awardsList", itemSelector: ".award-item" },
      { listId: "activitiesList", itemSelector: ".activity-item" },
      { listId: "certificationsList", itemSelector: ".certification-item" },
      { listId: "experiencesList", itemSelector: ".experience-item" },
    ];

    console.log("📂 Collecting dynamic form files...");
    formSections.forEach((section) => {
      const listElement = document.getElementById(section.listId);
      if (listElement) {
        const items = listElement.querySelectorAll(section.itemSelector);
        console.log(`📂 ${section.listId}: ${items.length} items`);

        items.forEach((item, itemIndex) => {
          const fileInputs = item.querySelectorAll('input[type="file"]');
          console.log(
            `  📂 Item ${itemIndex}: ${fileInputs.length} file inputs`
          );

          fileInputs.forEach((input, inputIdx) => {
            const fileCount = input._uploadedFiles
              ? input._uploadedFiles.length
              : 0;
            console.log(
              `    📂 Input ${inputIdx} (${input.name}): ${fileCount} files`
            );

            if (input._uploadedFiles && input._uploadedFiles.length > 0) {
              input._uploadedFiles.forEach((file, fileIndex) => {
                console.log(`      📄 Adding dynamic file: ${file.name}`);
                allFiles.push({
                  source: "dynamic",
                  section: section.listId,
                  itemIndex,
                  inputIndex: inputIdx,
                  fileIndex,
                  inputName: input.name,
                  file,
                });
              });
            }
          });
        });
      }
    });

    console.log(`📊 Total files collected: ${allFiles.length}`);
    allFiles.forEach((fileObj, index) => {
      console.log(`  ${index + 1}. ${fileObj.file.name} (${fileObj.source})`);
    });

    return allFiles;
  },

  /**
   * Send data to n8n webhook with retry mechanism
   */
  sendToN8N: async (data, webhookUrl = null, attempt = 1) => {
    const targetUrl = webhookUrl || N8N_CONFIG.webhookUrl;

    if (!targetUrl) {
      throw new Error(
        'N8N webhook URL is not configured. Please set it using window.setWebhookUrl("YOUR_URL")'
      );
    }

    try {
      console.log(`Sending to n8n (attempt ${attempt}):`, targetUrl);

      // Check payload size
      const dataSize = JSON.stringify(data).length;
      console.log(`Payload size: ${(dataSize / 1024 / 1024).toFixed(2)} MB`);

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(N8N_CONFIG.timeout),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json().catch(() => ({})); // In case response is not JSON
      console.log("n8n response:", result);

      return {
        success: true,
        status: response.status,
        data: result,
      };
    } catch (error) {
      console.error(`❌ n8n 發送失敗（嘗試 ${attempt}/${N8N_CONFIG.retryAttempts}）:`, error);

      // Retry logic
      if (attempt < N8N_CONFIG.retryAttempts) {
        console.log(`⏳ ${N8N_CONFIG.retryDelay / 1000} 秒後重試...`);
        await new Promise((resolve) =>
          setTimeout(resolve, N8N_CONFIG.retryDelay)
        );
        return N8nIntegration.sendToN8N(data, webhookUrl, attempt + 1);
      }

      // 🔥 所有重試都失敗，回報詳細錯誤
      console.error("❌❌❌ 所有重試都失敗了！");
      console.error(`總共嘗試次數：${N8N_CONFIG.retryAttempts}`);
      console.error(`超時設定：${N8N_CONFIG.timeout / 1000} 秒`);
      console.error("最後的錯誤：", error);

      // 拋出更詳細的錯誤訊息
      const detailedError = new Error(
        `n8n 連線失敗（已嘗試 ${N8N_CONFIG.retryAttempts} 次）：${error.message}`
      );
      detailedError.originalError = error;
      throw detailedError;
    }
  },

  /**
   * Get clientID (email) from form
   */
  getClientID: () => {
    const emailInput = document.getElementById("email");
    const emailValue = emailInput ? emailInput.value.trim() : "";
    console.log(
      "Getting clientID - emailInput:",
      emailInput,
      "value:",
      emailValue
    );

    if (emailValue) {
      return emailValue;
    } else {
      const anonymousID = `anonymous_${Date.now()}`;
      console.warn("No email found, using anonymous ID:", anonymousID);
      return anonymousID;
    }
  },

  /**
   * Send files in batches to avoid payload size limits
   */
  sendFilesBatch: async (
    sessionId,
    files,
    batchSize = 3,
    webhookUrl = null
  ) => {
    const results = [];
    const MAX_PAYLOAD_SIZE = 8 * 1024 * 1024; // 8MB limit for safer handling

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const batchNumber = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(files.length / batchSize);

      console.log(
        `Sending file batch ${batchNumber}/${totalBatches} (${batch.length} files)`
      );

      // Create properly structured file batch
      const batchPayload = {
        type: "files_batch",
        sessionId,
        clientID: N8nIntegration.getClientID(), // 添加 clientID
        batchNumber,
        totalBatches,
        batchInfo: {
          filesInBatch: batch.length,
          totalFiles: files.length,
          isFirstBatch: batchNumber === 1,
          isLastBatch: batchNumber === totalBatches,
        },
        files: batch.map((fileObj, index) => ({
          batchIndex: index,
          globalIndex: i + index,
          source: fileObj.source,
          section: fileObj.section || null,
          inputName: fileObj.inputName,
          fileData: {
            name: fileObj.fileData.name,
            type: fileObj.fileData.type,
            size: fileObj.fileData.size,
            data: fileObj.fileData.data,
            compressed: fileObj.fileData.compressed || false,
          },
        })),
        timestamp: new Date().toISOString(),
      };

      const payloadSize = JSON.stringify(batchPayload).length;
      console.log(
        `Batch ${batchNumber} payload size: ${(
          payloadSize /
          1024 /
          1024
        ).toFixed(2)} MB`
      );

      if (payloadSize > MAX_PAYLOAD_SIZE) {
        console.warn(
          `Batch ${batchNumber} too large, splitting into individual files...`
        );

        // Send files one by one
        for (const fileObj of batch) {
          const singleFilePayload = {
            type: "files_batch",
            sessionId,
            clientID: N8nIntegration.getClientID(), // 添加 clientID
            batchNumber: `${batchNumber}_individual`,
            totalBatches,
            batchInfo: {
              filesInBatch: 1,
              totalFiles: files.length,
              isFirstBatch: false,
              isLastBatch: false,
              isSplitFile: true,
            },
            files: [
              {
                batchIndex: 0,
                globalIndex: batch.indexOf(fileObj) + i,
                source: fileObj.source,
                section: fileObj.section || null,
                inputName: fileObj.inputName,
                fileData: {
                  name: fileObj.fileData.name,
                  type: fileObj.fileData.type,
                  size: fileObj.fileData.size,
                  data: fileObj.fileData.data,
                  compressed: fileObj.fileData.compressed || false,
                },
              },
            ],
            timestamp: new Date().toISOString(),
          };

          const singleSize = JSON.stringify(singleFilePayload).length;
          if (singleSize > MAX_PAYLOAD_SIZE) {
            console.error(
              `File ${fileObj.fileData.name} is too large (${(
                singleSize /
                1024 /
                1024
              ).toFixed(2)} MB), skipping...`
            );
            continue;
          }

          const result = await N8nIntegration.sendToN8N(
            singleFilePayload,
            webhookUrl
          );
          results.push(result);

          // Delay between individual files
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } else {
        const result = await N8nIntegration.sendToN8N(batchPayload, webhookUrl);
        results.push(result);
      }

      // Delay between batches
      if (i + batchSize < files.length) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    return results;
  },

  /**
   * Prepare and export all form data to n8n with batch processing
   */
  exportToN8N: async () => {
    // 增加更詳細的 debug
    const callStack = new Error().stack;
    console.log("🚀 exportToN8N called from:", callStack);

    // 防重複執行檢查
    if (N8nIntegration._isExporting) {
      console.log("❌ exportToN8N already in progress, aborting...");
      return;
    }
    N8nIntegration._isExporting = true;

    const submitBtn = document.getElementById('submitButton');
    const originalBtnText = submitBtn
      ? submitBtn.innerHTML
      : '<i class="fas fa-paper-plane me-1"></i>提交備審資料';

    try {
      // Show loading state
      if (submitBtn) {
        submitBtn.innerHTML =
          '<i class="fas fa-spinner fa-spin me-1"></i>正在處理...';
        submitBtn.disabled = true;
      }

      // Generate unique session ID
      const sessionId = `session_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 11)}`;
      console.log("🆔 Generated sessionId:", sessionId);

      // Collect form data
      const formData = FormDataCollector.collectFormData();

      // Get all files
      const allFiles = await N8nIntegration.getAllFilesForExport();

      // Convert files to n8n format
      const convertedFiles = [];
      for (const fileObj of allFiles) {
        if (fileObj.file) {
          const fileData = await Utils.fileToStorableFormat(fileObj.file);
          convertedFiles.push({
            ...fileObj,
            fileData,
          });
        }
      }

      console.log("Preparing to send to n8n:", {
        sessionId,
        formFields: Object.keys(formData.staticFields || {}).length,
        dynamicSections: Object.keys(formData.dynamicForms || {}).length,
        totalFiles: convertedFiles.length,
      });

      // First, send form data (without files)
      const formPayload = {
        type: "form_data",
        sessionId,
        clientID: N8nIntegration.getClientID(), // 添加 clientID
        timestamp: new Date().toISOString(),
        formData,
        metadata: {
          totalFiles: convertedFiles.length,
          userAgent: navigator.userAgent,
          url: window.location.href,
        },
      };

      console.log("Sending form data...");
      const formResult = await N8nIntegration.sendToN8N(formPayload);

      if (!formResult.success) {
        throw new Error("Failed to send form data");
      }

      let finalResult;

      // 兩階段檔案上傳
      if (convertedFiles.length > 0) {
        // 階段一：上傳到第一個 webhook（檔案寫入硬碟）
        console.log(
          `🎯 階段一：上傳 ${convertedFiles.length} 個檔案到第一個 webhook...`
        );
        await N8nIntegration.sendFilesBatch(
          sessionId,
          convertedFiles,
          1,
          "http://localhost:5678/webhook/0259df40-bbf2-450a-88b8-718815cbe0c9"
        );

        console.log("✅ 第一個 webhook 上傳完成，等待 3 秒...");
        await new Promise((resolve) => setTimeout(resolve, 3000));

        // 階段二：上傳到第二個 webhook（SQL + AI 處理）
        console.log(
          `🎯 階段二：上傳 ${convertedFiles.length} 個檔案到第二個 webhook...`
        );
        await N8nIntegration.sendFilesBatch(
          sessionId,
          convertedFiles,
          1,
          "http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685"
        );

        // Send completion signal to second webhook
        const completionPayload = {
          type: "submission_complete",
          sessionId,
          clientID: N8nIntegration.getClientID(),
          timestamp: new Date().toISOString(),
          totalFiles: convertedFiles.length,
          totalBatches: Math.ceil(convertedFiles.length / 1),
        };

        finalResult = await N8nIntegration.sendToN8N(
          completionPayload,
          "http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685"
        );
      } else {
        // No files, send completion signal to second webhook only
        const completionPayload = {
          type: "submission_complete",
          sessionId,
          clientID: N8nIntegration.getClientID(),
          timestamp: new Date().toISOString(),
          totalFiles: 0,
          totalBatches: 0,
        };

        finalResult = await N8nIntegration.sendToN8N(
          completionPayload,
          "http://localhost:5678/webhook/6a81f2de-e05d-4397-b6cf-dd6ea41a1685"
        );
      }

      // ** TRIGGER THE RESULT HANDLER (JSON Edition) **
      console.log('🔍 Final result from n8n:', finalResult);
      console.log('🔍 finalResult.data:', finalResult.data);

      if (window.ResultHandler) {
        let jsonData = null;

        // 檢查不同的 JSON 回應結構
        if (finalResult.data && finalResult.data[0]) {
          const firstItem = finalResult.data[0];

          // 優先檢查 portfolioData（新版 JSON 格式）
          if (firstItem.portfolioData) {
            jsonData = firstItem;
            console.log('✅ Found portfolioData in finalResult.data[0]');
          } else if (firstItem.json && firstItem.json.portfolioData) {
            jsonData = firstItem.json;
            console.log('✅ Found portfolioData in finalResult.data[0].json');
          } else if (firstItem.personalInfo) {
            // 直接就是 portfolioData 內容
            jsonData = { portfolioData: firstItem };
            console.log('✅ Found personalInfo directly in finalResult.data[0]');
          } else if (firstItem.json && firstItem.json.personalInfo) {
            jsonData = { portfolioData: firstItem.json };
            console.log('✅ Found personalInfo in finalResult.data[0].json');
          }
        } else if (finalResult.data && finalResult.data.portfolioData) {
          jsonData = finalResult.data;
          console.log('✅ Found portfolioData in finalResult.data');
        } else if (finalResult.portfolioData) {
          jsonData = finalResult;
          console.log('✅ Found portfolioData in finalResult');
        }

        if (jsonData) {
          ResultHandler.setResult(jsonData);
          Utils.showToast('AI 成果已準備就緒', '請點擊「預覽內容」查看並編輯。', 'success');
        } else {
          // Log the full structure for debugging
          console.error('❌ Could not find portfolioData in response. Full structure:', JSON.stringify(finalResult, null, 2));
          Utils.showToast('提交成功', 'AI 未回傳預期內容。請檢查 n8n 工作流。', 'warning');
        }
      } else {
        console.error('❌ ResultHandler not found');
      }

      return { success: true, sessionId };
    } catch (error) {
      console.error("Export to n8n failed:", error);
      Utils.showErrorMessage(`❌ 提交失敗：${error.message}`);
      throw error;
    } finally {
      // Restore button state
      if (submitBtn) {
        submitBtn.innerHTML = originalBtnText;
        submitBtn.disabled = false;
      }
      N8nIntegration._isExporting = false;
      console.log("✅ exportToN8N completed, releasing lock");
    }
  },
};

// Export for global access
window.N8nIntegration = N8nIntegration;
window.setWebhookUrl = N8nIntegration.setWebhookUrl;
window.exportToN8N = N8nIntegration.exportToN8N;
window.getAllFilesForExport = N8nIntegration.getAllFilesForExport;
window.sendToN8N = N8nIntegration.sendToN8N;
