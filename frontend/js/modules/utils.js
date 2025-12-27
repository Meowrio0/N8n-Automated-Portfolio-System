// =========================================================================
// UTILITY FUNCTIONS
// =========================================================================

const Utils = {
  /**
   * Compress image file if it's too large
   */
  compressImage: (file, maxWidth = 1200, quality = 0.8) => {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve(file); // Not an image, return as-is
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          // Create new file with compressed data
          const compressedFile = new File([blob], file.name, {
            type: file.type,
            lastModified: file.lastModified
          });
          resolve(compressedFile);
        }, file.type, quality);
      };

      img.src = URL.createObjectURL(file);
    });
  },

  /**
   * Convert File to storable format (Base64) with size optimization
   */
  fileToStorableFormat: async (file) => {
    return new Promise(async (resolve, reject) => {
      try {
        // Compress images if they're too large
        let processedFile = file;
        if (file.type.startsWith('image/') && file.size > 2 * 1024 * 1024) { // 2MB threshold
          console.log(`Compressing large image: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
          processedFile = await Utils.compressImage(file);
          console.log(`Compressed to: ${(processedFile.size / 1024 / 1024).toFixed(2)} MB`);
        }

        const reader = new FileReader();

        reader.onload = (e) => {
          const sizeInMB = e.target.result.length / 1024 / 1024;
          if (sizeInMB > 5) {
            console.log(`Large file ${processedFile.name}: ${sizeInMB.toFixed(2)} MB`);
          }

          resolve({
            name: processedFile.name,
            type: processedFile.type,
            size: processedFile.size,
            originalSize: file.size,
            lastModified: processedFile.lastModified,
            data: e.target.result, // Base64 data URL
            compressed: processedFile !== file
          });
        };

        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(processedFile);
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Shows a Bootstrap toast notification.
   * @param {string} title - The title of the toast.
   * @param {string} message - The body message of the toast.
   * @param {string} type - The type of toast (info, success, warning, danger).
   */
  showToast: (title, message, type = 'info') => {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        console.error('Toast container not found!');
        return;
    }

    const toastId = 'toast-' + Date.now();
    const toastIcon = {
        info: 'fa-info-circle',
        success: 'fa-check-circle',
        warning: 'fa-exclamation-triangle',
        danger: 'fa-exclamation-circle'
    };
    const toastHeaderClass = {
        info: 'text-dark',
        success: 'text-white bg-success',
        warning: 'text-dark bg-warning',
        danger: 'text-white bg-danger'
    };

    const toastHtml = `
        <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="5000">
            <div class="toast-header ${toastHeaderClass[type] || 'text-dark'}">
                <i class="fas ${toastIcon[type] || 'fa-info-circle'} me-2"></i>
                <strong class="me-auto">${title}</strong>
                <small>現在</small>
                <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
  },

  // Deprecated: Use showToast instead
  showSuccessMessage: (message) => {
    Utils.showToast('成功', message, 'success');
  },

  // Deprecated: Use showToast instead
  showErrorMessage: (message) => {
    Utils.showToast('錯誤', message, 'danger');
  }
};

// Export for global access
window.Utils = Utils;