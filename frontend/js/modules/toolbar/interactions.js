/**
 * 進階編輯互動模組
 * 負責處理元素選擇、拖拽、調整大小、添加文字/圖片、刪除等功能
 */

export const Interactions = {
  // 狀態管理
  currentTool: 'select',
  selectedElement: null,
  currentZIndex: 100,
  isDragging: false,
  dragOffset: { x: 0, y: 0 },
  isResizing: false,
  keyboardListenerBound: false, // 鍵盤監聽器是否已綁定

  // 🔥 新增：拖拽狀態管理（Canva 風格）
  dragState: {
    isMouseDown: false,      // 是否按下滑鼠
    startX: 0,               // 起始 X 座標
    startY: 0,               // 起始 Y 座標
    hasMoved: false,         // 是否已移動
    threshold: 5,            // 拖拽閾值（5px）
    targetElement: null      // mousedown 時的目標元素
  },

  // 撤銷/重做系統
  history: [], // 歷史記錄棧
  historyIndex: -1, // 當前歷史記錄索引
  maxHistorySize: 50, // 最大歷史記錄數量

  /**
   * 🔥 統一容器查找邏輯（支持 sidebar）
   * @param {HTMLElement} element - 要查找容器的元素
   * @returns {HTMLElement} 容器元素
   */
  findContainer: (element) => {
    // 先嘗試 .page-content
    let container = element.closest('.page-content');

    // 如果沒找到，嘗試 .a4-page（支持 sidebar）
    if (!container) {
      container = element.closest('.a4-page');
    }

    if (!container) {
      console.warn('⚠️ 找不到容器，使用 document.body');
      container = document.body;
    }

    return container;
  },

  /**
   * 🔥 統一座標轉換（容器相對座標）
   * @param {number} clientX - 視口 X 座標
   * @param {number} clientY - 視口 Y 座標
   * @param {HTMLElement} container - 容器元素
   * @returns {Object} 容器相對座標 {x, y}
   */
  getContainerRelativePosition: (clientX, clientY, container) => {
    const rect = container.getBoundingClientRect();
    return {
      x: clientX - rect.left + container.scrollLeft,
      y: clientY - rect.top + container.scrollTop
    };
  },

  /**
   * 啟用頁面交互
   * @param {HTMLElement} pageContent - 頁面內容
   */
  enablePageInteraction: (pageContent) => {
    // 🔥 獲取整個頁面容器（包括 sidebar）
    const page = pageContent.closest('.a4-page') || pageContent;

    // 🎨 Canva 風格：雙擊進入編輯模式
    page.addEventListener('dblclick', (e) => {
      if (Interactions.currentTool === 'select' && Interactions.selectedElement) {
        Interactions.handleDoubleClick(e, Interactions.selectedElement);
      }
    });

    // 🔥 在整個頁面上監聽點擊事件（包括 sidebar）
    page.addEventListener('click', (e) => {
      const tool = Interactions.currentTool;

      // 🔥 如果點擊的是 sidebar 內的元素，也要能選中
      const clickedInSidebar = e.target.closest('.bg-gray-50'); // sidebar 的特徵 class
      const targetContainer = clickedInSidebar ? page : pageContent;

      if (tool === 'select') {
        Interactions.handleSelect(e, targetContainer);
      } else if (tool === 'text') {
        Interactions.handleAddText(e, pageContent);
      } else if (tool === 'image') {
        Interactions.handleAddImage(e, pageContent);
      } else if (tool === 'delete') {
        Interactions.handleDelete(e);
      }
    });

    // 🔥 處理拖拽（不立即開始拖拽，只記錄起始位置）
    page.addEventListener('mousedown', (e) => {
      if (Interactions.currentTool === 'select') {
        Interactions.handleMouseDown(e);
      }
    });

    document.addEventListener('mousemove', Interactions.handleDragMove);
    document.addEventListener('mouseup', Interactions.handleDragEnd);

    // 🔥 添加鍵盤方向鍵移動功能（只綁定一次）
    if (!Interactions.keyboardListenerBound) {
      document.addEventListener('keydown', Interactions.handleKeyboardMove);
      Interactions.keyboardListenerBound = true;
    }
  },

  /**
   * 處理選擇
   * @param {MouseEvent} e - 滑鼠事件
   * @param {HTMLElement} pageContent - 頁面內容
   */
  handleSelect: (e, pageContent) => {
    const target = e.target;

    // 🔥 如果剛剛進行了拖拽，不觸發選擇
    if (Interactions.dragState.hasMoved) {
      console.log('🎨 拖拽中，忽略選擇');
      return;
    }

    // 🔥 如果正在拖拽，先停止拖拽
    if (Interactions.isDragging) {
      Interactions.handleDragEnd();
    }

    // 忽略點擊選擇框和工具欄按鈕
    if (target.closest('.selection-box')) {
      return;
    }

    // 忽略點擊頁面背景容器
    if (target === pageContent ||
        target.classList.contains('a4-page') ||
        target.classList.contains('page-content')) {
      Interactions.deselectElement();
      return;
    }

    // 🎨 Canva 風格：統一選擇邏輯
    // 找到最近的"有意義的元素"（不使用硬編碼標籤列表）
    let selectableElement = target;

    // 向上查找，直到找到合適的容器
    while (selectableElement && selectableElement !== pageContent) {
      // 停止條件：找到塊級元素或有特殊標記的元素
      const isBlockElement = window.getComputedStyle(selectableElement).display === 'block' ||
                             window.getComputedStyle(selectableElement).display === 'flex' ||
                             window.getComputedStyle(selectableElement).display === 'grid';

      const hasContentEditable = selectableElement.hasAttribute('contenteditable');
      const isImage = selectableElement.tagName === 'IMG';
      const isTable = selectableElement.tagName === 'TABLE';
      const hasEditableClass = selectableElement.classList.contains('editable-element');

      // 如果是有意義的元素，就選中它
      if (isBlockElement || hasContentEditable || isImage || isTable || hasEditableClass) {
        // 但排除頁面容器本身
        if (selectableElement === pageContent ||
            selectableElement.classList.contains('a4-page') ||
            selectableElement.classList.contains('page-content')) {
          selectableElement = null;
          break;
        }

        // 找到了有意義的元素
        break;
      }

      // 繼續向上查找
      selectableElement = selectableElement.parentElement;
    }

    if (!selectableElement || selectableElement === pageContent) return;

    Interactions.selectElement(selectableElement, pageContent);
    e.stopPropagation();
  },

  /**
   * 處理雙擊進入編輯模式 (Canva 風格)
   * @param {MouseEvent} e - 滑鼠事件
   * @param {HTMLElement} element - 要編輯的元素
   */
  handleDoubleClick: (e, element) => {
    // 只有文字元素可編輯
    const isTextElement = element.hasAttribute('contenteditable') ||
                          ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'DIV'].includes(element.tagName);

    if (!isTextElement) {
      console.log('⚠️ 此元素無法編輯');
      return;
    }

    console.log('✏️ 進入編輯模式');

    // 標記為編輯中
    element.setAttribute('data-editing', 'true');
    element.setAttribute('contenteditable', 'true');

    // 隱藏選擇框（編輯時不需要）
    const selectionBox = element.querySelector('.selection-box');
    if (selectionBox) {
      selectionBox.style.display = 'none';
    }

    // 聚焦並選取全部文字
    element.focus();

    // 選取全部文字內容
    setTimeout(() => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }, 10);

    // 失去焦點時退出編輯模式
    const handleBlur = () => {
      Interactions.exitEditMode(element);
      element.removeEventListener('blur', handleBlur);
    };
    element.addEventListener('blur', handleBlur);

    e.stopPropagation();
  },

  /**
   * 退出編輯模式
   * @param {HTMLElement} element - 要退出編輯的元素
   */
  exitEditMode: (element) => {
    console.log('✏️ 退出編輯模式');

    // 移除編輯標記
    element.removeAttribute('data-editing');

    // 顯示選擇框
    const selectionBox = element.querySelector('.selection-box');
    if (selectionBox) {
      selectionBox.style.display = '';
    }

    // 保留 contenteditable（因為 renderer-1.js 已經設置了）
  },

  /**
   * 選擇元素
   * @param {HTMLElement} element - 要選擇的元素
   * @param {HTMLElement} container - 容器
   */
  selectElement: (element, container) => {
    // 取消之前的選擇
    Interactions.deselectElement();

    Interactions.selectedElement = element;
    element.classList.add('selected-element');

    // 添加選擇框
    const selectionBox = document.createElement('div');
    selectionBox.className = 'selection-box';
    selectionBox.innerHTML = `
      <div class="selection-toolbar">
        <button class="selection-btn selection-btn-delete" data-action="delete" title="刪除 (Delete)" style="background: #ff4444; color: white;">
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

    // 綁定刪除按鈕事件
    const deleteBtn = selectionBox.querySelector('[data-action="delete"]');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      Interactions.deleteElement(element);
    });

    // 綁定調整大小事件
    Interactions.bindResizeHandles(element, container);

    console.log('✅ 元素已選中', element);
  },

  /**
   * 取消選擇元素
   */
  deselectElement: () => {
    if (Interactions.selectedElement) {
      Interactions.selectedElement.classList.remove('selected-element');
      const selectionBox = Interactions.selectedElement.querySelector('.selection-box');
      if (selectionBox) {
        selectionBox.remove();
      }
      Interactions.selectedElement = null;
    }
  },

  /**
   * 轉換為 absolute 定位（可自由拖拽）
   * @param {HTMLElement} element - 元素
   * @param {HTMLElement} container - 容器
   */
  convertToAbsolute: (element, container) => {
    if (element.classList.contains('absolute-positioned')) {
      console.log('⚠️ 元素已經是 absolute 定位');
      return;
    }

    // 🔥 記錄當前位置（使用 offsetLeft/offsetTop 避免滾動偏移問題）
    const rect = element.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    // 使用視口座標計算，並減去容器的滾動偏移
    const left = rect.left - containerRect.left + container.scrollLeft;
    const top = rect.top - containerRect.top + container.scrollTop;
    const width = element.offsetWidth;
    const height = element.offsetHeight;

    // 🔥 創建佔位符（placeholder），防止下面的元素衝上來
    const placeholder = document.createElement('div');
    placeholder.className = 'element-placeholder';
    placeholder.style.cssText = `
      width: ${width}px;
      height: ${height}px;
      margin: ${window.getComputedStyle(element).margin};
      visibility: hidden;
      pointer-events: none;
    `;

    // 在原元素位置插入佔位符
    element.parentNode.insertBefore(placeholder, element);

    // 保存佔位符引用到元素上，以便後續刪除
    element.dataset.placeholderId = `placeholder-${Date.now()}`;
    placeholder.id = element.dataset.placeholderId;

    // 轉換為 absolute
    element.classList.add('absolute-positioned', 'draggable-freely');
    element.style.position = 'absolute';
    element.style.left = left + 'px';
    element.style.top = top + 'px';
    element.style.width = width + 'px';
    element.style.height = height + 'px'; // 🔥 也保存高度
    element.style.zIndex = Interactions.currentZIndex++;

    console.log(`🔄 元素已轉換為可自由拖拽 (${left}px, ${top}px)，已創建佔位符`, element);
  },

  /**
   * 🔥 處理 mousedown（記錄起始位置，不立即拖拽）
   * @param {MouseEvent} e - 滑鼠事件
   */
  handleMouseDown: (e) => {
    // 忽略調整手柄和工具欄按鈕
    if (e.target.closest('.resize-handle') || e.target.closest('.selection-toolbar')) {
      return;
    }

    // 如果元素正在編輯模式，不處理拖拽
    if (Interactions.selectedElement?.getAttribute('data-editing') === 'true') {
      return;
    }

    // 🔥 只有在有選中元素時才記錄起始位置
    if (!Interactions.selectedElement) {
      return;
    }

    // 🔥 記錄起始位置
    Interactions.dragState.isMouseDown = true;
    Interactions.dragState.startX = e.clientX;
    Interactions.dragState.startY = e.clientY;
    Interactions.dragState.hasMoved = false;
    Interactions.dragState.targetElement = e.target;

    console.log('🖱️ mousedown 記錄起始位置', e.clientX, e.clientY);
  },

  /**
   * 處理拖拽開始
   * @param {MouseEvent} e - 滑鼠事件
   */
  handleDragStart: (e) => {
    const element = Interactions.selectedElement;
    if (!element) return;

    // 🎨 Canva 風格：忽略調整手柄和工具欄按鈕的點擊
    if (e.target.closest('.resize-handle') || e.target.closest('.selection-toolbar')) {
      return;
    }

    // 🎨 如果元素正在編輯模式，不允許拖拽
    if (element.getAttribute('data-editing') === 'true') {
      console.log('✏️ 元素正在編輯中，無法拖拽');
      return;
    }

    // 保存拖拽前的狀態
    Interactions.saveState('move', element);

    // 自動轉換為 absolute 定位（如果尚未轉換）
    if (!element.classList.contains('absolute-positioned')) {
      const container = element.closest('.page-content');
      if (container) {
        Interactions.convertToAbsolute(element, container);
        console.log('🔄 自動轉換為可拖拽模式');
      }
    }

    Interactions.isDragging = true;

    const rect = element.getBoundingClientRect();
    Interactions.dragOffset.x = e.clientX - rect.left;
    Interactions.dragOffset.y = e.clientY - rect.top;

    element.classList.add('dragging');
    document.body.style.cursor = 'grabbing';

    e.preventDefault();
    console.log('🎨 開始拖拽元素');
  },

  /**
   * 🔥 處理拖拽移動（含拖拽閾值檢查）
   * @param {MouseEvent} e - 滑鼠事件
   */
  handleDragMove: (e) => {
    const { isMouseDown, startX, startY, hasMoved, threshold } = Interactions.dragState;

    // 🔥 如果滑鼠沒按下，直接返回
    if (!isMouseDown) return;

    // 如果沒有選中元素，返回
    if (!Interactions.selectedElement) return;

    // 🔥 計算移動距離
    const deltaX = Math.abs(e.clientX - startX);
    const deltaY = Math.abs(e.clientY - startY);
    const distance = deltaX + deltaY;

    // 🔥 未超過閾值，不開始拖拽
    if (!hasMoved && distance < threshold) {
      return;
    }

    // 🔥 第一次超過閾值，開始拖拽
    if (!hasMoved) {
      Interactions.dragState.hasMoved = true;
      Interactions.isDragging = true;

      const element = Interactions.selectedElement;
      const container = Interactions.findContainer(element);

      // 保存拖拽前的狀態
      Interactions.saveState('move', element);

      // 🔥 轉換為 absolute（如果尚未轉換）
      if (!element.classList.contains('absolute-positioned')) {
        Interactions.convertToAbsolute(element, container);
      }

      // 🔥 關鍵：轉換後立即重新計算 dragOffset（基於起始位置）
      const rect = element.getBoundingClientRect();
      Interactions.dragOffset.x = startX - rect.left;
      Interactions.dragOffset.y = startY - rect.top;

      element.classList.add('dragging');
      document.body.style.cursor = 'grabbing';

      console.log('🎯 開始拖拽（超過閾值）', distance, 'px');
    }

    // 🔥 拖拽中，更新位置
    if (Interactions.isDragging) {
      const element = Interactions.selectedElement;
      const container = Interactions.findContainer(element);
      const containerRect = container.getBoundingClientRect();

      // 🔥 使用容器相對座標
      let newLeft = e.clientX - containerRect.left - Interactions.dragOffset.x + container.scrollLeft;
      let newTop = e.clientY - containerRect.top - Interactions.dragOffset.y + container.scrollTop;

      // 邊界限制（允許部分超出）
      newLeft = Math.max(-element.offsetWidth * 0.8, newLeft);
      newTop = Math.max(-element.offsetHeight * 0.8, newTop);

      element.style.left = newLeft + 'px';
      element.style.top = newTop + 'px';
    }
  },

  /**
   * 🔥 處理拖拽結束（重置拖拽狀態）
   */
  handleDragEnd: () => {
    // 🔥 重置拖拽狀態
    Interactions.dragState.isMouseDown = false;
    Interactions.dragState.targetElement = null;

    if (Interactions.isDragging && Interactions.selectedElement) {
      Interactions.selectedElement.classList.remove('dragging');
      Interactions.isDragging = false;
      document.body.style.cursor = Interactions.currentTool === 'pan' ? 'grab' : 'default';

      console.log('🎯 結束拖拽');
    }

    // 🔥 下一個 tick 後重置 hasMoved（避免影響 click）
    setTimeout(() => {
      Interactions.dragState.hasMoved = false;
    }, 0);
  },

  /**
   * 綁定調整大小手柄
   * @param {HTMLElement} element - 元素
   * @param {HTMLElement} container - 容器
   */
  bindResizeHandles: (element, container) => {
    const handles = element.querySelectorAll('.resize-handle');

    handles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        e.preventDefault();

        // 🔥 保存調整大小前的狀態
        Interactions.saveState('resize', element);

        // 必須是 absolute 定位才能調整大小
        if (!element.classList.contains('absolute-positioned')) {
          Interactions.convertToAbsolute(element, container);
        }

        Interactions.isResizing = true;

        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = element.offsetWidth;
        const startHeight = element.offsetHeight;
        const startLeft = element.offsetLeft;
        const startTop = element.offsetTop;

        const handleClass = handle.className.split(' ').find(c => c.startsWith('handle-'));

        const onMouseMove = (moveEvent) => {
          if (!Interactions.isResizing) return;

          const deltaX = moveEvent.clientX - startX;
          const deltaY = moveEvent.clientY - startY;

          let newWidth = startWidth;
          let newHeight = startHeight;
          let newLeft = startLeft;
          let newTop = startTop;

          switch (handleClass) {
            case 'handle-se':
              newWidth = Math.max(100, startWidth + deltaX);
              newHeight = Math.max(50, startHeight + deltaY);
              break;
            case 'handle-sw':
              newWidth = Math.max(100, startWidth - deltaX);
              newHeight = Math.max(50, startHeight + deltaY);
              newLeft = startLeft + deltaX;
              break;
            case 'handle-ne':
              newWidth = Math.max(100, startWidth + deltaX);
              newHeight = Math.max(50, startHeight - deltaY);
              newTop = startTop + deltaY;
              break;
            case 'handle-nw':
              newWidth = Math.max(100, startWidth - deltaX);
              newHeight = Math.max(50, startHeight - deltaY);
              newLeft = startLeft + deltaX;
              newTop = startTop + deltaY;
              break;
          }

          element.style.width = newWidth + 'px';
          element.style.height = newHeight + 'px';
          element.style.left = newLeft + 'px';
          element.style.top = newTop + 'px';
        };

        const onMouseUp = () => {
          Interactions.isResizing = false;
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
    });
  },

  /**
   * 處理新增文字
   * @param {MouseEvent} e - 滑鼠事件
   * @param {HTMLElement} container - 容器
   */
  handleAddText: (e, container) => {
    const containerRect = container.getBoundingClientRect();
    const x = e.clientX - containerRect.left;
    const y = e.clientY - containerRect.top;

    const textBox = document.createElement('div');
    textBox.className = 'editable-element absolute-positioned draggable-freely';
    textBox.setAttribute('contenteditable', 'true');
    textBox.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: ${y}px;
      width: 300px;
      min-height: 100px;
      padding: 20px;
      background: transparent;
      border: none;
      border-radius: 8px;
      z-index: ${Interactions.currentZIndex++};
      font-size: 1em;
      line-height: 1.8;
    `;
    textBox.textContent = '在此輸入文字...';

    container.appendChild(textBox);

    // 自動選中並聚焦
    setTimeout(() => {
      Interactions.selectElement(textBox, container);
      textBox.focus();

      // 選取全部文字
      const range = document.createRange();
      range.selectNodeContents(textBox);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);

      // 🔥 立即切換回選擇工具（避免點擊第二次又創建文字框）
      Interactions.switchTool('select');

      // 更新工具列按鈕狀態
      const ribbon = document.querySelector('.ribbon-container');
      if (ribbon) {
        ribbon.querySelectorAll('.edit-tools-controls .btn-icon').forEach(btn => {
          btn.classList.remove('active');
          if (btn.dataset.tool === 'select') {
            btn.classList.add('active');
          }
        });
      }
      console.log('🔧 自動切換回選擇工具');
    }, 100);

    console.log('✅ 新增文字框', textBox);
  },

  /**
   * 處理新增圖片
   * @param {MouseEvent} e - 滑鼠事件
   * @param {HTMLElement} container - 容器
   */
  handleAddImage: (e, container) => {
    const containerRect = container.getBoundingClientRect();
    const x = e.clientX - containerRect.left;
    const y = e.clientY - containerRect.top;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.addEventListener('change', (event) => {
      if (event.target.files.length > 0) {
        const file = event.target.files[0];
        const reader = new FileReader();

        reader.onload = (readerEvent) => {
          const img = document.createElement('img');
          img.src = readerEvent.target.result;
          img.className = 'document-image editable-element absolute-positioned draggable-freely';
          img.style.cssText = `
            position: absolute;
            left: ${x}px;
            top: ${y}px;
            width: 300px;
            height: auto;
            z-index: ${Interactions.currentZIndex++};
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          `;

          container.appendChild(img);

          // 自動選中
          setTimeout(() => {
            Interactions.selectElement(img, container);
          }, 100);

          console.log('✅ 新增圖片', img);
        };

        reader.readAsDataURL(file);
      }
    });

    input.click();
  },

  /**
   * 處理刪除
   * @param {MouseEvent} e - 滑鼠事件
   */
  handleDelete: (e) => {
    const target = e.target;
    // 🔥 使用和 handleSelect 相同的選擇邏輯
    let elementToDelete = target.closest('.content-block-professional, .image-container, img.document-image, .basic-info-grid, .editable-element, .content-section, .section-title-main');

    // 如果還是找不到，嘗試找父級的主要區塊
    if (!elementToDelete) {
      elementToDelete = target.closest('[class*="space-y-"]');
    }

    if (elementToDelete && confirm('確定要刪除此元素嗎？')) {
      Interactions.deleteElement(elementToDelete);
    }
  },

  /**
   * 刪除元素
   * @param {HTMLElement} element - 要刪除的元素
   */
  deleteElement: (element) => {
    if (element === Interactions.selectedElement) {
      Interactions.deselectElement();
    }

    // 🔥 如果元素有佔位符，也一併刪除
    if (element.dataset.placeholderId) {
      const placeholder = document.getElementById(element.dataset.placeholderId);
      if (placeholder) {
        placeholder.remove();
        console.log('🗑️ 佔位符已刪除');
      }
    }

    element.remove();
    console.log('🗑️ 元素已刪除');
  },

  /**
   * 處理鍵盤快捷鍵：Delete、方向鍵、撤銷/重做
   * @param {KeyboardEvent} e - 鍵盤事件
   */
  handleKeyboardMove: (e) => {
    // 🎨 Canva 風格：Delete 鍵刪除選中元素
    if (e.key === 'Delete' || e.key === 'Backspace') {
      // 只有在選中元素且不在編輯模式時才刪除
      if (Interactions.selectedElement &&
          Interactions.selectedElement.getAttribute('data-editing') !== 'true') {
        e.preventDefault();

        if (confirm('確定要刪除此元素嗎？')) {
          Interactions.deleteElement(Interactions.selectedElement);
        }
        return;
      }
    }

    // 處理撤銷/重做快捷鍵
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      Interactions.undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      Interactions.redo();
      return;
    }

    // 只有在選中元素時才處理方向鍵
    if (!Interactions.selectedElement) return;

    // 只處理方向鍵
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;

    // 防止頁面滾動
    e.preventDefault();

    const element = Interactions.selectedElement;

    // 保存操作前的狀態
    Interactions.saveState('move', element);

    // 🔥 如果元素還不是 absolute 定位，先轉換
    if (!element.classList.contains('absolute-positioned')) {
      const container = Interactions.findContainer(element);  // 🔥 使用新函數支持 sidebar
      if (container) {
        Interactions.convertToAbsolute(element, container);
        console.log('🔄 自動轉換為可拖拽模式（鍵盤移動）');
      }
    }

    // 獲取當前位置
    const currentLeft = parseFloat(element.style.left) || 0;
    const currentTop = parseFloat(element.style.top) || 0;

    // 移動距離（像素）
    const moveDistance = e.shiftKey ? 10 : 1; // 按住 Shift 鍵時移動 10px，否則 1px

    // 根據按鍵方向移動
    switch (e.key) {
      case 'ArrowUp':
        element.style.top = (currentTop - moveDistance) + 'px';
        break;
      case 'ArrowDown':
        element.style.top = (currentTop + moveDistance) + 'px';
        break;
      case 'ArrowLeft':
        element.style.left = (currentLeft - moveDistance) + 'px';
        break;
      case 'ArrowRight':
        element.style.left = (currentLeft + moveDistance) + 'px';
        break;
    }
  },

  /**
   * 保存狀態到歷史記錄
   * @param {string} action - 操作類型 (move, resize, delete, add)
   * @param {HTMLElement} element - 操作的元素
   */
  saveState: (action, element) => {
    // 🔥 如果這是第一次操作，先記錄初始狀態
    if (Interactions.historyIndex === -1) {
      const initialState = {
        action: 'init',
        element: element,
        elementId: element.id || `elem-${Date.now()}`,
        left: element.style.left || '',
        top: element.style.top || '',
        width: element.style.width || '',
        height: element.style.height || '',
        position: element.style.position || '',
        zIndex: element.style.zIndex || ''
      };

      if (!element.id) {
        element.id = initialState.elementId;
      }

      Interactions.history.push(initialState);
      Interactions.historyIndex = 0;
      console.log('💾 記錄初始狀態');
    }

    // 移除當前索引之後的所有歷史記錄（分支歷史）
    Interactions.history = Interactions.history.slice(0, Interactions.historyIndex + 1);

    // 記錄當前狀態（操作前）
    const state = {
      action: action,
      element: element,
      elementId: element.id || `elem-${Date.now()}`, // 生成唯一 ID
      left: element.style.left,
      top: element.style.top,
      width: element.style.width,
      height: element.style.height,
      position: element.style.position,
      zIndex: element.style.zIndex
    };

    // 確保元素有 ID（用於後續查找）
    if (!element.id) {
      element.id = state.elementId;
    }

    Interactions.history.push(state);
    Interactions.historyIndex++;

    // 限制歷史記錄大小
    if (Interactions.history.length > Interactions.maxHistorySize) {
      Interactions.history.shift();
      Interactions.historyIndex--;
    }

    console.log(`💾 保存狀態: ${action}, 歷史記錄 ${Interactions.historyIndex + 1}/${Interactions.history.length}`);
  },

  /**
   * 🔥 撤銷操作（允許回到初始狀態）
   */
  undo: () => {
    // 🔥 允許回到初始狀態（索引 0），只有當 historyIndex <= 0 時才無法撤銷
    if (Interactions.historyIndex <= 0) {
      console.log('⚠️ 已經是最初狀態');
      return;
    }

    // 🔥 先減少索引，再恢復到前一個狀態
    Interactions.historyIndex--;
    const state = Interactions.history[Interactions.historyIndex];
    const element = document.getElementById(state.elementId);

    if (element) {
      // 恢復元素狀態
      element.style.left = state.left;
      element.style.top = state.top;
      element.style.width = state.width;
      element.style.height = state.height;
      element.style.position = state.position;
      element.style.zIndex = state.zIndex;

      console.log(`↩️ 撤銷: ${state.action}, 回到索引 ${Interactions.historyIndex}`);
    } else {
      console.log('⚠️ 找不到要撤銷的元素');
    }
  },

  /**
   * 重做操作
   */
  redo: () => {
    if (Interactions.historyIndex >= Interactions.history.length - 1) {
      console.log('⚠️ 沒有可重做的操作');
      return;
    }

    Interactions.historyIndex++;
    const state = Interactions.history[Interactions.historyIndex];
    const element = document.getElementById(state.elementId);

    if (element) {
      // 應用元素狀態
      element.style.left = state.left;
      element.style.top = state.top;
      element.style.width = state.width;
      element.style.height = state.height;
      element.style.position = state.position;
      element.style.zIndex = state.zIndex;

      console.log(`↪️ 重做: ${state.action}`);
    }
  },

  /**
   * 切換工具
   * @param {string} tool - 工具名稱
   */
  switchTool: (tool) => {
    Interactions.currentTool = tool;
    console.log(`🔧 切換工具: ${tool}`);
  }
};
