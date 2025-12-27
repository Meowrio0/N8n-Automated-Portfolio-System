// =========================================================================
// FILE PREVIEW AND MEMORY MANAGEMENT SYSTEM
// =========================================================================

// Global file preview management system
const FilePreviewManager = {
  currentImageUrl: null,
  lightboxModal: null,
  lightboxImage: null,

  init() {
    const lightboxModalEl = document.getElementById("image-lightbox");
    if (!lightboxModalEl) {
      console.error("Lightbox modal element not found!");
      return false;
    }

    this.lightboxModal = new bootstrap.Modal(lightboxModalEl);
    this.lightboxImage = document.getElementById("lightbox-image");

    // Add event listener to clean up when modal is hidden
    lightboxModalEl.addEventListener('hidden.bs.modal', () => {
      this.cleanupCurrentUrl();
    });

    return true;
  },

  showImageInLightbox(file) {
    // Clean up previous URL
    this.cleanupCurrentUrl();

    // Create new URL
    this.currentImageUrl = URL.createObjectURL(file);

    if (this.lightboxImage) {
      this.lightboxImage.src = this.currentImageUrl;
      this.lightboxModal.show();
    }
  },

  openPdfInNewTab(file) {
    const url = URL.createObjectURL(file);
    const newWindow = window.open(url, "_blank");

    // Clean up URL after a delay to ensure the browser has loaded it
    if (newWindow) {
      newWindow.addEventListener('load', () => {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      // Fallback cleanup in case load event doesn't fire
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } else {
      // If popup was blocked, cleanup immediately
      URL.revokeObjectURL(url);
    }
  },

  cleanupCurrentUrl() {
    if (this.currentImageUrl) {
      URL.revokeObjectURL(this.currentImageUrl);
      this.currentImageUrl = null;
    }
  }
};

// Global function to render previews for a specific input
const renderPreviewsForInput = (fileInput, container) => {
  if (!fileInput._uploadedFiles || !container) return;

  container.innerHTML = ""; // Clear previous previews

  fileInput._uploadedFiles.forEach((file, index) => {
    const wrapper = document.createElement("div");
    wrapper.style.cssText = `
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        margin: 4px;
    `;

    const previewItem = document.createElement("div");
    previewItem.className = "preview-item";
    previewItem.style.cssText = `
      position: relative;
      width: 100px;
      height: 100px;
      border: 1px solid #ddd;
      border-radius: 8px;
      overflow: hidden;
      background-color: #f8f9fa;
    `;

    const removeBtn = document.createElement("button");
    removeBtn.innerHTML = "&times;";
    removeBtn.className = "btn btn-light btn-sm rounded-circle";
    removeBtn.style.cssText = `
      position: absolute;
      top: 4px;
      right: 4px;
      width: 24px;
      height: 24px;
      font-size: 14px;
      font-weight: bold;
      line-height: 1;
      text-align: center;
      padding: 0;
      z-index: 10;
      border: 1px solid #ccc;
      color: #333;
      background-color: #fff;
    `;
    removeBtn.onclick = (e) => {
      e.stopPropagation();
      // Find the actual file and remove it safely
      const fileToRemove = file;
      const fileIndex = fileInput._uploadedFiles.findIndex(f => f === fileToRemove);
      if (fileIndex > -1) {
        fileInput._uploadedFiles.splice(fileIndex, 1);
        renderPreviewsForInput(fileInput, container);
      }
    };

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = document.createElement("img");
        img.src = e.target.result;
        img.style.cssText = `
          width: 100%;
          height: 100%;
          object-fit: cover;
        `;
        previewItem.appendChild(img);
      };
      reader.readAsDataURL(file);

      // Add click handler for image preview
      previewItem.addEventListener("click", () => {
        FilePreviewManager.showImageInLightbox(file);
      });
      previewItem.style.cursor = "pointer";
    } else if (file.type === "application/pdf") {
      const pdfIcon = document.createElement("div");
      pdfIcon.innerHTML = `
        <i class="fas fa-file-pdf" style="font-size: 2rem; color: #dc3545;"></i>
      `;
      pdfIcon.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 70%;
      `;
      previewItem.appendChild(pdfIcon);

      // Add click handler for PDF preview
      previewItem.addEventListener("click", () => {
        FilePreviewManager.openPdfInNewTab(file);
      });
      previewItem.style.cursor = "pointer";
    } else {
      const fileIcon = document.createElement("div");
      fileIcon.innerHTML = `
        <i class="fas fa-file" style="font-size: 2rem; color: #6c757d;"></i>
      `;
      fileIcon.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 70%;
      `;
      previewItem.appendChild(fileIcon);
    }

    previewItem.appendChild(removeBtn);

    const fileName = document.createElement("div");
    fileName.textContent = file.name.length > 15 ? file.name.substring(0, 12) + "..." : file.name;
    fileName.style.cssText = `
      font-size: 10px;
      text-align: center;
      margin-top: 4px;
      word-break: break-word;
      color: #6c757d;
    `;

    wrapper.appendChild(previewItem);
    wrapper.appendChild(fileName);
    container.appendChild(wrapper);
  });
};

// Export for global access
window.FilePreviewManager = FilePreviewManager;
window.renderPreviewsForInput = renderPreviewsForInput;