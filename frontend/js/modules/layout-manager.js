/**
 * LayoutManager - 版型管理器
 * 負責管理資料儲存和版型切換
 * 解決兩個 renderer 共用 window.ResultHandler 的衝突問題
 */
const LayoutManager = {
  // ---------------------------------
  // 狀態屬性
  // ---------------------------------

  /** @type {Object|null} - 暫存 n8n 回傳的資料 */
  currentData: null,

  /** @type {string} - 目前使用的版型 ID */
  currentLayoutId: 'renderer-1',

  /** @type {Object|null} - 目前使用的 renderer 物件 */
  currentRenderer: null,

  /** @type {boolean} - 標記是否已初始化 */
  isInitialized: false,

  /** @type {Object} - 緩存各版型的渲染結果 */
  cachedPages: {
    'renderer-1': null,
    'renderer-2': null
  },

  /** @type {boolean} - 標記數據是否被修改（編輯後） */
  isDataModified: false,

  /** @type {boolean} - 標記是否正在預先渲染 */
  isPreRendering: false,

  // ---------------------------------
  // 兼容性屬性（getter）
  // ---------------------------------

  /**
   * 檢查是否有資料可用（兼容原 ResultHandler.isAiResultReady）
   */
  get isAiResultReady() {
    return !!LayoutManager.currentData;
  },

  /**
   * 取得 portfolioData（兼容原 ResultHandler.portfolioData）
   */
  get portfolioData() {
    return LayoutManager.currentData;
  },

  // ---------------------------------
  // 主要函式
  // ---------------------------------

  /**
   * 初始化 LayoutManager
   */
  init: () => {
    if (LayoutManager.isInitialized) return;

    console.log('🎨 LayoutManager initializing...');

    // 預設使用版型 1（如果已載入）
    if (window.RendererTemplate1) {
      LayoutManager.currentRenderer = window.RendererTemplate1;
      LayoutManager.currentLayoutId = 'renderer-1';
      console.log('✅ Default renderer: Template1');
    } else if (window.RendererTemplate2) {
      LayoutManager.currentRenderer = window.RendererTemplate2;
      LayoutManager.currentLayoutId = 'renderer-2';
      console.log('✅ Default renderer: Template2');
    }

    LayoutManager.isInitialized = true;
    console.log('✅ LayoutManager initialized');
  },

  /**
   * 接收並儲存 n8n 回傳的資料
   * @param {Object} data - JSON 資料
   */
  setResult: (data) => {
    console.log('📥 LayoutManager received data from n8n');

    if (!data) {
      console.warn('⚠️ setResult called with no data');
      return;
    }

    // 1. 備份資料（這樣切換版型時不用重新 fetch）
    LayoutManager.currentData = data;
    LayoutManager.isDataModified = false; // 重置修改標記

    // 2. 確保已初始化
    if (!LayoutManager.isInitialized) {
      LayoutManager.init();
    }

    // 3. 將資料傳遞給所有 renderer（讓他們都準備好數據）
    if (window.RendererTemplate1 && typeof window.RendererTemplate1.setResult === 'function') {
      window.RendererTemplate1.setResult(data);
      console.log('✅ Data passed to RendererTemplate1');
    }

    if (window.RendererTemplate2 && typeof window.RendererTemplate2.setResult === 'function') {
      window.RendererTemplate2.setResult(data);
      console.log('✅ Data passed to RendererTemplate2');
    }

    // 4. 設定當前 renderer
    if (LayoutManager.currentRenderer && typeof LayoutManager.currentRenderer.setResult === 'function') {
      console.log(`✅ Current renderer: ${LayoutManager.currentLayoutId}`);
    } else {
      console.error('❌ Current renderer not available');
    }

    // 5. 🔥 自動預先渲染所有版型（背景執行）
    LayoutManager.preRenderAll();
  },

  /**
   * 🔥 預先渲染所有版型（背景執行）
   */
  preRenderAll: async () => {
    if (LayoutManager.isPreRendering) {
      console.log('⚠️ Already pre-rendering, skipping...');
      return;
    }

    LayoutManager.isPreRendering = true;
    console.log('🚀 ═══════════════════════════════════════════════════════');
    console.log('🚀 PRE-RENDERING ALL TEMPLATES IN BACKGROUND');
    console.log('🚀 ═══════════════════════════════════════════════════════');

    try {
      // 並行渲染兩個版型
      const [pages1, pages2] = await Promise.all([
        window.RendererTemplate1.renderAndPaginate(),
        window.RendererTemplate2.renderAndPaginate()
      ]);

      // 緩存渲染結果
      LayoutManager.cachedPages['renderer-1'] = pages1;
      LayoutManager.cachedPages['renderer-2'] = pages2;

      console.log('✅ Pre-rendering complete!');
      console.log(`   - renderer-1: ${pages1.length} pages cached`);
      console.log(`   - renderer-2: ${pages2.length} pages cached`);
      console.log('🚀 ═══════════════════════════════════════════════════════');
    } catch (error) {
      console.error('❌ Pre-rendering failed:', error);
    } finally {
      LayoutManager.isPreRendering = false;
    }
  },

  /**
   * 🔥 清除緩存（當數據被修改時）
   */
  clearCache: () => {
    console.log('🗑️ Clearing cached pages...');
    LayoutManager.cachedPages['renderer-1'] = null;
    LayoutManager.cachedPages['renderer-2'] = null;
  },

  /**
   * 🔥 更新底層數據（當用戶編輯時）
   * @param {string} sectionKey - 章節 key (例如 'projects')
   * @param {number} itemIndex - 項目索引
   * @param {string} field - 欄位名稱 (例如 'text')
   * @param {*} value - 新值
   */
  updateData: (sectionKey, itemIndex, field, value) => {
    if (!LayoutManager.currentData) {
      console.error('❌ No data to update');
      return;
    }

    console.log(`📝 Updating data: ${sectionKey}[${itemIndex}].${field}`);

    // 🔥 更新當前 renderer 的數據
    if (LayoutManager.currentRenderer && LayoutManager.currentRenderer.portfolioData) {
      const section = LayoutManager.currentRenderer.portfolioData[sectionKey];
      if (section && section[itemIndex]) {
        section[itemIndex][field] = value;
        console.log(`✅ Data updated in current renderer`);
      }
    }

    // 🔥 同步更新所有 renderer 的數據
    if (window.RendererTemplate1 && window.RendererTemplate1.portfolioData) {
      const section = window.RendererTemplate1.portfolioData[sectionKey];
      if (section && section[itemIndex]) {
        section[itemIndex][field] = value;
      }
    }

    if (window.RendererTemplate2 && window.RendererTemplate2.portfolioData) {
      const section = window.RendererTemplate2.portfolioData[sectionKey];
      if (section && section[itemIndex]) {
        section[itemIndex][field] = value;
      }
    }

    // 標記數據已修改
    LayoutManager.isDataModified = true;

    // 清除緩存（因為數據已變，需要重新渲染）
    LayoutManager.clearCache();
  },

  /**
   * 切換版型
   * @param {string} layoutId - 版型 ID ('renderer-1' 或 'renderer-2')
   */
  switchLayout: async (layoutId) => {
    console.log(`🔄 Switching to layout: ${layoutId}`);

    // 檢查是否有資料
    if (!LayoutManager.currentData) {
      console.warn('⚠️ No data available, waiting for n8n response');
      alert('目前沒有資料，請先填寫表單並送出');
      return;
    }

    // 檢查是否切換到相同版型
    if (LayoutManager.currentLayoutId === layoutId) {
      console.log('ℹ️ Already using this layout');
      return;
    }

    // 根據 layoutId 選擇對應的 renderer
    let newRenderer = null;
    if (layoutId === 'renderer-1') {
      if (!window.RendererTemplate1) {
        console.error('❌ RendererTemplate1 not loaded');
        alert('版型一未載入，請重新整理頁面');
        return;
      }
      newRenderer = window.RendererTemplate1;
    } else if (layoutId === 'renderer-2') {
      if (!window.RendererTemplate2) {
        console.error('❌ RendererTemplate2 not loaded');
        alert('版型二未載入，請重新整理頁面');
        return;
      }
      newRenderer = window.RendererTemplate2;
    } else {
      console.error(`❌ Unknown layout ID: ${layoutId}`);
      return;
    }

    // 更新當前 renderer
    LayoutManager.currentRenderer = newRenderer;
    LayoutManager.currentLayoutId = layoutId;

    console.log(`✅ Switched to ${layoutId}`);

    // 🔥 優先使用緩存（如果有且數據未修改）
    if (LayoutManager.cachedPages[layoutId] && !LayoutManager.isDataModified) {
      console.log(`⚡ Using cached pages for ${layoutId}`);
      return LayoutManager.renderCached(layoutId);
    } else {
      console.log(`🔄 Re-rendering ${layoutId} (cache ${LayoutManager.cachedPages[layoutId] ? 'invalid' : 'empty'})`);
      return LayoutManager.render();
    }
  },

  /**
   * 渲染當前版型
   */
  render: async () => {
    if (!LayoutManager.currentRenderer) {
      console.error('❌ No renderer available');
      return;
    }

    if (!LayoutManager.currentData) {
      console.warn('⚠️ No data to render');
      return;
    }

    console.log(`🎨 Rendering with ${LayoutManager.currentLayoutId}`);

    // 將資料傳給 renderer 並顯示
    if (typeof LayoutManager.currentRenderer.setResult === 'function') {
      LayoutManager.currentRenderer.setResult(LayoutManager.currentData);
    }

    // 顯示預覽
    if (typeof LayoutManager.currentRenderer.displayAiResultInModal === 'function') {
      await LayoutManager.currentRenderer.displayAiResultInModal();
    } else if (typeof LayoutManager.currentRenderer.displayPreview === 'function') {
      await LayoutManager.currentRenderer.displayPreview();
    } else {
      console.error('❌ Renderer does not have display method');
    }
  },

  /**
   * 🔥 使用緩存的頁面快速渲染
   * @param {string} layoutId - 版型 ID
   */
  renderCached: async (layoutId) => {
    console.log(`⚡ Rendering cached pages for ${layoutId}`);

    const cachedPages = LayoutManager.cachedPages[layoutId];
    if (!cachedPages) {
      console.error('❌ No cached pages found');
      return LayoutManager.render(); // 降級到正常渲染
    }

    // 取得 Modal 元素
    const modalElement = document.getElementById("previewModal");
    if (!modalElement) {
      console.error("❌ previewModal not found");
      return;
    }

    const modal = new bootstrap.Modal(modalElement);
    const modalBody = document.getElementById("previewContent");
    const modalFooter = modalElement.querySelector(".modal-footer");

    if (!modalBody) {
      console.error("❌ previewContent not found");
      return;
    }

    // 設定 Modal Body 樣式
    modalBody.style.cssText = `
      border: none;
      padding: 0 0 30px 0;
      min-height: 500px;
      max-height: 85vh;
      overflow: auto;
      background: #525659;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
    `;

    // 顯示載入中
    modalBody.innerHTML = '<div class="text-center p-5"><div class="spinner-border" role="status"></div><p class="mt-3 text-white">載入緩存中...</p></div>';
    modal.show();

    // 等待 Modal 動畫
    await new Promise(resolve => setTimeout(resolve, 200));

    // 🔥 直接使用緩存的頁面（克隆以避免 DOM 衝突）
    modalBody.innerHTML = "";
    cachedPages.forEach((page) => {
      const clonedPage = page.cloneNode(true);
      modalBody.appendChild(clonedPage);
    });

    console.log(`✅ Cached ${cachedPages.length} pages displayed`);

    // 🎨 自動顯示工具列
    if (window.PageEditor && typeof window.PageEditor.showToolbarOnly === 'function') {
      setTimeout(() => {
        window.PageEditor.showToolbarOnly(modalBody);
        console.log("🎨 工具列已自動顯示");
      }, 100);
    }

    // 設定 Footer 按鈕
    modalFooter.innerHTML = `
      <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">關閉</button>
      <button type="button" class="btn btn-success" id="downloadPdfBtn">
        <i class="fas fa-file-pdf me-1"></i>下載為 PDF
      </button>
    `;

    // 綁定下載 PDF 按鈕
    const downloadBtn = modalFooter.querySelector("#downloadPdfBtn");
    if (downloadBtn) {
      downloadBtn.addEventListener("click", () => {
        if (window.PDFExporter) {
          window.PDFExporter.exportToPDF(modalBody);
        }
      });
    }
  },

  /**
   * 取得目前的 renderer
   */
  getCurrentRenderer: () => {
    return LayoutManager.currentRenderer;
  },

  /**
   * 取得目前的 layoutId
   */
  getCurrentLayoutId: () => {
    return LayoutManager.currentLayoutId;
  },

  /**
   * 取得暫存的資料
   */
  getData: () => {
    return LayoutManager.currentData;
  },

  /**
   * 顯示 AI 結果 Modal（兼容原 ResultHandler.displayAiResultInModal）
   * 代理到當前 renderer 的顯示方法
   */
  displayAiResultInModal: async () => {
    if (!LayoutManager.currentRenderer) {
      console.error('❌ No renderer available');
      alert('渲染器未初始化，請重新整理頁面');
      return;
    }

    if (!LayoutManager.currentData) {
      console.warn('⚠️ No data to display');
      alert('目前沒有資料可以顯示');
      return;
    }

    console.log(`🎨 Displaying via ${LayoutManager.currentLayoutId}`);

    // 根據當前 renderer 調用對應的顯示方法
    if (typeof LayoutManager.currentRenderer.displayAiResultInModal === 'function') {
      await LayoutManager.currentRenderer.displayAiResultInModal();
    } else if (typeof LayoutManager.currentRenderer.displayPreview === 'function') {
      await LayoutManager.currentRenderer.displayPreview();
    } else {
      console.error('❌ Current renderer does not have a display method');
      alert('當前版型無法顯示預覽');
    }
  }
};

// 🔥 將 LayoutManager 偽裝成 ResultHandler，讓 n8n 的原有呼叫代碼繼續運作
window.ResultHandler = LayoutManager;

// 同時也暴露 LayoutManager 本身，方便其他模組使用
window.LayoutManager = LayoutManager;

// 自動初始化
document.addEventListener('DOMContentLoaded', () => {
  LayoutManager.init();
});

console.log('✅ layout-manager.js loaded');
