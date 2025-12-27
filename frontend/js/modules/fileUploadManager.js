// =========================================================================
// UNIFIED FILE UPLOAD SYSTEM
// =========================================================================

const FileUploadManager = {
  /**
   * Initializes a file upload component using a completely different approach
   * Store files directly in the DOM to avoid closure issues
   */
  createUploadComponent: (fileInput, previewContainer) => {
    if (!fileInput || !previewContainer) return;

    // Check if this component is already initialized
    if (fileInput.hasAttribute('data-upload-initialized')) return;
    fileInput.setAttribute('data-upload-initialized', 'true');

    // Store files as a property of the input element to avoid closure issues
    fileInput._uploadedFiles = [];

    fileInput.addEventListener("change", (event) => {
      if (event.target.files.length > 0) {
        // For dynamic form items, find the correct preview container
        let targetContainer = event.target.closest('.project-item, .essay-item, .award-item, .activity-item, .certification-item, .experience-item')?.querySelector('.image-preview-container');

        // For static sections (like transcript), use the provided container
        if (!targetContainer) {
          targetContainer = previewContainer;
        }

        if (!targetContainer) {
          console.error('Could not find preview container for this input');
          return;
        }

        // Add new files to this input's file list
        event.target._uploadedFiles.push(...Array.from(event.target.files));

        // Render previews for this specific input
        renderPreviewsForInput(event.target, targetContainer);
      }
      event.target.value = '';
    });
  },

  /**
   * Sets up file uploads for dynamic lists (like projects, awards, etc.)
   * @param {string} listId The ID of the list container.
   * @param {string} itemSelector The selector for items within the list.
   */
  setupDynamicUploads: (listId, itemSelector) => {
    const listElement = document.getElementById(listId);
    if (!listElement) return;

    const initItem = (item) => {
      const fileInput = item.querySelector('input[type="file"]');
      const previewContainer = item.querySelector(".image-preview-container");
      FileUploadManager.createUploadComponent(fileInput, previewContainer);
    };

    // Initialize for existing items
    listElement.querySelectorAll(itemSelector).forEach(initItem);

    // Observe for new items being added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((newNode) => {
          if (newNode.nodeType === Node.ELEMENT_NODE && newNode.matches(itemSelector)) {
            initItem(newNode);
          }
        });
      });
    });
    observer.observe(listElement, { childList: true });
  },

  /**
   * Initialize all file upload components
   */
  initializeAllUploads: () => {
    // 1. For the static "Transcript" section (Section B)
    const transcriptInput = document.getElementById("transcript-file-input");
    const transcriptPreview = document.getElementById("transcript-preview-container");
    FileUploadManager.createUploadComponent(transcriptInput, transcriptPreview);

    // 2. For all dynamic list sections
    FileUploadManager.setupDynamicUploads('projectsList', '.project-item');
    FileUploadManager.setupDynamicUploads('awardsList', '.award-item');
    FileUploadManager.setupDynamicUploads('activitiesList', '.activity-item');
    FileUploadManager.setupDynamicUploads('certificationsList', '.certification-item');
    FileUploadManager.setupDynamicUploads('experiencesList', '.experience-item');
    FileUploadManager.setupDynamicUploads('essaysList', '.essay-item');
  }
};

// Profile photo handling functions
const clearProfilePhoto = () => {
  const photoInput = document.getElementById("profile-photo");
  const photoPreviewImage = document.getElementById("photo-preview-image");
  const photoPrompt = document.getElementById("photo-prompt");

  if (photoInput) {
    photoInput._uploadedFiles = [];
    photoInput.value = '';
  }
  if (photoPreviewImage) {
    photoPreviewImage.src = '';
    photoPreviewImage.classList.add("d-none");
  }
  if (photoPrompt) {
    photoPrompt.classList.remove("d-none");
  }
};

const restoreProfilePhoto = (file) => {
  const photoInput = document.getElementById("profile-photo");
  const photoPreviewImage = document.getElementById("photo-preview-image");
  const photoPrompt = document.getElementById("photo-prompt");

  if (photoInput && file) {
    photoInput._uploadedFiles = [file];

    const reader = new FileReader();
    reader.onload = (e) => {
      if (photoPreviewImage) {
        photoPreviewImage.src = e.target.result;
        photoPreviewImage.classList.remove("d-none");

        // Add click handler for profile photo preview
        photoPreviewImage.style.cursor = "pointer";
        photoPreviewImage.onclick = () => {
          FilePreviewManager.showImageInLightbox(file);
        };
      }
      if (photoPrompt) {
        photoPrompt.classList.add("d-none");
      }
    };
    reader.readAsDataURL(file);
  }
};

// Initialize profile photo handler
const initializeProfilePhoto = () => {
  // 找到我們的元件
  const photoInput = document.getElementById("profile-photo");
  const photoPreviewContainer = document.getElementById("photo-preview");
  const photoPreviewImage = document.getElementById("photo-preview-image");
  const photoPrompt = document.getElementById("photo-prompt");

  // 讓整個預覽區都能點擊，來觸發隱藏的檔案選擇器
  if (photoPreviewContainer) {
    photoPreviewContainer.addEventListener("click", () => {
      photoInput.click();
    });
  }

  // 更新大頭貼處理邏輯來配合草稿系統
  if (photoInput) {
    // 初始化檔案儲存陣列
    photoInput._uploadedFiles = [];

    photoInput.addEventListener("change", (event) => {
      const file = event.target.files[0]; // 取得圖片檔案

      if (file) {
        // 清空舊檔案，只保留新選擇的檔案
        photoInput._uploadedFiles = [file];

        // 建立一個 FileReader 來讀取圖片內容
        const reader = new FileReader();

        // 當檔案讀取完成後...
        reader.onload = (e) => {
          // 1. 將讀到的圖片內容，放進我們準備好的 <img> 標籤裡
          if (photoPreviewImage) {
            photoPreviewImage.src = e.target.result;
          }

          // 2. 執行「蓋掉」的動作：
          //    - 把圖片顯示出來
          if (photoPreviewImage) {
            photoPreviewImage.classList.remove("d-none");

            // Add click handler for profile photo preview
            photoPreviewImage.style.cursor = "pointer";
            photoPreviewImage.onclick = () => {
              FilePreviewManager.showImageInLightbox(file);
            };
          }
          //    - 把原本的圖示和文字藏起來
          if (photoPrompt) {
            photoPrompt.classList.add("d-none");
          }
        };

        // 指示 reader 開始讀取檔案
        reader.readAsDataURL(file);
      }
    });
  }
};

// Export for global access
window.FileUploadManager = FileUploadManager;
window.clearProfilePhoto = clearProfilePhoto;
window.restoreProfilePhoto = restoreProfilePhoto;
window.initializeProfilePhoto = initializeProfilePhoto;