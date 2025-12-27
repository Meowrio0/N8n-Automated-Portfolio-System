/**
 * 編輯器核心模組
 * 負責管理可編輯元素和選擇狀態
 */

export const Editor = {
  // 當前選中的元素
  selectedElement: null,

  /**
   * 讓所有文字區塊可以直接編輯
   * @param {HTMLElement} container - 容器
   */
  makeTextBlocksEditable: (container) => {
    // 找到所有可編輯的文字區塊（段落、標題等）
    const editableSelectors = 'p, h1, h2, h3, h4, h5, h6, td, th, li, span';
    const editableElements = container.querySelectorAll(editableSelectors);

    editableElements.forEach(element => {
      // 跳過已經是 contenteditable 的元素
      if (element.getAttribute('contenteditable') === 'true') return;

      // 設定為可編輯
      element.setAttribute('contenteditable', 'true');
      element.style.cursor = 'text';

      // 點擊時自動選取並記錄為 selectedElement
      element.addEventListener('click', (e) => {
        e.stopPropagation();
        Editor.selectedElement = element;
        console.log('✅ Element selected for editing:', element.tagName);
      });

      // 監聽內容變化，同步到底層數據
      element.addEventListener('input', (e) => {
        console.log('📝 Content changed:', element.textContent);
        // TODO: 如果需要同步到 LayoutManager，可以在這裡調用
      });
    });

    console.log(`✅ Made ${editableElements.length} elements editable`);
  },

  /**
   * 清除選擇框
   * @param {HTMLElement} container - 容器
   */
  clearSelection: (container) => {
    container.querySelectorAll('.selection-box').forEach(box => box.remove());
    container.querySelectorAll('.selected-element').forEach(el => {
      el.classList.remove('selected-element');
    });
  }
};
