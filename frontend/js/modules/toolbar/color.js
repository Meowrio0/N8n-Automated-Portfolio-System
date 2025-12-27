/**
 * 字體顏色模組
 * 負責處理字體顏色的設定
 */

export const Color = {
  /**
   * 套用字體顏色
   * @param {string} color - 顏色值
   */
  apply: (color) => {
    try {
      // 使用瀏覽器內建的 execCommand，自動處理顏色設定
      document.execCommand('foreColor', false, color);
      console.log(`✅ 套用字體顏色: ${color}`);
    } catch (error) {
      console.error('❌ Failed to apply font color:', error);
    }
  },

  /**
   * 綁定顏色選擇器事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindControls: (ribbon) => {
    // 字體顏色 - 預設色票
    const colorSwatches = ribbon.querySelectorAll('.color-swatch[data-color]');
    colorSwatches.forEach(swatch => {
      // 🔥 防止點擊時失去文字選取範圍
      swatch.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });

      swatch.addEventListener('click', () => {
        const color = swatch.dataset.color;
        Color.apply(color);
      });
    });

    // 字體顏色 - 自訂顏色觸發器
    const customColorTrigger = ribbon.querySelector('.custom-color-trigger');
    const fontColorPicker = ribbon.querySelector('#fontColorPicker');
    if (customColorTrigger && fontColorPicker) {
      // 🔥 防止點擊時失去文字選取範圍
      customColorTrigger.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });

      customColorTrigger.addEventListener('click', () => {
        fontColorPicker.click();
      });
      fontColorPicker.addEventListener('change', (e) => {
        Color.apply(e.target.value);
      });
    }
  }
};
