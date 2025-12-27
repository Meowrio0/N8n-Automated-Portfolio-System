/**
 * 文字樣式模組
 * 負責處理粗體、斜體、底線等文字樣式
 */

export const Style = {
  /**
   * 切換粗體
   */
  toggleBold: () => {
    try {
      // 使用瀏覽器內建的 execCommand，自動處理樣式切換
      document.execCommand('bold', false, null);
      console.log('✅ 切換粗體');
    } catch (error) {
      console.error('❌ Failed to toggle bold:', error);
    }
  },

  /**
   * 切換斜體
   */
  toggleItalic: () => {
    try {
      // 使用瀏覽器內建的 execCommand，自動處理樣式切換
      document.execCommand('italic', false, null);
      console.log('✅ 切換斜體');
    } catch (error) {
      console.error('❌ Failed to toggle italic:', error);
    }
  },

  /**
   * 切換底線
   */
  toggleUnderline: () => {
    try {
      // 使用瀏覽器內建的 execCommand，自動處理樣式切換
      document.execCommand('underline', false, null);
      console.log('✅ 切換底線');
    } catch (error) {
      console.error('❌ Failed to toggle underline:', error);
    }
  },

  /**
   * 綁定文字樣式控制器事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindControls: (ribbon) => {
    // 粗體按鈕
    const boldBtn = ribbon.querySelector('#toggleBold');
    if (boldBtn) {
      boldBtn.addEventListener('click', () => {
        Style.toggleBold();
        boldBtn.classList.toggle('active');
      });
    }

    // 斜體按鈕
    const italicBtn = ribbon.querySelector('#toggleItalic');
    if (italicBtn) {
      italicBtn.addEventListener('click', () => {
        Style.toggleItalic();
        italicBtn.classList.toggle('active');
      });
    }

    // 底線按鈕
    const underlineBtn = ribbon.querySelector('#toggleUnderline');
    if (underlineBtn) {
      underlineBtn.addEventListener('click', () => {
        Style.toggleUnderline();
        underlineBtn.classList.toggle('active');
      });
    }
  }
};
