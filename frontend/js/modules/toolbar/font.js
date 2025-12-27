/**
 * 字體選擇模組
 * 負責處理字體的選擇與套用
 */

export const Font = {
  /**
   * 套用字體
   * @param {string} fontFamily - 字體名稱
   */
  apply: (fontFamily) => {
    try {
      // 使用瀏覽器內建的 execCommand
      document.execCommand('fontName', false, fontFamily);
      console.log(`✅ 套用字體: ${fontFamily}`);
    } catch (error) {
      console.error('❌ Failed to apply font family:', error);
    }
  },

  /**
   * 綁定字體選擇器事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindControls: (ribbon) => {
    const fontFamilySelect = ribbon.querySelector('#fontFamilySelect');
    if (fontFamilySelect) {
      fontFamilySelect.addEventListener('change', (e) => {
        Font.apply(e.target.value);
      });
    }
  }
};
