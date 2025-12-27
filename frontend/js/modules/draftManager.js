// =========================================================================
// DRAFT MANAGEMENT SYSTEM WITH FILE STORAGE
// =========================================================================

const DraftManager = {
  DRAFT_STORAGE_KEY: 'applicationDrafts',
  DB_NAME: 'DraftFilesDB',
  DB_VERSION: 1,
  FILE_STORE_NAME: 'files',
  db: null,

  /**
   * Initialize IndexedDB for file storage
   */
  initializeDB: () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DraftManager.DB_NAME, DraftManager.DB_VERSION);

      request.onerror = () => {
        console.error('IndexedDB error:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        DraftManager.db = request.result;
        resolve(DraftManager.db);
      };

      request.onupgradeneeded = (event) => {
        const database = event.target.result;

        // Create object store for files
        if (!database.objectStoreNames.contains(DraftManager.FILE_STORE_NAME)) {
          const fileStore = database.createObjectStore(DraftManager.FILE_STORE_NAME, { keyPath: 'id' });
          fileStore.createIndex('draftId', 'draftId', { unique: false });
        }
      };
    });
  },

  /**
   * Store file in IndexedDB
   */
  storeFile: (draftId, fileId, fileData) => {
    return new Promise((resolve, reject) => {
      if (!DraftManager.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = DraftManager.db.transaction([DraftManager.FILE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(DraftManager.FILE_STORE_NAME);

      const fileRecord = {
        id: fileId,
        draftId: draftId,
        name: fileData.name,
        type: fileData.type,
        size: fileData.size,
        data: fileData.data, // Base64 or ArrayBuffer
        lastModified: fileData.lastModified
      };

      const request = store.put(fileRecord);

      request.onsuccess = () => resolve(fileId);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Get files for a specific draft
   */
  getFilesForDraft: (draftId) => {
    return new Promise((resolve, reject) => {
      if (!DraftManager.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = DraftManager.db.transaction([DraftManager.FILE_STORE_NAME], 'readonly');
      const store = transaction.objectStore(DraftManager.FILE_STORE_NAME);
      const index = store.index('draftId');
      const request = index.getAll(draftId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Delete files for a specific draft
   */
  deleteFilesForDraft: (draftId) => {
    return new Promise((resolve, reject) => {
      if (!DraftManager.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const transaction = DraftManager.db.transaction([DraftManager.FILE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(DraftManager.FILE_STORE_NAME);
      const index = store.index('draftId');
      const request = index.getAllKeys(draftId);

      request.onsuccess = () => {
        const keys = request.result;
        let deleteCount = 0;

        if (keys.length === 0) {
          resolve();
          return;
        }

        keys.forEach(key => {
          const deleteRequest = store.delete(key);
          deleteRequest.onsuccess = () => {
            deleteCount++;
            if (deleteCount === keys.length) {
              resolve();
            }
          };
          deleteRequest.onerror = () => reject(deleteRequest.error);
        });
      };

      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Convert stored data back to File-like object
   */
  storableFormatToFile: (storedData) => {
    // Convert base64 back to blob
    const byteString = atob(storedData.data.split(',')[1]);
    const mimeString = storedData.data.split(',')[0].split(':')[1].split(';')[0];

    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);

    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }

    const blob = new Blob([ab], { type: mimeString });

    // Create a File-like object
    const file = new File([blob], storedData.name, {
      type: storedData.type,
      lastModified: storedData.lastModified
    });

    return file;
  },

  /**
   * Get all saved drafts from localStorage
   */
  getSavedDrafts: () => {
    try {
      const drafts = localStorage.getItem(DraftManager.DRAFT_STORAGE_KEY);
      return drafts ? JSON.parse(drafts) : [];
    } catch (error) {
      console.error('Error loading drafts:', error);
      return [];
    }
  },

  /**
   * Save drafts to localStorage
   */
  saveDraftsToStorage: (drafts) => {
    try {
      localStorage.setItem(DraftManager.DRAFT_STORAGE_KEY, JSON.stringify(drafts));
      return true;
    } catch (error) {
      console.error('Error saving drafts:', error);
      return false;
    }
  },

  /**
   * Generate default draft name
   */
  generateDefaultDraftName: () => {
    const drafts = DraftManager.getSavedDrafts();
    const defaultNameBase = '草稿';
    let counter = 1;

    while (drafts.some(draft => draft.name === `${defaultNameBase}${counter}`)) {
      counter++;
    }

    return `${defaultNameBase}${counter}`;
  },

  /**
   * Save all uploaded files to IndexedDB
   */
  saveAllFilesToDB: async (draftId) => {
    const filePromises = [];

    // Save static files (like transcript)
    const staticFileInputs = document.querySelectorAll('input[type="file"]:not([data-dynamic])');
    console.log('Found static file inputs:', staticFileInputs.length);
    staticFileInputs.forEach((input, inputIndex) => {
      console.log(`Static input ${inputIndex}:`, input._uploadedFiles?.length || 0, 'files');
      if (input._uploadedFiles && input._uploadedFiles.length > 0) {
        input._uploadedFiles.forEach((file, fileIndex) => {
          console.log(`Saving static file: ${file.name}`);
          const fileId = `${draftId}_static_${inputIndex}_${fileIndex}`;
          const promise = Utils.fileToStorableFormat(file)
            .then(storableData => DraftManager.storeFile(draftId, fileId, storableData));
          filePromises.push(promise);
        });
      }
    });

    // Save dynamic form files
    const formSections = [
      { listId: 'projectsList', itemSelector: '.project-item' },
      { listId: 'essaysList', itemSelector: '.essay-item' },
      { listId: 'awardsList', itemSelector: '.award-item' },
      { listId: 'activitiesList', itemSelector: '.activity-item' },
      { listId: 'certificationsList', itemSelector: '.certification-item' },
      { listId: 'experiencesList', itemSelector: '.experience-item' }
    ];

    formSections.forEach(section => {
      const listElement = document.getElementById(section.listId);
      if (listElement) {
        const items = listElement.querySelectorAll(section.itemSelector);
        console.log(`${section.listId}: found ${items.length} items`);
        items.forEach((item, itemIndex) => {
          const fileInputs = item.querySelectorAll('input[type="file"]');
          fileInputs.forEach((input, inputIdx) => {
            console.log(`${section.listId} item ${itemIndex} input ${inputIdx}:`, input._uploadedFiles?.length || 0, 'files');
            if (input._uploadedFiles && input._uploadedFiles.length > 0) {
              input._uploadedFiles.forEach((file, fileIndex) => {
                console.log(`Saving dynamic file: ${file.name}`);
                const fileId = `${draftId}_${section.listId}_${itemIndex}_${inputIdx}_${fileIndex}`;
                const promise = Utils.fileToStorableFormat(file)
                  .then(storableData => DraftManager.storeFile(draftId, fileId, storableData));
                filePromises.push(promise);
              });
            }
          });
        });
      }
    });

    // Wait for all files to be saved
    console.log(`Saving ${filePromises.length} files to IndexedDB...`);
    await Promise.all(filePromises);
    console.log('All files saved successfully!');
  },

  /**
   * Collect AI preview content from DOM
   */
  collectAIPreviewContent: () => {
    const aiContent = {};

    // 搜尋所有已確認的預覽內容
    document.querySelectorAll('[data-preview-confirmed="true"]').forEach(element => {
      const sectionType = element.getAttribute('data-section-type');
      const content = element.innerHTML || element.textContent;

      if (sectionType && content) {
        aiContent[sectionType] = {
          content: content,
          confirmedAt: Date.now(),
          htmlContent: element.innerHTML,
          element: element.outerHTML // 保存完整元素結構
        };
      }
    });

    // 也檢查 previewManager 中可能暫存的內容
    if (window.PreviewManager && window.PreviewManager.confirmedContent) {
      Object.assign(aiContent, window.PreviewManager.confirmedContent);
    }

    return aiContent;
  },

  /**
   * Save current form data, files, and AI content as draft
   */
  saveDraft: async (draftName) => {
    try {
      const formData = FormDataCollector.collectFormData();
      const aiPreviewContent = DraftManager.collectAIPreviewContent();
      const drafts = DraftManager.getSavedDrafts();

      const draftData = {
        id: Date.now().toString(),
        name: draftName || DraftManager.generateDefaultDraftName(),
        data: formData,
        aiPreviewContent: aiPreviewContent, // 新增AI預覽內容
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Check if draft with same name exists
      const existingIndex = drafts.findIndex(draft => draft.name === draftData.name);
      let finalDraftData = draftData;

      if (existingIndex !== -1) {
        // Update existing draft, keep the same ID
        finalDraftData = { ...drafts[existingIndex], ...draftData, updatedAt: draftData.updatedAt };

        // Delete old files for this draft
        await DraftManager.deleteFilesForDraft(finalDraftData.id);
      }

      // Save all files to IndexedDB
      await DraftManager.saveAllFilesToDB(finalDraftData.id);

      // Update drafts array
      if (existingIndex !== -1) {
        drafts[existingIndex] = finalDraftData;
      } else {
        drafts.push(finalDraftData);
      }

      if (DraftManager.saveDraftsToStorage(drafts)) {
        Utils.showSuccessMessage(`草稿「${finalDraftData.name}」已儲存成功！包含所有檔案。`);
        return true;
      } else {
        Utils.showErrorMessage('儲存草稿失敗，請稍後再試。');
        return false;
      }
    } catch (error) {
      console.error('Error saving draft:', error);
      Utils.showErrorMessage('儲存草稿時發生錯誤：' + error.message);
      return false;
    }
  },

  /**
   * Clear all form data (text inputs, textareas, selects)
   */
  clearAllFormData: () => {
    console.log('Clearing all form data...');

    // Clear static text inputs (excluding file inputs)
    const textInputs = document.querySelectorAll('input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), textarea, select');
    textInputs.forEach(input => {
      if (input.type === 'checkbox' || input.type === 'radio') {
        input.checked = false;
      } else {
        input.value = '';
      }
    });

    // Clear checkboxes and radios
    const checkboxRadios = document.querySelectorAll('input[type="checkbox"], input[type="radio"]');
    checkboxRadios.forEach(input => {
      input.checked = false;
    });

    console.log('All form data cleared successfully');
  },

  /**
   * Clear all uploaded files from all inputs
   */
  clearAllFiles: () => {
    console.log('Clearing all existing files...');

    // Clear profile photo (Section A)
    clearProfilePhoto();

    // Clear static file inputs
    const staticFileInputs = document.querySelectorAll('input[type="file"]:not([data-dynamic])');
    staticFileInputs.forEach((input, index) => {
      if (input._uploadedFiles) {
        console.log(`Clearing ${input._uploadedFiles.length} files from static input ${index}`);
        input._uploadedFiles = [];

        // Clear preview container
        const container = input.closest('section, .form-section')?.querySelector('.image-preview-container');
        if (container) {
          container.innerHTML = '';
        }
      }
    });

    // Clear dynamic form files
    const formSections = [
      { listId: 'projectsList', itemSelector: '.project-item' },
      { listId: 'essaysList', itemSelector: '.essay-item' },
      { listId: 'awardsList', itemSelector: '.award-item' },
      { listId: 'activitiesList', itemSelector: '.activity-item' },
      { listId: 'certificationsList', itemSelector: '.certification-item' },
      { listId: 'experiencesList', itemSelector: '.experience-item' }
    ];

    formSections.forEach(section => {
      const listElement = document.getElementById(section.listId);
      if (listElement) {
        const items = listElement.querySelectorAll(section.itemSelector);
        items.forEach((item, itemIndex) => {
          const fileInputs = item.querySelectorAll('input[type="file"]');
          fileInputs.forEach((input, inputIdx) => {
            if (input._uploadedFiles && input._uploadedFiles.length > 0) {
              console.log(`Clearing ${input._uploadedFiles.length} files from ${section.listId} item ${itemIndex}`);
              input._uploadedFiles = [];

              // Clear preview container
              const container = item.querySelector('.image-preview-container');
              if (container) {
                container.innerHTML = '';
              }
            }
          });
        });
      }
    });

    console.log('All files cleared successfully');
  },

  /**
   * Restore files from IndexedDB
   */
  restoreFilesFromDB: async (draftId) => {
    try {
      const files = await DraftManager.getFilesForDraft(draftId);
      console.log(`Restoring ${files.length} files for draft ${draftId}`);

      if (files.length === 0) {
        console.log('No files to restore');
        return;
      }

      // Group files by their input location
      const fileGroups = {};

      files.forEach(fileRecord => {
        const fileId = fileRecord.id;
        const parts = fileId.split('_');

        if (parts[1] === 'static') {
          // Static file: draftId_static_inputIndex_fileIndex
          const inputIndex = parseInt(parts[2]);
          const key = `static_${inputIndex}`;

          if (!fileGroups[key]) fileGroups[key] = [];
          fileGroups[key].push(fileRecord);
        } else {
          // Dynamic file: draftId_listId_itemIndex_inputIndex_fileIndex
          const listId = parts[1];
          const itemIndex = parseInt(parts[2]);
          const inputIndex = parseInt(parts[3]);
          const key = `${listId}_${itemIndex}_${inputIndex}`;

          if (!fileGroups[key]) fileGroups[key] = [];
          fileGroups[key].push(fileRecord);
        }
      });

      // Restore static files
      const staticInputs = document.querySelectorAll('input[type="file"]:not([data-dynamic])');
      console.log(`Found ${staticInputs.length} static inputs for restoration`);
      staticInputs.forEach((input, inputIndex) => {
        const key = `static_${inputIndex}`;
        console.log(`Checking key ${key}:`, fileGroups[key]?.length || 0, 'files');
        if (fileGroups[key]) {
          const restoredFiles = fileGroups[key].map(fileRecord => DraftManager.storableFormatToFile(fileRecord));
          input._uploadedFiles = restoredFiles;
          console.log(`Restored ${restoredFiles.length} files to input ${inputIndex}`);

          // Special handling for profile photo (first static input)
          if (input.id === 'profile-photo' && restoredFiles.length > 0) {
            console.log('Restoring profile photo');
            restoreProfilePhoto(restoredFiles[0]);
          } else {
            // Re-render previews for other static inputs
            const container = input.closest('section, .form-section')?.querySelector('.image-preview-container');
            if (container) {
              console.log('Re-rendering previews for static input', inputIndex);
              renderPreviewsForInput(input, container);
            } else {
              console.log('No preview container found for static input', inputIndex);
            }
          }
        }
      });

      // Restore dynamic form files (wait a bit for forms to be created)
      setTimeout(() => {
        const formSections = [
          { listId: 'projectsList', itemSelector: '.project-item' },
          { listId: 'essaysList', itemSelector: '.essay-item' },
          { listId: 'awardsList', itemSelector: '.award-item' },
          { listId: 'activitiesList', itemSelector: '.activity-item' },
          { listId: 'certificationsList', itemSelector: '.certification-item' },
          { listId: 'experiencesList', itemSelector: '.experience-item' }
        ];

        formSections.forEach(section => {
          const listElement = document.getElementById(section.listId);
          if (listElement) {
            const items = listElement.querySelectorAll(section.itemSelector);
            console.log(`${section.listId}: restoring to ${items.length} items`);
            items.forEach((item, itemIndex) => {
              const fileInputs = item.querySelectorAll('input[type="file"]');
              fileInputs.forEach((input, inputIdx) => {
                const key = `${section.listId}_${itemIndex}_${inputIdx}`;
                console.log(`Checking dynamic key ${key}:`, fileGroups[key]?.length || 0, 'files');
                if (fileGroups[key]) {
                  const restoredFiles = fileGroups[key].map(fileRecord => DraftManager.storableFormatToFile(fileRecord));
                  input._uploadedFiles = restoredFiles;
                  console.log(`Restored ${restoredFiles.length} files to ${section.listId} item ${itemIndex}`);

                  // Re-render previews
                  const container = item.querySelector('.image-preview-container');
                  if (container) {
                    console.log(`Re-rendering previews for ${section.listId} item ${itemIndex}`);
                    renderPreviewsForInput(input, container);
                  } else {
                    console.log(`No preview container found for ${section.listId} item ${itemIndex}`);
                  }
                }
              });
            });
          }
        });
      }, 200);

    } catch (error) {
      console.error('Error restoring files:', error);
      Utils.showErrorMessage('恢復檔案時發生錯誤，部分檔案可能未能載入。');
    }
  },

  /**
   * Restore AI preview content from draft
   */
  restoreAIPreviewContent: (aiPreviewContent) => {
    if (!aiPreviewContent || Object.keys(aiPreviewContent).length === 0) {
      console.log('No AI preview content to restore');
      return;
    }

    console.log('Restoring AI preview content:', Object.keys(aiPreviewContent));

    Object.entries(aiPreviewContent).forEach(([sectionType, contentData]) => {
      // 找到對應的眼睛圖示或預覽區域
      const eyeIcon = document.querySelector(`[data-section-type="${sectionType}"]`);
      if (eyeIcon) {
        // 標記為已確認
        eyeIcon.setAttribute('data-preview-confirmed', 'true');
        eyeIcon.setAttribute('data-preview-content', JSON.stringify(contentData));

        // 更新眼睛圖示樣式（變為綠色表示已確認）
        eyeIcon.classList.remove('text-primary');
        eyeIcon.classList.add('text-success');

        // 如果有tooltip，更新提示文字
        if (eyeIcon.hasAttribute('data-bs-toggle')) {
          eyeIcon.setAttribute('data-bs-original-title', '✅ 已確認預覽 (點擊重新預覽)');
        }

        console.log(`Restored AI content for section: ${sectionType}`);
      }
    });

    // 將內容同步到 PreviewManager
    if (window.PreviewManager) {
      window.PreviewManager.confirmedContent = { ...aiPreviewContent };
      console.log('AI content synced to PreviewManager');
    }
  },

  /**
   * Restore form data from draft
   */
  restoreFormData: (formData) => {
    console.log('Restoring form data:', formData);

    // Clear all existing form data first to avoid conflicts
    DraftManager.clearAllFormData();

    // Restore static fields
    Object.entries(formData.staticFields || {}).forEach(([name, value]) => {
      const input = document.querySelector(`[name="${name}"]`);
      if (input) {
        try {
          if (input.type === 'file') {
            // Skip file inputs - they will be handled separately by restoreFilesFromDB
            console.log('Skipping file input:', name);
            return;
          } else if (input.type === 'checkbox' || input.type === 'radio') {
            input.checked = value;
          } else {
            input.value = value;
          }
          console.log(`Restored field ${name}:`, value);
        } catch (error) {
          console.error(`Failed to restore field ${name}:`, error);
        }
      } else {
        console.warn(`Input not found for field: ${name}`);
      }
    });

    // Restore dynamic forms
    Object.entries(formData.dynamicForms || {}).forEach(([listId, items]) => {
      console.log(`Restoring dynamic form: ${listId}`, items);

      // Handle autobiography and studyPlan sections (single sections, not lists)
      if (listId === 'autobiography' || listId === 'studyPlan') {
        const sectionId = listId === 'autobiography' ? 'autobiography-section' : 'study-plan-section';
        const section = document.getElementById(sectionId);

        if (section && items) {
          Object.entries(items).forEach(([fieldName, value]) => {
            const input = section.querySelector(`[name="${fieldName}"]`);
            if (input) {
              try {
                if (input.type === 'file') {
                  console.log(`Skipping file input in ${listId}:`, fieldName);
                  return;
                } else if (input.type === 'checkbox' || input.type === 'radio') {
                  input.checked = value;
                } else {
                  input.value = value;
                }
                console.log(`Restored ${listId}.${fieldName}:`, value);
              } catch (error) {
                console.error(`Failed to restore ${listId}.${fieldName}:`, error);
              }
            }
          });
        }
        return;
      }

      // Handle list-based dynamic forms
      const listElement = document.getElementById(listId);
      if (listElement && items && Array.isArray(items) && items.length > 0) {
        // Clear existing items except the first one
        const existingItems = listElement.querySelectorAll('.project-item, .essay-item, .award-item, .activity-item, .certification-item, .experience-item');
        for (let i = existingItems.length - 1; i > 0; i--) {
          existingItems[i].remove();
        }

        // Add items as needed
        const formSections = [
          { listId: 'projectsList', itemSelector: '.project-item' },
          { listId: 'essaysList', itemSelector: '.essay-item' },
          { listId: 'awardsList', itemSelector: '.award-item' },
          { listId: 'activitiesList', itemSelector: '.activity-item' },
          { listId: 'certificationsList', itemSelector: '.certification-item' },
          { listId: 'experiencesList', itemSelector: '.experience-item' }
        ];
        const section = formSections.find(s => s.listId === listId);
        if (section) {
          // Add additional items if needed
          for (let i = 1; i < items.length; i++) {
            // Trigger add item button
            const addButton = document.querySelector(`[data-target="${listId}"]`);
            if (addButton) {
              addButton.click();
            }
          }

          // Wait a bit for items to be created, then populate data
          setTimeout(() => {
            const newItems = listElement.querySelectorAll(section.itemSelector);
            items.forEach((itemData, index) => {
              if (newItems[index]) {
                const inputs = newItems[index].querySelectorAll('input, textarea, select');
                inputs.forEach(input => {
                  if (input.name && itemData[input.name] !== undefined) {
                    try {
                      if (input.type === 'file') {
                        console.log(`Skipping file input in ${listId}[${index}]:`, input.name);
                        return;
                      } else if (input.type === 'checkbox' || input.type === 'radio') {
                        input.checked = itemData[input.name];
                      } else {
                        input.value = itemData[input.name];
                      }
                      console.log(`Restored ${listId}[${index}].${input.name}:`, itemData[input.name]);
                    } catch (error) {
                      console.error(`Failed to restore ${listId}[${index}].${input.name}:`, error);
                    }
                  }
                });
              }
            });
          }, 100);
        }
      }
    });
  },

  /**
   * Render drafts list in modal
   */
  renderDraftsList: () => {
    const drafts = DraftManager.getSavedDrafts();
    const container = document.getElementById('draftsContainer');
    const noMessage = document.getElementById('noDraftsMessage');

    if (drafts.length === 0) {
      noMessage.style.display = 'block';
      container.innerHTML = '';
      return;
    }

    noMessage.style.display = 'none';

    // Sort drafts by update time (newest first)
    drafts.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    container.innerHTML = drafts.map(draft => {
      const createdDate = new Date(draft.createdAt).toLocaleString();
      const updatedDate = new Date(draft.updatedAt).toLocaleString();
      const fileInfo = draft.data?.fileInfo || { totalFiles: 0 };
      const aiContentCount = draft.aiPreviewContent ? Object.keys(draft.aiPreviewContent).length : 0;

      return `
        <div class="card mb-3">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div class="flex-grow-1">
                <h6 class="card-title mb-1">
                  <i class="fas fa-file-alt me-2"></i>${draft.name}
                  ${aiContentCount > 0 ? '<span class="badge bg-success ms-2"><i class="fas fa-eye me-1"></i>AI</span>' : ''}
                </h6>
                <p class="card-text text-muted small mb-2">
                  建立時間：${createdDate}<br>
                  更新時間：${updatedDate}
                  ${fileInfo.totalFiles > 0 ? `<br><i class="fas fa-paperclip me-1"></i>包含 ${fileInfo.totalFiles} 個檔案` : ''}
                  ${aiContentCount > 0 ? `<br><i class="fas fa-magic me-1"></i>包含 ${aiContentCount} 個AI預覽內容` : ''}
                </p>
              </div>
              <div class="btn-group">
                <button type="button" class="btn btn-primary btn-sm" onclick="loadDraft('${draft.id}')">
                  <i class="fas fa-upload me-1"></i>載入
                </button>
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="deleteDraft('${draft.id}')">
                  <i class="fas fa-trash me-1"></i>刪除
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Load draft by ID
   */
  loadDraft: async (draftId) => {
    try {
      const drafts = DraftManager.getSavedDrafts();
      const draft = drafts.find(d => d.id === draftId);

      if (!draft) {
        Utils.showErrorMessage('找不到指定的草稿！');
        return;
      }

      // Clear all existing files first
      DraftManager.clearAllFiles();

      // Restore form data first
      DraftManager.restoreFormData(draft.data);

      // Restore AI preview content
      if (draft.aiPreviewContent) {
        DraftManager.restoreAIPreviewContent(draft.aiPreviewContent);
      }

      // Restore files from IndexedDB
      await DraftManager.restoreFilesFromDB(draftId);

      // Close modal
      const loadDraftModalEl = document.getElementById('loadDraftModal');
      if (loadDraftModalEl) {
        const modal = bootstrap.Modal.getInstance(loadDraftModalEl);
        if (modal) modal.hide();
      }

      // Show success message
      const fileInfo = draft.data?.fileInfo || { totalFiles: 0 };
      if (fileInfo.totalFiles > 0) {
        Utils.showSuccessMessage(`草稿「${draft.name}」已載入成功！包含 ${fileInfo.totalFiles} 個檔案。`);
      } else {
        Utils.showSuccessMessage(`草稿「${draft.name}」已載入成功！`);
      }
    } catch (error) {
      console.error('Error loading draft:', error);
      Utils.showErrorMessage('載入草稿時發生錯誤：' + error.message);
    }
  },

  /**
   * Delete draft by ID
   */
  deleteDraft: async (draftId) => {
    if (confirm('確定要刪除這個草稿嗎？此操作無法復原。')) {
      try {
        // Delete files from IndexedDB first
        await DraftManager.deleteFilesForDraft(draftId);

        // Delete draft metadata
        let drafts = DraftManager.getSavedDrafts();
        drafts = drafts.filter(d => d.id !== draftId);

        if (DraftManager.saveDraftsToStorage(drafts)) {
          DraftManager.renderDraftsList();
          Utils.showSuccessMessage('草稿已刪除！');
        } else {
          Utils.showErrorMessage('刪除草稿失敗，請稍後再試。');
        }
      } catch (error) {
        console.error('Error deleting draft:', error);
        Utils.showErrorMessage('刪除草稿時發生錯誤：' + error.message);
      }
    }
  },

  /**
   * Initialize draft management system
   */
  initialize: () => {
    // Initialize database when page loads
    DraftManager.initializeDB().catch(error => {
      console.error('Failed to initialize database:', error);
      Utils.showErrorMessage('檔案儲存系統初始化失敗，檔案將不會被保存。');
    });

    // Modal management for drafts
    const draftNameModalEl = document.getElementById('draftNameModal');
    const loadDraftModalEl = document.getElementById('loadDraftModal');

    const draftNameModal = draftNameModalEl ? new bootstrap.Modal(draftNameModalEl) : null;
    const loadDraftModal = loadDraftModalEl ? new bootstrap.Modal(loadDraftModalEl) : null;

    // Event listeners
    const saveAsDraftBtn = document.getElementById('saveAsDraft');
    if (saveAsDraftBtn) {
      saveAsDraftBtn.addEventListener('click', () => {
        if (draftNameModal) {
          draftNameModal.show();
        }
      });
    }

    const loadDraftBtn = document.getElementById('loadDraft');
    if (loadDraftBtn) {
      loadDraftBtn.addEventListener('click', () => {
        DraftManager.renderDraftsList();
        if (loadDraftModal) {
          loadDraftModal.show();
        }
      });
    }

    const confirmSaveDraftBtn = document.getElementById('confirmSaveDraft');
    if (confirmSaveDraftBtn) {
      confirmSaveDraftBtn.addEventListener('click', async () => {
        const draftName = document.getElementById('draftNameInput').value.trim();

        // Show loading state
        const button = document.getElementById('confirmSaveDraft');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>儲存中...';
        button.disabled = true;

        try {
          if (await DraftManager.saveDraft(draftName)) {
            // Close modal
            if (draftNameModal) {
              draftNameModal.hide();
            }

            // Clear input
            document.getElementById('draftNameInput').value = '';
          }
        } finally {
          // Restore button state
          button.innerHTML = originalText;
          button.disabled = false;
        }
      });
    }

    // Handle Enter key in draft name input
    const draftNameInput = document.getElementById('draftNameInput');
    if (draftNameInput) {
      draftNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          document.getElementById('confirmSaveDraft').click();
        }
      });
    }
  }
};

// Export for global access
window.DraftManager = DraftManager;
window.loadDraft = DraftManager.loadDraft;
window.deleteDraft = DraftManager.deleteDraft;