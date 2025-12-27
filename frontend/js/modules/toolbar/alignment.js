/**
 * 文字對齊模組
 * 負責處理文字的靠左、置中、靠右對齊
 */

export const Alignment = {
  // 當前選中的元素（由外部設定）
  selectedElement: null,

  /**
   * 套用文字對齊
   * @param {string} align - 對齊方式 (left, center, right)
   */
  apply: (align) => {
    // 文字對齊通常是針對段落/區塊，所以直接套用到 selectedElement
    if (!Alignment.selectedElement) {
      // 嘗試找到當前游標所在的段落
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const container = range.commonAncestorContainer;
        const paragraph = container.nodeType === 3
          ? container.parentElement.closest('p, h1, h2, h3, h4, h5, h6, div, td, th')
          : container.closest('p, h1, h2, h3, h4, h5, h6, div, td, th');

        if (paragraph) {
          paragraph.style.textAlign = align;
          console.log(`✅ 套用文字對齊到段落: ${align}`);
          return;
        }
      }

      alert('請先點擊要編輯的文字區塊');
      return;
    }

    Alignment.selectedElement.style.textAlign = align;
    console.log(`✅ 套用文字對齊: ${align}`);
  },

  /**
   * 更新對齊按鈕的狀態
   * @param {HTMLElement} ribbon - Ribbon 容器
   * @param {string} activeAlign - 啟用的對齊方式
   */
  updateButtons: (ribbon, activeAlign) => {
    ribbon.querySelectorAll('#alignLeft, #alignCenter, #alignRight').forEach(btn => {
      btn.classList.remove('active');
    });

    const activeBtn = ribbon.querySelector(`#align${activeAlign.charAt(0).toUpperCase() + activeAlign.slice(1)}`);
    if (activeBtn) {
      activeBtn.classList.add('active');
    }
  },

  /**
   * 綁定對齊控制器事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindControls: (ribbon) => {
    // 文字對齊 - 靠左
    const alignLeftBtn = ribbon.querySelector('#alignLeft');
    if (alignLeftBtn) {
      alignLeftBtn.addEventListener('click', () => {
        Alignment.apply('left');
        Alignment.updateButtons(ribbon, 'left');
      });
    }

    // 文字對齊 - 置中
    const alignCenterBtn = ribbon.querySelector('#alignCenter');
    if (alignCenterBtn) {
      alignCenterBtn.addEventListener('click', () => {
        Alignment.apply('center');
        Alignment.updateButtons(ribbon, 'center');
      });
    }

    // 文字對齊 - 靠右
    const alignRightBtn = ribbon.querySelector('#alignRight');
    if (alignRightBtn) {
      alignRightBtn.addEventListener('click', () => {
        Alignment.apply('right');
        Alignment.updateButtons(ribbon, 'right');
      });
    }
  }
};
