// =========================================================================
// MAIN APPLICATION INITIALIZATION
// =========================================================================

document.addEventListener("DOMContentLoaded", () => {
  console.log('Application initializing...');

  // Initialize file preview manager first
  if (!FilePreviewManager.init()) {
    console.error('Failed to initialize FilePreviewManager');
    return;
  }

  // Initialize profile photo handler
  initializeProfilePhoto();

  // Initialize file upload components
  FileUploadManager.initializeAllUploads();

  // Initialize dynamic form management
  DynamicFormManager.initialize();

  // Initialize navigation system
  NavigationManager.initialize();

  // Initialize draft management system
  DraftManager.initialize();

  // Initialize our new Result Handler
  ResultHandler.init();

  // Initialize form submission handlers
  FormSubmissionHandler.initialize();

  // --- Add new logic for the preview button ---
  const previewBtn = document.getElementById('previewForm');
  if (previewBtn) {
    previewBtn.addEventListener('click', (e) => {
      e.preventDefault(); // Stop default button behavior
      console.log('🔍 Preview button clicked');
      console.log('🔍 ResultHandler exists:', !!window.ResultHandler);
      console.log('🔍 isAiResultReady:', window.ResultHandler?.isAiResultReady);
      console.log('🔍 aiHtmlContent length:', window.ResultHandler?.aiHtmlContent?.length || 0);

      // Check if the AI result is ready
      if (window.ResultHandler && ResultHandler.isAiResultReady) {
        // If yes, show the AI result modal
        console.log('🔍 Calling displayAiResultInModal...');
        ResultHandler.displayAiResultInModal();
      } else {
        // If not, show a message to the user
        console.log('🔍 AI result not ready, showing toast');
        Utils.showToast('AI 成果尚未產生', '請先提交資料並等待 AI 處理完成。', 'info');
      }
    });
    console.log('✅ Preview button event listener attached');
  } else {
    console.warn('⚠️ Preview button not found');
  }

  console.log('Application initialized successfully!');
});