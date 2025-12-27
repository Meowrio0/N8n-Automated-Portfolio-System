/**
 * 字體大小模組
 * 負責處理字體大小的調整
 */

export const FontSize = {
  /**
   * 套用字體大小
   * @param {string} fontSize - 字體大小
   */
  apply: (fontSize) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      console.warn('⚠️ 請先選取要修改的文字');
      return;
    }

    try {
      const range = selection.getRangeAt(0);

      // 直接包裝選取的內容
      const span = document.createElement('span');
      span.style.fontSize = fontSize;
      span.appendChild(range.extractContents());
      range.insertNode(span);

      // 重新選中文字
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(newRange);

      console.log(`✅ 套用字體大小: ${fontSize}`);
    } catch (error) {
      console.error('❌ Failed to apply font size:', error);
    }
  },

  /**
   * 增加字體大小
   * @param {HTMLSelectElement} fontSizeSelect - 字體大小選擇器
   */
  increase: (fontSizeSelect) => {
    const currentIndex = fontSizeSelect.selectedIndex;
    if (currentIndex < fontSizeSelect.options.length - 1) {
      fontSizeSelect.selectedIndex = currentIndex + 1;
      FontSize.apply(fontSizeSelect.value);
    }
  },

  /**
   * 減少字體大小
   * @param {HTMLSelectElement} fontSizeSelect - 字體大小選擇器
   */
  decrease: (fontSizeSelect) => {
    const currentIndex = fontSizeSelect.selectedIndex;
    if (currentIndex > 0) {
      fontSizeSelect.selectedIndex = currentIndex - 1;
      FontSize.apply(fontSizeSelect.value);
    }
  },

  /**
   * 綁定字體大小控制器事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindControls: (ribbon) => {
    // 字體大小選擇
    const fontSizeSelect = ribbon.querySelector('#fontSizeSelect');
    if (fontSizeSelect) {
      fontSizeSelect.addEventListener('change', (e) => {
        FontSize.apply(e.target.value);
      });
    }

    // 增加字體大小按鈕
    const increaseFontSizeBtn = ribbon.querySelector('#increaseFontSize');
    if (increaseFontSizeBtn) {
      increaseFontSizeBtn.addEventListener('click', () => {
        FontSize.increase(fontSizeSelect);
      });
    }

    // 減少字體大小按鈕
    const decreaseFontSizeBtn = ribbon.querySelector('#decreaseFontSize');
    if (decreaseFontSizeBtn) {
      decreaseFontSizeBtn.addEventListener('click', () => {
        FontSize.decrease(fontSizeSelect);
      });
    }
  }
};
