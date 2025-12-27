/**
 * 版型切換模組
 * 負責處理不同版型之間的切換
 */

export const Template = {
  /**
   * 切換版型（使用 LayoutManager）
   * @param {string} templateName - 版型名稱 (renderer-1 或 renderer-2)
   * @param {HTMLElement} container - 容器
   */
  switch: async (templateName, container) => {
    console.log(`🎨 正在切換版型: ${templateName}`);

    // 使用 LayoutManager 進行版型切換
    if (!window.LayoutManager) {
      alert('LayoutManager 未載入，請重新整理頁面');
      console.error('❌ LayoutManager not found');
      return;
    }

    // 確認數據存在
    if (!window.LayoutManager.getData()) {
      alert('無法切換版型：數據未載入');
      return;
    }

    // 顯示載入提示
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'template-loading-overlay';
    loadingMsg.innerHTML = `
      <div class="loading-content">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">載入中...</span>
        </div>
        <p class="mt-3">正在切換版型...</p>
      </div>
    `;
    container.appendChild(loadingMsg);

    try {
      // 移除工具列
      const ribbon = container.querySelector('.ribbon-container');
      if (ribbon) ribbon.remove();

      // 關閉當前 Modal
      const previewModal = document.getElementById('previewModal');
      const resultPreviewModal = document.getElementById('resultPreviewModal');

      let modalInstance = null;
      if (previewModal) {
        modalInstance = bootstrap.Modal.getInstance(previewModal);
      } else if (resultPreviewModal) {
        modalInstance = bootstrap.Modal.getInstance(resultPreviewModal);
      }

      if (modalInstance) {
        modalInstance.hide();
      }

      // 等待 modal 關閉動畫完成
      await new Promise(resolve => setTimeout(resolve, 400));

      // 使用 LayoutManager 切換版型並重新渲染
      await window.LayoutManager.switchLayout(templateName);

      console.log(`✅ 版型已切換至: ${templateName}`);
    } catch (error) {
      console.error('❌ 版型切換失敗:', error);
      alert(`版型切換失敗: ${error.message}`);
    } finally {
      // 移除載入提示
      if (loadingMsg.parentNode) {
        loadingMsg.remove();
      }
    }
  },

  /**
   * 綁定版型切換事件
   * @param {HTMLElement} ribbon - Ribbon 容器
   * @param {HTMLElement} container - 主容器
   */
  bindControls: (ribbon, container) => {
    // 綁定版型切換事件
    ribbon.querySelectorAll('.template-card').forEach(card => {
      card.addEventListener('click', () => {
        const templateName = card.dataset.template;
        Template.switch(templateName, container);
      });
    });
  }
};
