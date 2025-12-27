/**
 * 簡化版交互系統 - Canva 風格
 *
 * 核心原則：
 * 1. 只處理 .page-content 內的元素（sidebar 不參與）
 * 2. 點擊即選中（沒有複雜的狀態檢查）
 * 3. 拖拽簡單直接（沒有閾值，沒有複雜狀態機）
 * 4. 完整的邊界限制（防止元素消失）
 */

export const SimpleInteractions = {
  // ===== 狀態管理 =====
  currentTool: 'select',
  selectedElement: null,
  currentZIndex: 100,

  // 拖拽狀態
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  elementStartX: 0,
  elementStartY: 0,

  // 調整大小狀態
  isResizing: false,
  resizeHandle: null,
  resizeStartX: 0,
  resizeStartY: 0,
  resizeStartWidth: 0,
  resizeStartHeight: 0,
  resizeStartLeft: 0,
  resizeStartTop: 0,

  // 歷史記錄（Undo/Redo）
  history: [],
  historyIndex: -1,
  maxHistorySize: 50,

  // ===== 初始化 =====
  /**
   * 啟用頁面交互
   * @param {HTMLElement} pageContent - 頁面內容容器（僅 .page-content）
   */
  enablePageInteraction: (pageContent) => {
    if (!pageContent.classList.contains('page-content')) {
      console.warn('⚠️ 只能在 .page-content 上啟用交互');
      return;
    }

    console.log('🎨 啟用簡化版交互系統（僅主內容區）');

    // === 點擊選擇 ===
    pageContent.addEventListener('click', (e) => {
      if (SimpleInteractions.currentTool !== 'select') return;
      SimpleInteractions.handleClick(e, pageContent);
    });

    // === 雙擊編輯 ===
    pageContent.addEventListener('dblclick', (e) => {
      if (SimpleInteractions.currentTool !== 'select') return;
      SimpleInteractions.handleDoubleClick(e);
    });

    // === 拖拽事件（document 級別） ===
    document.addEventListener('mousedown', SimpleInteractions.handleMouseDown);
    document.addEventListener('mousemove', SimpleInteractions.handleMouseMove);
    document.addEventListener('mouseup', SimpleInteractions.handleMouseUp);

    // === 鍵盤事件 ===
    document.addEventListener('keydown', SimpleInteractions.handleKeyDown);

    console.log('✅ 交互系統已啟用');
  },

  // ===== 點擊處理 =====
  /**
   * 處理點擊事件
   */
  handleClick: (e, pageContent) => {
    const target = e.target;

    // 忽略工具欄和調整手柄的點擊
    if (target.closest('.selection-toolbar') || target.closest('.resize-handle')) {
      return;
    }

    // 忽略選擇框本身
    if (target.classList.contains('selection-box')) {
      return;
    }

    // 🔥 檢查是否點擊了可選擇的元素（包含所有文字和圖片元素）
    const clickedElement = target.closest('.editable-element, .draggable-element, .text-block, img, h1, h2, h3, h4, h5, h6, p, span, a, div[contenteditable="true"]');

    if (clickedElement && pageContent.contains(clickedElement)) {
      // 選中元素
      SimpleInteractions.selectElement(clickedElement, pageContent);
    } else {
      // 點擊空白處，取消選擇
      SimpleInteractions.deselectElement();
    }
  },

  /**
   * 處理雙擊事件（進入編輯模式）
   */
  handleDoubleClick: (e) => {
    const target = e.target;
    // 🔥 查找所有可編輯的文字元素
    const textElement = target.closest('.editable-element, .text-block, h1, h2, h3, h4, h5, h6, p, span, a, div[contenteditable="true"]');

    if (textElement && SimpleInteractions.selectedElement === textElement) {
      // 進入編輯模式
      textElement.setAttribute('data-editing', 'true');
      textElement.focus();
      console.log('✏️ 進入編輯模式');
    }
  },

  // ===== 選擇/取消選擇 =====
  /**
   * 選擇元素
   */
  selectElement: (element, container) => {
    // 如果已經選中，直接返回
    if (SimpleInteractions.selectedElement === element) {
      return;
    }

    // 取消之前的選擇
    SimpleInteractions.deselectElement();

    // 選中新元素
    SimpleInteractions.selectedElement = element;
    element.classList.add('selected-element');

    // 添加選擇框
    const selectionBox = document.createElement('div');
    selectionBox.className = 'selection-box';
    selectionBox.innerHTML = `
      <div class="selection-toolbar">
        <button class="selection-btn selection-btn-delete" title="刪除 (Delete)" style="background: #ff4444; color: white;">
          <i class="fas fa-trash"></i>
        </button>
      </div>
      <div class="resize-handles">
        <div class="resize-handle handle-nw"></div>
        <div class="resize-handle handle-ne"></div>
        <div class="resize-handle handle-sw"></div>
        <div class="resize-handle handle-se"></div>
      </div>
    `;

    element.appendChild(selectionBox);

    // 綁定刪除按鈕
    const deleteBtn = selectionBox.querySelector('.selection-btn-delete');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      SimpleInteractions.deleteElement(element);
    });

    // 綁定調整大小
    SimpleInteractions.bindResizeHandles(element, container);

    console.log('✅ 選中元素', element);
  },

  /**
   * 取消選擇
   */
  deselectElement: () => {
    if (SimpleInteractions.selectedElement) {
      const element = SimpleInteractions.selectedElement;
      element.classList.remove('selected-element');

      // 移除選擇框
      const selectionBox = element.querySelector('.selection-box');
      if (selectionBox) {
        selectionBox.remove();
      }

      // 退出編輯模式
      element.removeAttribute('data-editing');
      element.blur();

      SimpleInteractions.selectedElement = null;
      console.log('❌ 取消選擇');
    }
  },

  // ===== 拖拽處理 =====
  /**
   * mousedown - 準備拖拽
   */
  handleMouseDown: (e) => {
    // 只在 select 工具模式下工作
    if (SimpleInteractions.currentTool !== 'select') return;

    // 檢查是否點擊了調整手柄
    const resizeHandle = e.target.closest('.resize-handle');
    if (resizeHandle && SimpleInteractions.selectedElement) {
      SimpleInteractions.startResize(e, resizeHandle);
      return;
    }

    // 🔥 檢查是否點擊了選中的元素（準備拖拽）
    const clickedElement = e.target.closest('.editable-element, .draggable-element, .text-block, img, h1, h2, h3, h4, h5, h6, p, span, a, div[contenteditable="true"]');

    if (clickedElement === SimpleInteractions.selectedElement) {
      // 忽略工具欄按鈕
      if (e.target.closest('.selection-toolbar')) {
        return;
      }

      // 如果在編輯模式，不拖拽
      if (clickedElement.getAttribute('data-editing') === 'true') {
        return;
      }

      SimpleInteractions.startDrag(e);
    }
  },

  /**
   * 開始拖拽
   */
  startDrag: (e) => {
    const element = SimpleInteractions.selectedElement;
    if (!element) return;

    // 確保元素是 absolute 定位
    if (!element.classList.contains('absolute-positioned')) {
      SimpleInteractions.convertToAbsolute(element);
    }

    // 記錄起始位置
    SimpleInteractions.isDragging = true;
    SimpleInteractions.dragStartX = e.clientX;
    SimpleInteractions.dragStartY = e.clientY;
    SimpleInteractions.elementStartX = parseFloat(element.style.left) || 0;
    SimpleInteractions.elementStartY = parseFloat(element.style.top) || 0;

    element.classList.add('dragging');
    document.body.style.cursor = 'grabbing';

    // 保存歷史記錄
    SimpleInteractions.saveState('move', element);

    console.log('🎯 開始拖拽');
  },

  /**
   * mousemove - 拖拽中
   */
  handleMouseMove: (e) => {
    // 拖拽
    if (SimpleInteractions.isDragging) {
      const element = SimpleInteractions.selectedElement;
      if (!element) return;

      // 計算新位置
      const deltaX = e.clientX - SimpleInteractions.dragStartX;
      const deltaY = e.clientY - SimpleInteractions.dragStartY;

      let newLeft = SimpleInteractions.elementStartX + deltaX;
      let newTop = SimpleInteractions.elementStartY + deltaY;

      // === 邊界限制 ===
      const container = element.closest('.page-content');
      if (container) {
        const containerWidth = container.offsetWidth;
        const containerHeight = container.offsetHeight;
        const elementWidth = element.offsetWidth;
        const elementHeight = element.offsetHeight;

        // 最小值：允許 20% 超出左/上邊界
        const minLeft = -elementWidth * 0.2;
        const minTop = -elementHeight * 0.2;

        // 最大值：允許 20% 超出右/下邊界
        const maxLeft = containerWidth - elementWidth * 0.8;
        const maxTop = containerHeight - elementHeight * 0.8;

        newLeft = Math.max(minLeft, Math.min(maxLeft, newLeft));
        newTop = Math.max(minTop, Math.min(maxTop, newTop));
      }

      // 更新位置
      element.style.left = newLeft + 'px';
      element.style.top = newTop + 'px';
    }

    // 調整大小
    if (SimpleInteractions.isResizing) {
      SimpleInteractions.handleResize(e);
    }
  },

  /**
   * mouseup - 結束拖拽
   */
  handleMouseUp: (e) => {
    if (SimpleInteractions.isDragging) {
      const element = SimpleInteractions.selectedElement;
      if (element) {
        element.classList.remove('dragging');
      }
      SimpleInteractions.isDragging = false;
      document.body.style.cursor = 'default';
      console.log('🎯 結束拖拽');
    }

    if (SimpleInteractions.isResizing) {
      SimpleInteractions.isResizing = false;
      SimpleInteractions.resizeHandle = null;
      document.body.style.cursor = 'default';
      console.log('🎯 結束調整大小');
    }
  },

  // ===== 轉換為 absolute 定位 =====
  /**
   * 轉換為 absolute 定位（智能 placeholder，支持 flex/grid/block 佈局）
   */
  convertToAbsolute: (element) => {
    if (element.classList.contains('absolute-positioned')) {
      return;
    }

    const container = element.closest('.page-content');
    if (!container) {
      console.warn('⚠️ 找不到容器');
      return;
    }

    // 記錄當前位置
    const rect = element.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    const left = rect.left - containerRect.left + container.scrollLeft;
    const top = rect.top - containerRect.top + container.scrollTop;
    const width = element.offsetWidth;
    const height = element.offsetHeight;

    // 🔥 創建智能佔位符（完整保留佈局屬性）
    const placeholder = document.createElement('div');
    placeholder.className = 'element-placeholder';

    // 獲取元素的計算樣式
    const computedStyle = window.getComputedStyle(element);
    const parentComputedStyle = window.getComputedStyle(element.parentNode);

    // 🔥 基礎樣式
    let placeholderStyles = `
      width: ${width}px;
      height: ${height}px;
      margin: ${computedStyle.margin};
      padding: 0;
      border: none;
      visibility: hidden;
      pointer-events: none;
      box-sizing: ${computedStyle.boxSizing};
    `;

    // 🔥 檢測父容器的佈局類型，並複製相關屬性
    const parentDisplay = parentComputedStyle.display;

    if (parentDisplay.includes('flex')) {
      // Flex 佈局 - 複製 flex 子項屬性
      placeholderStyles += `
        flex: ${computedStyle.flex};
        flex-grow: ${computedStyle.flexGrow};
        flex-shrink: ${computedStyle.flexShrink};
        flex-basis: ${computedStyle.flexBasis};
        align-self: ${computedStyle.alignSelf};
        order: ${computedStyle.order};
      `;
      console.log('🎨 檢測到 Flex 佈局，複製 flex 屬性');
    } else if (parentDisplay.includes('grid')) {
      // Grid 佈局 - 複製 grid 子項屬性
      placeholderStyles += `
        grid-column: ${computedStyle.gridColumn};
        grid-row: ${computedStyle.gridRow};
        grid-area: ${computedStyle.gridArea};
        align-self: ${computedStyle.alignSelf};
        justify-self: ${computedStyle.justifySelf};
      `;
      console.log('🎨 檢測到 Grid 佈局，複製 grid 屬性');
    } else if (computedStyle.display === 'inline-block' || computedStyle.display === 'inline') {
      // Inline 佈局 - 保持 inline-block
      placeholderStyles += `
        display: inline-block;
        vertical-align: ${computedStyle.verticalAlign};
      `;
      console.log('🎨 檢測到 Inline 佈局，使用 inline-block');
    } else {
      // Block 佈局 - 使用 block
      placeholderStyles += `
        display: block;
      `;
      console.log('🎨 檢測到 Block 佈局');
    }

    placeholder.style.cssText = placeholderStyles;

    // 插入 placeholder
    element.parentNode.insertBefore(placeholder, element);
    element.dataset.placeholderId = `placeholder-${Date.now()}`;
    placeholder.id = element.dataset.placeholderId;

    // 轉換為 absolute
    element.classList.add('absolute-positioned');
    element.style.position = 'absolute';
    element.style.left = left + 'px';
    element.style.top = top + 'px';
    element.style.width = width + 'px';
    element.style.height = height + 'px';
    element.style.zIndex = SimpleInteractions.currentZIndex++;

    console.log(`🔄 轉換為 absolute (${left}px, ${top}px)，已創建智能 placeholder`);
  },

  // ===== 調整大小 =====
  /**
   * 綁定調整大小手柄
   */
  bindResizeHandles: (element, container) => {
    const handles = element.querySelectorAll('.resize-handle');
    handles.forEach(handle => {
      // 移除舊的監聽器（如果有）
      handle.replaceWith(handle.cloneNode(true));
    });

    // 重新獲取手柄（因為已經被替換）
    const newHandles = element.querySelectorAll('.resize-handle');
    newHandles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        SimpleInteractions.startResize(e, handle);
      });
    });
  },

  /**
   * 開始調整大小
   */
  startResize: (e, handle) => {
    const element = SimpleInteractions.selectedElement;
    if (!element) return;

    SimpleInteractions.isResizing = true;
    SimpleInteractions.resizeHandle = handle;
    SimpleInteractions.resizeStartX = e.clientX;
    SimpleInteractions.resizeStartY = e.clientY;
    SimpleInteractions.resizeStartWidth = element.offsetWidth;
    SimpleInteractions.resizeStartHeight = element.offsetHeight;
    SimpleInteractions.resizeStartLeft = parseFloat(element.style.left) || 0;
    SimpleInteractions.resizeStartTop = parseFloat(element.style.top) || 0;

    // 保存歷史記錄
    SimpleInteractions.saveState('resize', element);

    e.preventDefault();
    console.log('🎯 開始調整大小');
  },

  /**
   * 調整大小中
   */
  handleResize: (e) => {
    const element = SimpleInteractions.selectedElement;
    const handle = SimpleInteractions.resizeHandle;
    if (!element || !handle) return;

    const deltaX = e.clientX - SimpleInteractions.resizeStartX;
    const deltaY = e.clientY - SimpleInteractions.resizeStartY;

    let newWidth = SimpleInteractions.resizeStartWidth;
    let newHeight = SimpleInteractions.resizeStartHeight;
    let newLeft = SimpleInteractions.resizeStartLeft;
    let newTop = SimpleInteractions.resizeStartTop;

    if (handle.classList.contains('handle-se')) {
      // 右下角
      newWidth = SimpleInteractions.resizeStartWidth + deltaX;
      newHeight = SimpleInteractions.resizeStartHeight + deltaY;
    } else if (handle.classList.contains('handle-sw')) {
      // 左下角
      newWidth = SimpleInteractions.resizeStartWidth - deltaX;
      newHeight = SimpleInteractions.resizeStartHeight + deltaY;
      newLeft = SimpleInteractions.resizeStartLeft + deltaX;
    } else if (handle.classList.contains('handle-ne')) {
      // 右上角
      newWidth = SimpleInteractions.resizeStartWidth + deltaX;
      newHeight = SimpleInteractions.resizeStartHeight - deltaY;
      newTop = SimpleInteractions.resizeStartTop + deltaY;
    } else if (handle.classList.contains('handle-nw')) {
      // 左上角
      newWidth = SimpleInteractions.resizeStartWidth - deltaX;
      newHeight = SimpleInteractions.resizeStartHeight - deltaY;
      newLeft = SimpleInteractions.resizeStartLeft + deltaX;
      newTop = SimpleInteractions.resizeStartTop + deltaY;
    }

    // 最小尺寸限制
    newWidth = Math.max(50, newWidth);
    newHeight = Math.max(30, newHeight);

    // 更新樣式
    element.style.width = newWidth + 'px';
    element.style.height = newHeight + 'px';
    element.style.left = newLeft + 'px';
    element.style.top = newTop + 'px';
  },

  // ===== 鍵盤事件 =====
  /**
   * 處理鍵盤事件
   */
  handleKeyDown: (e) => {
    const element = SimpleInteractions.selectedElement;
    if (!element) return;

    // Delete 鍵刪除
    if (e.key === 'Delete') {
      // 如果在編輯模式，不刪除元素
      if (element.getAttribute('data-editing') === 'true') {
        return;
      }
      SimpleInteractions.deleteElement(element);
      e.preventDefault();
    }

    // 方向鍵移動
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      // 如果在編輯模式，不移動元素
      if (element.getAttribute('data-editing') === 'true') {
        return;
      }

      // 確保是 absolute 定位
      if (!element.classList.contains('absolute-positioned')) {
        SimpleInteractions.convertToAbsolute(element);
      }

      const step = e.shiftKey ? 10 : 1;
      const currentLeft = parseFloat(element.style.left) || 0;
      const currentTop = parseFloat(element.style.top) || 0;

      let newLeft = currentLeft;
      let newTop = currentTop;

      if (e.key === 'ArrowLeft') newLeft -= step;
      if (e.key === 'ArrowRight') newLeft += step;
      if (e.key === 'ArrowUp') newTop -= step;
      if (e.key === 'ArrowDown') newTop += step;

      // 保存歷史記錄
      SimpleInteractions.saveState('move', element);

      element.style.left = newLeft + 'px';
      element.style.top = newTop + 'px';

      e.preventDefault();
    }

    // Ctrl+Z / Cmd+Z - 撤銷
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      SimpleInteractions.undo();
      e.preventDefault();
    }

    // Ctrl+Y / Cmd+Shift+Z - 重做
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
      SimpleInteractions.redo();
      e.preventDefault();
    }
  },

  // ===== 刪除 =====
  /**
   * 刪除元素
   */
  deleteElement: (element) => {
    if (!element) return;

    // 保存歷史記錄
    SimpleInteractions.saveState('delete', element);

    // 移除佔位符
    const placeholderId = element.dataset.placeholderId;
    if (placeholderId) {
      const placeholder = document.getElementById(placeholderId);
      if (placeholder) {
        placeholder.remove();
      }
    }

    // 移除元素
    element.remove();
    SimpleInteractions.selectedElement = null;

    console.log('🗑️ 元素已刪除');
  },

  // ===== Undo/Redo =====
  /**
   * 保存歷史記錄
   */
  saveState: (action, element) => {
    // 如果這是第一次操作，先記錄初始狀態
    if (SimpleInteractions.historyIndex === -1 && element) {
      const initialState = {
        action: 'init',
        elementId: element.id || `elem-${Date.now()}`,
        element: element.cloneNode(true),
        styles: {
          left: element.style.left || '',
          top: element.style.top || '',
          width: element.style.width || '',
          height: element.style.height || '',
          position: element.style.position || '',
          zIndex: element.style.zIndex || ''
        }
      };

      if (!element.id) {
        element.id = initialState.elementId;
      }

      SimpleInteractions.history.push(initialState);
      SimpleInteractions.historyIndex = 0;
    }

    // 移除當前索引之後的歷史記錄
    SimpleInteractions.history = SimpleInteractions.history.slice(0, SimpleInteractions.historyIndex + 1);

    // 記錄當前狀態
    const state = {
      action: action,
      elementId: element.id,
      element: element.cloneNode(true),
      styles: {
        left: element.style.left,
        top: element.style.top,
        width: element.style.width,
        height: element.style.height,
        position: element.style.position,
        zIndex: element.style.zIndex
      }
    };

    SimpleInteractions.history.push(state);
    SimpleInteractions.historyIndex++;

    // 限制歷史記錄大小
    if (SimpleInteractions.history.length > SimpleInteractions.maxHistorySize) {
      SimpleInteractions.history.shift();
      SimpleInteractions.historyIndex--;
    }

    console.log(`💾 保存狀態: ${action}, 歷史記錄 ${SimpleInteractions.historyIndex + 1}/${SimpleInteractions.history.length}`);
  },

  /**
   * 撤銷
   */
  undo: () => {
    if (SimpleInteractions.historyIndex <= 0) {
      console.log('⚠️ 已經是最初狀態');
      return;
    }

    SimpleInteractions.historyIndex--;
    const state = SimpleInteractions.history[SimpleInteractions.historyIndex];
    const element = document.getElementById(state.elementId);

    if (element) {
      // 恢復樣式
      element.style.left = state.styles.left;
      element.style.top = state.styles.top;
      element.style.width = state.styles.width;
      element.style.height = state.styles.height;
      element.style.position = state.styles.position;
      element.style.zIndex = state.styles.zIndex;

      console.log(`↩️ 撤銷: ${state.action}`);
    }
  },

  /**
   * 重做
   */
  redo: () => {
    if (SimpleInteractions.historyIndex >= SimpleInteractions.history.length - 1) {
      console.log('⚠️ 已經是最新狀態');
      return;
    }

    SimpleInteractions.historyIndex++;
    const state = SimpleInteractions.history[SimpleInteractions.historyIndex];
    const element = document.getElementById(state.elementId);

    if (element) {
      // 恢復樣式
      element.style.left = state.styles.left;
      element.style.top = state.styles.top;
      element.style.width = state.styles.width;
      element.style.height = state.styles.height;
      element.style.position = state.styles.position;
      element.style.zIndex = state.styles.zIndex;

      console.log(`↪️ 重做: ${state.action}`);
    }
  },

  // ===== 工具切換 =====
  /**
   * 切換工具
   */
  switchTool: (tool) => {
    SimpleInteractions.currentTool = tool;
    console.log(`🔧 切換工具: ${tool}`);
  }
};

// 暴露到全域
window.SimpleInteractions = SimpleInteractions;
