/**
 * PageEditor 主控制器
 * 整合所有 Toolbar 功能模組
 */

import { Font } from './font.js';
import { FontSize } from './fontSize.js';
import { Style } from './style.js';
import { Color } from './color.js';
import { Alignment } from './alignment.js';
import { Template } from './template.js';
import { Editor } from './editor.js';
import { Interactions } from './interactions.js';

// 重新導出為統一的 PageEditor 接口
export const PageEditor = {
  // 當前工具
  currentTool: 'select',

  // 選中的元素（代理到 Editor）
  get selectedElement() {
    return Editor.selectedElement;
  },
  set selectedElement(value) {
    Editor.selectedElement = value;
    // 同步到 Alignment 模組
    Alignment.selectedElement = value;
  },

  /**
   * 只顯示工具列（不啟用完整編輯模式）
   * @param {HTMLElement} container - 包含所有 A4 頁面的容器
   */
  showToolbarOnly: (container) => {
    console.log('🎨 顯示工具列（僅工具列模式）');

    // 添加 Ribbon 工具列
    PageEditor.addRibbonToolbar(container);

    // 讓所有文字區塊可編輯 + 啟用頁面交互
    const pages = container.querySelectorAll('.a4-page');
    pages.forEach(page => {
      const pageContent = page.querySelector('.page-content');
      if (pageContent) {
        Editor.makeTextBlocksEditable(pageContent);
        // 🔥 啟用 Canva 風格交互系統（含完整 6 階段修復）
        Interactions.enablePageInteraction(pageContent);
      }
    });

    console.log('✅ 頁面交互已啟用（可拖拽、調整大小）');
  },

  /**
   * 添加 Microsoft 風格工具列 (Ribbon)
   * @param {HTMLElement} container - 容器
   */
  addRibbonToolbar: (container) => {
    // 這部分保持原有的實現，因為太長了
    // TODO: 可以之後再拆分成獨立的 toolbar 模組
    if (container.querySelector('.ribbon-container')) return;

    const ribbon = document.createElement('div');
    ribbon.className = 'ribbon-container';

    // 🔥 工具列 HTML 模板（從原 pageEditor.js 複製）
    ribbon.innerHTML = PageEditor.getRibbonHTML();

    container.insertBefore(ribbon, container.firstChild);

    // 綁定事件
    PageEditor.bindRibbonEvents(ribbon);
    PageEditor.bindTextFormattingControls(ribbon);
    PageEditor.bindTemplateSelection(ribbon, container);

    // 鍵盤快捷鍵
    document.addEventListener('keydown', PageEditor.handleKeyboardShortcut);
  },

  /**
   * 取得 Ribbon HTML 模板
   */
  getRibbonHTML: () => {
    return `
      <!-- 頂部 Tabs -->
      <div class="ribbon-tabs">
        <ul class="tab-list">
          <li class="tab-item active" data-tab="home">常用</li>
          <li class="tab-item" data-tab="template">模板</li>
        </ul>
      </div>

      <!-- 下方工具列 (Ribbon) -->
      <div class="ribbon-toolbar">
        <!-- 常用 Tab 內容 (預設顯示) -->
        <div class="toolbar-content" data-toolbar="home">
          <!-- 群組 0: 編輯工具 -->
          <div class="group">
            <div class="edit-tools-controls">
              <button class="btn-icon active" id="selectTool" title="選擇工具" data-tool="select">
                <i class="fas fa-mouse-pointer"></i>
              </button>
              <button class="btn-icon" id="addTextTool" title="添加文字" data-tool="text">
                <i class="fas fa-font"></i>
              </button>
              <button class="btn-icon" id="addImageTool" title="添加圖片" data-tool="image">
                <i class="fas fa-image"></i>
              </button>
              <button class="btn-icon" id="deleteTool" title="刪除工具" data-tool="delete">
                <i class="fas fa-trash"></i>
              </button>
            </div>
            <div class="group-label">編輯工具</div>
          </div>

          <!-- 群組 1: 字體 -->
          <div class="group">
            <div class="font-selector-wrapper">
              <select class="font-family-select" id="fontFamilySelect">
                <option value="Arial, sans-serif">Arial</option>
                <option value="'Times New Roman', serif">Times New Roman</option>
                <option value="'Microsoft JhengHei', sans-serif" selected>微軟正黑體</option>
                <option value="'Noto Sans TC', sans-serif">Noto Sans TC</option>
                <option value="'Courier New', monospace">Courier New</option>
                <option value="Georgia, serif">Georgia</option>
                <option value="Verdana, sans-serif">Verdana</option>
              </select>
            </div>
            <div class="group-label">字體</div>
          </div>

          <!-- 群組 2: 字體大小 -->
          <div class="group">
            <div class="font-size-controls">
              <button class="btn-icon" id="decreaseFontSize" title="縮小字體">
                <i class="fas fa-minus"></i>
              </button>
              <select class="font-size-select" id="fontSizeSelect">
                <option value="12px">12</option>
                <option value="14px" selected>14</option>
                <option value="16px">16</option>
                <option value="18px">18</option>
                <option value="20px">20</option>
                <option value="24px">24</option>
                <option value="28px">28</option>
                <option value="32px">32</option>
                <option value="36px">36</option>
              </select>
              <button class="btn-icon" id="increaseFontSize" title="放大字體">
                <i class="fas fa-plus"></i>
              </button>
            </div>
            <div class="group-label">大小</div>
          </div>

          <!-- 群組 3: 文字樣式 -->
          <div class="group">
            <div class="text-style-controls">
              <button class="btn-icon" id="toggleBold" title="粗體">
                <i class="fas fa-bold"></i>
              </button>
              <button class="btn-icon" id="toggleItalic" title="斜體">
                <i class="fas fa-italic"></i>
              </button>
              <button class="btn-icon" id="toggleUnderline" title="底線">
                <i class="fas fa-underline"></i>
              </button>
            </div>
            <div class="group-label">樣式</div>
          </div>

          <!-- 群組 4: 字體顏色 -->
          <div class="group">
            <div class="color-picker-container">
              <div class="color-palette">
                <div class="color-swatch" data-color="#000000" style="background: #000000;" title="黑色"></div>
                <div class="color-swatch" data-color="#FF0000" style="background: #FF0000;" title="紅色"></div>
                <div class="color-swatch" data-color="#0000FF" style="background: #0000FF;" title="藍色"></div>
                <div class="color-swatch" data-color="#008000" style="background: #008000;" title="綠色"></div>
                <div class="color-swatch" data-color="#FFA500" style="background: #FFA500;" title="橙色"></div>
                <div class="color-swatch" data-color="#800080" style="background: #800080;" title="紫色"></div>
                <div class="color-swatch" data-color="#808080" style="background: #808080;" title="灰色"></div>
                <div class="color-swatch custom-color-trigger" title="自訂顏色">
                  <i class="fas fa-palette"></i>
                </div>
              </div>
              <input type="color" class="font-color-picker" id="fontColorPicker" value="#000000" style="display: none;">
            </div>
            <div class="group-label">顏色</div>
          </div>

          <!-- 群組 5: 文字對齊 -->
          <div class="group">
            <div class="text-align-controls">
              <button class="btn-icon" id="alignLeft" title="靠左對齊">
                <i class="fas fa-align-left"></i>
              </button>
              <button class="btn-icon" id="alignCenter" title="置中對齊">
                <i class="fas fa-align-center"></i>
              </button>
              <button class="btn-icon" id="alignRight" title="靠右對齊">
                <i class="fas fa-align-right"></i>
              </button>
            </div>
            <div class="group-label">對齊</div>
          </div>
        </div>

        <!-- 模板 Tab 內容 (隱藏) -->
        <div class="toolbar-content" data-toolbar="template" style="display: none;">
          <!-- 群組 1: 版型選擇 -->
          <div class="group" style="position: relative; flex: 1; max-width: 600px;">
            <div class="style-gallery-container">
              <div class="style-gallery-box">
                <!-- 版型 1 -->
                <div class="style-card template-card" data-template="renderer-1">
                  <div class="template-preview">
                    <div class="preview-mini-page">
                      <div class="preview-sidebar preview-sidebar-right"></div>
                      <div class="preview-content">
                        <div class="preview-line preview-line-title"></div>
                        <div class="preview-line preview-line-short"></div>
                        <div class="preview-line preview-line-medium"></div>
                      </div>
                    </div>
                  </div>
                  <div class="style-name">版型一</div>
                </div>
                <!-- 版型 2 -->
                <div class="style-card template-card" data-template="renderer-2">
                  <div class="template-preview">
                    <div class="preview-mini-page">
                      <div class="preview-sidebar preview-sidebar-left"></div>
                      <div class="preview-content">
                        <div class="preview-line preview-line-title"></div>
                        <div class="preview-line preview-line-short"></div>
                        <div class="preview-line preview-line-medium"></div>
                      </div>
                    </div>
                  </div>
                  <div class="style-name">版型二</div>
                </div>
              </div>
              <!-- 捲動按鈕 -->
              <div class="gallery-scroll-btns">
                <div class="scroll-btn"><i class="fas fa-chevron-up"></i></div>
                <div class="scroll-btn"><i class="fas fa-chevron-down"></i></div>
              </div>
            </div>
            <div class="group-label">版型選擇</div>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * 綁定 Ribbon 事件
   */
  bindRibbonEvents: (ribbon) => {
    // 綁定 Tab 切換事件
    ribbon.querySelectorAll('.tab-item').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        PageEditor.switchRibbonTab(tabName, ribbon);
      });
    });

    // 🔥 綁定編輯工具事件
    ribbon.querySelectorAll('.edit-tools-controls .btn-icon').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tool = btn.dataset.tool;

        // 更新按鈕狀態
        ribbon.querySelectorAll('.edit-tools-controls .btn-icon').forEach(b => {
          b.classList.remove('active');
        });
        btn.classList.add('active');

        // 切換工具
        Interactions.switchTool(tool);
        console.log(`🔧 切換工具: ${tool}`);
      });
    });
  },

  /**
   * 綁定文字格式化控制元件
   * @param {HTMLElement} ribbon - Ribbon 容器
   */
  bindTextFormattingControls: (ribbon) => {
    // 保存選擇範圍的變數
    let savedSelection = null;

    // 保存當前選擇範圍
    const saveSelection = () => {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        savedSelection = selection.getRangeAt(0).cloneRange();
      }
    };

    // 恢復選擇範圍
    const restoreSelection = () => {
      if (savedSelection) {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedSelection);
      }
    };

    // 防止所有工具列按鈕偷走焦點
    ribbon.querySelectorAll('button, .btn-icon').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
      });
    });

    // 為下拉選單添加選擇保存/恢復
    ribbon.querySelectorAll('select').forEach(select => {
      select.addEventListener('mousedown', () => {
        saveSelection();
      });
      select.addEventListener('change', () => {
        setTimeout(() => {
          restoreSelection();
        }, 10);
      });
    });

    // 🔥 委託給各模組處理
    Font.bindControls(ribbon);
    FontSize.bindControls(ribbon);
    Style.bindControls(ribbon);
    Color.bindControls(ribbon);
    Alignment.bindControls(ribbon);
  },

  /**
   * 綁定模板選擇事件（代理到 Template）
   */
  bindTemplateSelection: (ribbon, container) => {
    Template.bindControls(ribbon, container);
  },

  /**
   * 切換 Ribbon Tab
   */
  switchRibbonTab: (tabName, ribbon) => {
    // 更新 Tab 狀態
    ribbon.querySelectorAll('.tab-item').forEach(tab => {
      tab.classList.remove('active');
      if (tab.dataset.tab === tabName) {
        tab.classList.add('active');
      }
    });

    // 更新工具列內容
    ribbon.querySelectorAll('.toolbar-content').forEach(content => {
      if (content.dataset.toolbar === tabName) {
        content.style.display = 'flex';
      } else {
        content.style.display = 'none';
      }
    });
  },

  /**
   * 鍵盤快捷鍵
   */
  handleKeyboardShortcut: (e) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'b') {
        e.preventDefault();
        Style.toggleBold();
      } else if (e.key === 'i') {
        e.preventDefault();
        Style.toggleItalic();
      } else if (e.key === 'u') {
        e.preventDefault();
        Style.toggleUnderline();
      }
    }
  },

  /**
   * 清除選擇標記（代理到 Editor）
   */
  clearSelection: (container) => {
    Editor.clearSelection(container);
  },

  // ---------------------------------
  // 進階編輯功能（代理到 Interactions）
  // ---------------------------------

  /**
   * 啟用頁面交互（包含元素選擇、拖拽等）
   */
  enablePageInteraction: (pageContent) => {
    Interactions.enablePageInteraction(pageContent);
  },

  /**
   * 選擇元素
   */
  selectElement: (element, container) => {
    Interactions.selectElement(element, container);
  },

  /**
   * 取消選擇元素
   */
  deselectElement: () => {
    Interactions.deselectElement();
  },

  /**
   * 刪除元素
   */
  deleteElement: (element) => {
    Interactions.deleteElement(element);
  },

  /**
   * 切換工具
   */
  switchTool: (tool) => {
    Interactions.switchTool(tool);
  }
};

// 暴露到全域
window.PageEditor = PageEditor;
