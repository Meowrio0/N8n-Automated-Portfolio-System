// =========================================================================
// FORM SUBMISSION HANDLER
// =========================================================================

const FormSubmissionHandler = {
  isSubmitting: false, // 防重複提交標記
  initialized: false, // 防重複初始化標記

  /**
   * Initialize form submission handlers
   */
  initialize: () => {
    console.log('Setting up form submission handlers...');

    // 防止重複初始化
    if (FormSubmissionHandler.initialized) {
      console.log('FormSubmissionHandler already initialized, skipping...');
      return;
    }
    FormSubmissionHandler.initialized = true;

    // Handle main form submission
    const submitButton = document.getElementById('submitButton');
    console.log('Submit button found:', submitButton);

    const handleSubmission = async (e, source) => {
      console.log(`${source} triggered!`);
      e.preventDefault(); // Prevent default form submission

      // 防重複提交檢查
      if (FormSubmissionHandler.isSubmitting) {
        console.log('Submission already in progress, ignoring duplicate');
        return;
      }

      FormSubmissionHandler.isSubmitting = true;

      try {
        console.log('Calling exportToN8N...');
        await N8nIntegration.exportToN8N();
      } catch (error) {
        console.error('Form submission failed:', error);
        // Error is already shown by exportToN8N function
      } finally {
        FormSubmissionHandler.isSubmitting = false;
      }
    };

    if (submitButton) {
      submitButton.addEventListener('click', (e) => handleSubmission(e, 'Submit button click'));
      console.log('Submit button event listener added');
    } else {
      console.error('Submit button not found!');
    }

    // IMPORTANT: Also prevent form's default submit behavior
    const form = document.getElementById('portfolio-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        console.log('Form submit event prevented');
        // Form submission is handled by button click handler
      });
      console.log('Form submit event listener added');
    } else {
      console.error('Portfolio form not found!');
    }

    // Handle preview modal submit button
    const submitFromPreviewBtn = document.getElementById('submitFromPreview');
    if (submitFromPreviewBtn) {
      submitFromPreviewBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        console.log('Preview submit button clicked!');

        // 防重複提交檢查
        if (FormSubmissionHandler.isSubmitting) {
          console.log('Submission already in progress, ignoring preview submit');
          return;
        }

        FormSubmissionHandler.isSubmitting = true;

        try {
          // Close preview modal first
          const previewModal = document.getElementById('previewModal');
          if (previewModal) {
            const modal = bootstrap.Modal.getInstance(previewModal);
            if (modal) modal.hide();
          }

          // Then submit
          await N8nIntegration.exportToN8N();
        } catch (error) {
          console.error('Preview submit failed:', error);
        } finally {
          FormSubmissionHandler.isSubmitting = false;
        }
      });
      console.log('Preview submit button event listener added');
    }

    // Test function to manually trigger export (for debugging)
    window.testSubmit = async () => {
      console.log('Manual test submit triggered');

      // 防重複提交檢查
      if (FormSubmissionHandler.isSubmitting) {
        console.log('Submission already in progress, ignoring test submit');
        return;
      }

      FormSubmissionHandler.isSubmitting = true;

      try {
        await N8nIntegration.exportToN8N();
      } catch (error) {
        console.error('Test submit failed:', error);
      } finally {
        FormSubmissionHandler.isSubmitting = false;
      }
    };
  }
};

// Export for global access
window.FormSubmissionHandler = FormSubmissionHandler;