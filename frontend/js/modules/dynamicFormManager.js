// =========================================================================
// DYNAMIC FORM MANAGEMENT SYSTEM
// =========================================================================

const DynamicFormManager = {
  /**
   * Updates the numbering and naming of form items in a dynamic list
   * @param {string} listId The ID of the list container
   * @param {string} itemSelector The selector for items within the list
   * @param {string} titlePrefix The prefix for the item title (e.g., "小論文", "榮譽獎項")
   */
  updateItemNumbering: (listId, itemSelector, titlePrefix) => {
    const listElement = document.getElementById(listId);
    if (!listElement) return;

    const items = listElement.querySelectorAll(itemSelector);
    items.forEach((item, index) => {
      const itemNumber = index + 1;

      // Update item index
      item.setAttribute('data-item-index', index);

      // Update title
      const titleElement = item.querySelector('.item-title, h6');
      if (titleElement) {
        titleElement.innerHTML = `${itemNumber}. ${titlePrefix}`;
      }

      // Update form field names
      const inputs = item.querySelectorAll('input, textarea, select');
      inputs.forEach(input => {
        const name = input.getAttribute('name');
        if (name) {
          // Replace the index in the name attribute (e.g., projects[0] -> projects[1])
          const newName = name.replace(/\[\d+\]/, `[${index}]`);
          input.setAttribute('name', newName);
        }

        // Update file input IDs and corresponding labels
        if (input.type === 'file') {
          const currentId = input.getAttribute('id');
          if (currentId) {
            const newId = currentId.replace(/-\d+$/, `-${index}`);
            input.setAttribute('id', newId);

            // Update corresponding label
            const label = item.querySelector(`label[for="${currentId}"]`);
            if (label) {
              label.setAttribute('for', newId);
            }
          }
        }
      });

      // Update preview container IDs
      const previewContainer = item.querySelector('.image-preview-container');
      if (previewContainer) {
        const currentId = previewContainer.getAttribute('id');
        if (currentId) {
          const newId = currentId.replace(/-\d+$/, `-${index}`);
          previewContainer.setAttribute('id', newId);
        } else {
          // Generate new ID based on list type and index
          const baseId = listId.replace('List', '').toLowerCase();
          previewContainer.setAttribute('id', `${baseId}-preview-container-${index}`);
        }
      }

      // Show/hide remove button
      const removeBtn = item.querySelector('.btn-remove-item');
      if (removeBtn) {
        if (items.length > 1) {
          removeBtn.style.display = 'block';
        } else {
          removeBtn.style.display = 'none';
        }
      }
    });
  },

  /**
   * Clones a form item and adds it to the list
   * @param {string} listId The ID of the list container
   * @param {string} itemSelector The selector for items within the list
   * @param {string} titlePrefix The prefix for the item title
   */
  addFormItem: (listId, itemSelector, titlePrefix) => {
    const listElement = document.getElementById(listId);
    if (!listElement) return;

    const template = listElement.querySelector(itemSelector);
    if (!template) return;

    // Clone the template
    const newItem = template.cloneNode(true);

    // Clear all input values and reset initialization flags
    const inputs = newItem.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
      if (input.type === 'file') {
        input.value = '';
        input.removeAttribute('data-upload-initialized'); // Reset initialization flag
        input._uploadedFiles = []; // Clear the files array
      } else if (input.type === 'checkbox' || input.type === 'radio') {
        input.checked = false;
      } else {
        input.value = '';
      }
    });

    // Clear preview containers
    const previewContainers = newItem.querySelectorAll('.image-preview-container');
    previewContainers.forEach(container => {
      container.innerHTML = '';
    });

    // Add entering animation class
    newItem.classList.add('form-item-entering');

    // Add the new item to the list
    listElement.appendChild(newItem);

    // Trigger fade-in animation
    requestAnimationFrame(() => {
      newItem.classList.remove('form-item-entering');
      newItem.classList.add('form-item-entered');
    });

    // Update numbering for all items (this will also update IDs)
    DynamicFormManager.updateItemNumbering(listId, itemSelector, titlePrefix);

    // The MutationObserver from setupDynamicUploads will automatically initialize file uploads
  },

  /**
   * Removes a form item from the list with animation
   * @param {HTMLElement} item The item to remove
   * @param {string} listId The ID of the list container
   * @param {string} itemSelector The selector for items within the list
   * @param {string} titlePrefix The prefix for the item title
   */
  removeFormItem: (item, listId, itemSelector, titlePrefix) => {
    const listElement = document.getElementById(listId);
    if (!listElement) return;

    const items = listElement.querySelectorAll(itemSelector);

    // Don't remove if it's the only item
    if (items.length <= 1) return;

    // Add removing animation class
    item.classList.add('form-item-removing');

    // Wait for animation to complete, then remove the item
    setTimeout(() => {
      // Remove the item from DOM
      item.remove();

      // Update numbering for remaining items
      DynamicFormManager.updateItemNumbering(listId, itemSelector, titlePrefix);
    }, 300); // Match the CSS transition duration
  },

  // Define the form sections with their configurations
  formSections: [
    { listId: 'projectsList', itemSelector: '.project-item', titlePrefix: '創作成果' },
    { listId: 'essaysList', itemSelector: '.essay-item', titlePrefix: '小論文' },
    { listId: 'awardsList', itemSelector: '.award-item', titlePrefix: '榮譽獎項' },
    { listId: 'activitiesList', itemSelector: '.activity-item', titlePrefix: '參與式學習' },
    { listId: 'certificationsList', itemSelector: '.certification-item', titlePrefix: '能力認證' },
    { listId: 'experiencesList', itemSelector: '.experience-item', titlePrefix: '個人經歷' }
  ],

  /**
   * Initialize all dynamic form functionality
   */
  initialize: () => {
    // Initialize numbering for existing items
    DynamicFormManager.formSections.forEach(section => {
      DynamicFormManager.updateItemNumbering(section.listId, section.itemSelector, section.titlePrefix);
    });

    // Add event listeners for "Add" buttons
    document.querySelectorAll('.btn-add-item').forEach(button => {
      button.addEventListener('click', () => {
        const targetList = button.getAttribute('data-target');
        const section = DynamicFormManager.formSections.find(s => s.listId === targetList);

        if (section) {
          DynamicFormManager.addFormItem(section.listId, section.itemSelector, section.titlePrefix);
        }
      });
    });

    // Add event listeners for "Remove" buttons (using event delegation)
    document.addEventListener('click', (e) => {
      if (e.target.closest('.btn-remove-item')) {
        const removeBtn = e.target.closest('.btn-remove-item');
        const item = removeBtn.closest('.project-item, .essay-item, .award-item, .activity-item, .certification-item, .experience-item');

        if (item) {
          // Find which section this item belongs to
          const listElement = item.closest('.dynamic-list');
          if (listElement) {
            const listId = listElement.getAttribute('id');
            const section = DynamicFormManager.formSections.find(s => s.listId === listId);

            if (section) {
              DynamicFormManager.removeFormItem(item, section.listId, section.itemSelector, section.titlePrefix);
            }
          }
        }
      }
    });
  }
};

// Export for global access
window.DynamicFormManager = DynamicFormManager;