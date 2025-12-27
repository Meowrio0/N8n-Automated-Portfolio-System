/**
 * RendererTemplate2 - Template2 左側垂直欄版型
 * 從 n8n 接收 JSON 資料，渲染成 Template2 樣式的 A4 分頁
 * 特點：左側垂直邊欄、目錄頁、表格式簡歷
 */
const RendererTemplate2 = {
  // ---------------------------------
  // 1. 狀態屬性
  // ---------------------------------

  /** @type {boolean} - 標記 AI 結果是否已從 n8n 回傳 */
  isAiResultReady: false,

  /** @type {Object|null} - 儲存 n8n 回傳的 JSON 資料 */
  portfolioData: null,

  /** @type {boolean} - 標記分頁是否完成 */
  isPaginationComplete: false,

  // ---------------------------------
  // 2. 常數定義
  // ---------------------------------

  /** A4 頁面可用內容高度 (px) - 297mm - 40mm padding ≈ 257mm ≈ 971px @96dpi */
  MAX_PAGE_HEIGHT: 960,

  /** 安全邊距 (px) - 避免臨界情況 */
  SAFETY_BUFFER: 10,

  /** A4 頁面內容寬度 (px) - 扣除左側邊欄 80px */
  PAGE_CONTENT_WIDTH: 562,

  /** 圖片基礎路徑 */
  IMAGE_BASE_URL: "http://localhost:5678",

  /** 章節定義 - Template2 樣式 */
  SECTIONS: [
    { key: "projects", title: "專題作品", color: "bio", label: "專題" },
    { key: "essays", title: "小論文", color: "study", label: "論文" },
    { key: "awards", title: "競賽獲獎", color: "other", label: "競賽" },
    { key: "activities", title: "社團活動", color: "bio", label: "社團" },
    { key: "certifications", title: "證照檢定", color: "study", label: "證照" },
    { key: "experiences", title: "個人經歷", color: "other", label: "經歷" },
  ],

  /** 顏色定義 */
  COLORS: {
    resume: "#888",
    bio: "#3498db",
    study: "#2ecc71",
    other: "#e91e63",
  },

  // ---------------------------------
  // 3. 主要函式
  // ---------------------------------

  /**
   * 初始化函式
   */
  init: () => {
    console.log("Renderer-2 initialized (Template2 Style).");

    const previewBtn = document.getElementById("previewForm");
    if (previewBtn) {
      if (!previewBtn.classList.contains("position-relative")) {
        previewBtn.classList.add("position-relative");
      }
    }
  },

  /**
   * 接收並儲存 JSON 結果
   */
  setResult: (jsonData) => {
    if (!jsonData) {
      console.warn("setResult called with no data.");
      return;
    }

    console.log("═══════════════════════════════════════════════════════");
    console.log("📥 JSON DATA FROM N8N - RENDERER-2");
    console.log("═══════════════════════════════════════════════════════");

    let rawData = jsonData;

    // 處理數組格式
    if (Array.isArray(jsonData)) {
      console.log("✅ Detected array format, extracting first element");
      rawData = jsonData[0];
    }

    // 處理 portfolioData 包裹
    if (rawData && rawData.portfolioData) {
      console.log("✅ Detected portfolioData wrapper, unwrapping");
      rawData = rawData.portfolioData;
    }

    console.log("Raw data keys:", Object.keys(rawData));

    // 🔥 轉換 n8n 格式為標準格式
    const transformedData = RendererTemplate2.transformN8nData(rawData);

    RendererTemplate2.portfolioData = transformedData;
    RendererTemplate2.isAiResultReady = true;
    RendererTemplate2.isPaginationComplete = false;

    RendererTemplate2.showNotification();

    console.log("✅ Data stored and transformed. Ready to render.");
    console.log("Transformed data:", transformedData);
  },

  /**
   * 轉換 n8n 格式的數據為標準格式
   * 將 projects[0][proof] 格式轉換為 projects: [{title, text, images}]
   */
  transformN8nData: (rawData) => {
    const result = {
      personalInfo: {},
      profilePhoto: null,
      transcriptFiles: [],  // 🔥 添加成績單字段
      projects: [],
      essays: [],
      awards: [],
      activities: [],
      certifications: [],
      experiences: []
    };

    // 🔥 處理 personalInfo（從 profilePhoto.personalInfo 提取）
    if (rawData.profilePhoto && rawData.profilePhoto.personalInfo) {
      result.personalInfo = rawData.profilePhoto.personalInfo;
    }

    // 🔥 處理 profilePhoto（取第一張圖片路徑）
    if (rawData.profilePhoto && rawData.profilePhoto.storagePaths && rawData.profilePhoto.storagePaths.length > 0) {
      result.profilePhoto = rawData.profilePhoto.storagePaths[0];
    }

    // 🔥 處理 transcriptFiles（成績單圖片）
    if (rawData.transcriptFiles && rawData.transcriptFiles.storagePaths) {
      result.transcriptFiles = rawData.transcriptFiles.storagePaths;
      console.log("✅ Found transcriptFiles:", result.transcriptFiles.length);
    }

    // 🔥 動態解析所有章節數據 (projects, essays, awards, etc.)
    const sections = ['projects', 'essays', 'awards', 'activities', 'certifications', 'experiences'];

    sections.forEach(sectionName => {
      const items = {};

      // 查找所有屬於這個章節的鍵，例如 "projects[0][proof]"
      Object.keys(rawData).forEach(key => {
        const match = key.match(new RegExp(`^${sectionName}\\[(\\d+)\\]\\[(\\w+)\\]`));
        if (match) {
          const index = parseInt(match[1]);

          if (!items[index]) {
            items[index] = {
              title: `${sectionName} ${index + 1}`,
              text: '',
              images: []
            };
          }

          // 提取 text 和 storagePaths
          const itemData = rawData[key];
          if (itemData) {
            if (itemData.text) {
              items[index].text = itemData.text;
              // 🔥 從 text 中提取標題（取前30個字）
              items[index].title = itemData.text.substring(0, 30) + (itemData.text.length > 30 ? '...' : '');
            }
            if (itemData.storagePaths && Array.isArray(itemData.storagePaths)) {
              items[index].images = itemData.storagePaths;
            }
          }
        }
      });

      // 將 items 物件轉換為數組（按 index 排序）
      const sortedItems = Object.keys(items)
        .map(key => parseInt(key))
        .sort((a, b) => a - b)
        .map(index => items[index]);

      result[sectionName] = sortedItems;
    });

    console.log("📊 Transformed sections:", {
      projects: result.projects.length,
      essays: result.essays.length,
      awards: result.awards.length,
      activities: result.activities.length,
      certifications: result.certifications.length,
      experiences: result.experiences.length
    });

    return result;
  },

  /**
   * 修正圖片路徑
   */
  fixImagePath: (path) => {
    // 🔥 嚴格的類型檢查：確保 path 是字符串
    if (!path || typeof path !== 'string') {
      console.warn('⚠️ fixImagePath received invalid path:', path);
      return "";
    }

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }
    if (path.startsWith("/")) {
      return `${RendererTemplate2.IMAGE_BASE_URL}${path}`;
    }
    return `${RendererTemplate2.IMAGE_BASE_URL}/${path}`;
  },

  // ---------------------------------
  // 4. Template2 樣式區塊建立函式
  // ---------------------------------

  /**
   * 建立基本資料區塊（Template2 樣式）
   */
  createBasicInfoBlock: () => {
    const data = RendererTemplate2.portfolioData || {};
    const info = data.personalInfo || {};
    const photoPath = data.profilePhoto || "";

    const block = document.createElement("div");
    block.className = "content-section";

    // 🔥 照片 HTML（參考 renderer-1，簡化為純 object-cover）
    const photoHtml = photoPath
      ? `<img src="${RendererTemplate2.fixImagePath(photoPath)}" alt="${info.name}" class="w-full h-full object-cover" style="object-position: center 20%;" />`
      : `<span class="text-gray-500">頭像</span>`;

    // 🔥 動態生成表格內容（根據實際數據決定顯示哪些欄位）
    let tableRows = '';

    // 基本資料
    if (info.name) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 w-28 bg-gray-50 align-top">姓名</td>
          <td class="py-2 px-3 text-gray-800">${info.name}</td>
        </tr>`;
    }

    if (info.email) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">信箱</td>
          <td class="py-2 px-3 text-gray-800">${info.email}</td>
        </tr>`;
    }

    if (info.phone) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">電話</td>
          <td class="py-2 px-3 text-gray-800">${info.phone}</td>
        </tr>`;
    }

    if (info.currentSchool || info.currentGrade) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">學校</td>
          <td class="py-2 px-3 text-gray-800">${info.currentSchool || "-"} ${info.currentGrade || ""}</td>
        </tr>`;
    }

    // 專長/技能
    if (info.skills) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">專長</td>
          <td class="py-2 px-3 text-gray-800">${info.skills}</td>
        </tr>`;
    }

    // 興趣
    if (info.interests) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">興趣</td>
          <td class="py-2 px-3 text-gray-800">${info.interests}</td>
        </tr>`;
    }

    // 個人連結
    if (info.githubUrl || info.portfolioUrl || info.linkedinUrl) {
      tableRows += `
        <tr>
          <td class="py-2 px-3 font-bold text-gray-900 bg-gray-50 align-top">個人連結</td>
          <td class="py-2 px-3 text-gray-800">
            ${info.githubUrl ? `<a href="${info.githubUrl}" class="text-blue-600 hover:underline mr-3" target="_blank">GitHub</a>` : ''}
            ${info.portfolioUrl ? `<a href="${info.portfolioUrl}" class="text-blue-600 hover:underline mr-3" target="_blank">Portfolio</a>` : ''}
            ${info.linkedinUrl ? `<a href="${info.linkedinUrl}" class="text-blue-600 hover:underline" target="_blank">LinkedIn</a>` : ''}
          </td>
        </tr>`;
    }

    block.innerHTML = `
      <!-- 🔥 頭像區（水平居中） -->
      ${photoPath ? `
      <div class="flex justify-center mb-8">
        <div class="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-400 shadow-lg bg-gray-200 flex items-center justify-center">
          ${photoHtml}
        </div>
      </div>` : ''}

      <!-- 標題 -->
      <h2 class="text-2xl font-bold text-gray-700 mb-6 text-center border-b-2 border-dotted border-gray-300 pb-4">個人簡歷</h2>

      <!-- 基本資料表格 -->
      ${tableRows ? `
      <table class="w-full text-sm mb-6 border-collapse">
        <tbody class="divide-y divide-gray-200 border-t border-b border-gray-300">
          ${tableRows}
        </tbody>
      </table>` : ''}
    `;

    // 🔥 如果有成績單圖片，加入成績總覽（參考 renderer-1）
    if (data.transcriptFiles && data.transcriptFiles.length > 0) {
      const transcriptHtml = data.transcriptFiles.map(path =>
        `<img src="${RendererTemplate2.fixImagePath(path)}" alt="成績單" class="w-full rounded border border-gray-200 mb-4 shadow-sm" />`
      ).join('');

      block.innerHTML += `
        <h3 class="text-xl font-bold text-gray-700 mb-4 border-b-2 border-dotted border-gray-300 pb-2 inline-block">
          成績總覽
        </h3>
        <div class="mt-4">
          ${transcriptHtml}
        </div>
      `;
    }

    return block;
  },

  /**
   * 建立章節標題區塊（Template2 樣式）
   */
  createSectionTitleBlock: (section) => {
    const block = document.createElement("div");
    block.className = "border-l-4 pl-4 mb-6 mt-8";
    block.style.borderColor = RendererTemplate2.COLORS[section.color];

    const h3 = document.createElement("h3");
    h3.className = "m-0 text-2xl font-semibold text-gray-800";
    h3.textContent = section.title;

    block.appendChild(h3);
    return block;
  },

  /**
   * 建立章節項目區塊（含文字和圖片）
   * @param {Object} item - 項目資料
   * @param {string} sectionKey - 章節 key
   * @param {number} index - 項目索引
   * @param {Object|null} sectionHeader - 🔥 如果是第一個項目，傳入章節標題資訊
   */
  createItemBlock: (item, sectionKey, index, sectionHeader = null) => {
    const block = document.createElement("div");
    block.className = "mb-6";

    // 項目編號
    const itemNumber = `${index + 1}`;

    // 🔥 如果是第一個項目，加入章節大標題（參考 renderer-1）
    let sectionHeaderHtml = '';
    if (sectionHeader) {
      const sectionColor = RendererTemplate2.COLORS[sectionHeader.color] || '#4B5563';
      sectionHeaderHtml = `
        <div class="border-l-4 pl-4 mb-6 mt-2" style="border-color: ${sectionColor};">
          <h3 class="m-0 text-2xl font-semibold text-gray-800">${sectionHeader.title}</h3>
        </div>
      `;
    }

    // 文字內容
    const textHtml = item.text
      ? `<p class="text-sm text-gray-700 leading-relaxed mb-3">${item.text}</p>`
      : '';

    // 圖片內容（如果有） - 🔥 參考 renderer-1 的優雅排版
    let imagesHtml = '';
    if (item.images && item.images.length > 0) {
      const validPaths = item.images.filter(path => path);
      const totalImages = validPaths.length;

      if (totalImages > 0) {
        let rowsHtml = '';
        let i = 0;

        while (i < totalImages) {
          const remaining = totalImages - i;

          if (remaining === 1) {
            // 單張圖片：置中顯示，最大寬度 2/3
            rowsHtml += `
              <div class="flex justify-center">
                <div class="w-full md:w-2/3">
                  <img src="${RendererTemplate2.fixImagePath(validPaths[i])}"
                       alt="證明文件"
                       class="w-full rounded border border-gray-200 shadow-sm"
                       loading="lazy">
                </div>
              </div>
            `;
            i += 1;
          } else {
            // 兩張並列：各佔 50%
            rowsHtml += `
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <img src="${RendererTemplate2.fixImagePath(validPaths[i])}"
                       alt="證明文件"
                       class="w-full rounded border border-gray-200 shadow-sm"
                       loading="lazy">
                </div>
                <div>
                  <img src="${RendererTemplate2.fixImagePath(validPaths[i + 1])}"
                       alt="證明文件"
                       class="w-full rounded border border-gray-200 shadow-sm"
                       loading="lazy">
                </div>
              </div>
            `;
            i += 2;
          }
        }

        imagesHtml = `<div class="space-y-4 mt-4">${rowsHtml}</div>`;
      }
    }

    block.innerHTML = `
      ${sectionHeaderHtml}
      <div class="pb-4">
        <div class="flex gap-4">
          <div class="flex-shrink-0 w-12 text-center font-bold text-gray-600 text-lg">${itemNumber}</div>
          <div class="flex-1">
            ${textHtml}
            ${imagesHtml}
          </div>
        </div>
      </div>
    `;

    return block;
  },

  /**
   * 建立目錄頁（第一頁）
   */
  createTocPage: () => {
    const page = RendererTemplate2.createNewA4Page(1);
    const content = page.querySelector(".page-content");

    const data = RendererTemplate2.portfolioData || {};

    // 標題
    const title = document.createElement("h1");
    title.className = "text-5xl mb-10 text-gray-700 font-bold";
    title.textContent = "目錄";
    content.appendChild(title);

    // 說明文字
    const desc = document.createElement("p");
    desc.className = "text-gray-600 mb-8 text-sm";
    desc.textContent = "本文件包含以下內容：";
    content.appendChild(desc);

    // 目錄列表
    const list = document.createElement("ul");
    list.className = "list-none mt-10";

    let sectionNumber = 1;
    const numberLabels = ["壹", "貳", "參", "肆", "伍", "陸", "柒"];

    // 基本資料
    const tocItem1 = RendererTemplate2.createTocItem("個人簡歷", "2", sectionNumber - 1);
    list.appendChild(tocItem1);
    sectionNumber++;

    // 其他章節
    RendererTemplate2.SECTIONS.forEach((section) => {
      const items = data[section.key];
      if (items && items.length > 0) {
        const label = numberLabels[sectionNumber - 1] || sectionNumber;
        const tocItem = RendererTemplate2.createTocItem(`${label}、${section.title}`, "-", sectionNumber - 1);
        list.appendChild(tocItem);
        sectionNumber++;
      }
    });

    content.appendChild(list);

    return page;
  },

  /**
   * 建立目錄項目
   */
  createTocItem: (title, pageNum, index) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center py-4 border-b border-gray-200 hover:bg-gray-50";

    const titleSpan = document.createElement("span");
    titleSpan.className = "text-lg font-medium text-gray-700";
    titleSpan.textContent = title;

    const pageSpan = document.createElement("span");
    pageSpan.className = "text-lg font-bold text-gray-500 toc-page-num";
    pageSpan.textContent = pageNum;
    pageSpan.dataset.sectionIndex = index;

    li.appendChild(titleSpan);
    li.appendChild(pageSpan);

    return li;
  },

  /**
   * 🔥 收集所有內容區塊（參考 renderer-1 的做法）
   * 🔥 注意：不再包含基本資料區塊，因為已獨立成頁
   * 🔥 章節標題合併到第一個項目中，避免標題和內容分離
   */
  collectContentBlocks: () => {
    const data = RendererTemplate2.portfolioData;
    const blocks = [];

    // 🔥 跳過基本資料區塊（已經在 renderAndPaginate 中獨立成頁）

    // 各章節內容
    RendererTemplate2.SECTIONS.forEach((section) => {
      const items = data[section.key];
      if (items && items.length > 0) {
        // 🔥 不再獨立建立章節標題區塊，而是合併到第一個項目

        // 各項目 - 🔥 第一個項目時傳入章節標題
        items.forEach((item, index) => {
          const sectionHeader = index === 0 ? section : null; // 🔥 只有第一個項目才有章節標題
          const itemBlock = RendererTemplate2.createItemBlock(
            item,
            section.key,
            index,
            sectionHeader  // 🔥 傳遞章節標題給第一個項目
          );

          // 🔥 只有第一個項目標記為章節開始
          if (index === 0) {
            itemBlock.dataset.sectionKey = section.key;
          }

          blocks.push({
            block: itemBlock,
            sectionKey: index === 0 ? section.key : null,
            isFirstOfSection: index === 0
          });
        });
      }
    });

    console.log(`📦 Collected ${blocks.length} content blocks (section titles merged)`);
    return blocks;
  },

  /**
   * 🔥 嘗試拆分文字區塊（智能換頁）
   * @param {HTMLElement} block - 要拆分的區塊
   * @param {HTMLElement} lab - 測量實驗室
   * @param {number} remainingHeight - 當前頁剩餘高度
   * @returns {Object|null} - { firstPart, secondPart } 或 null（無法拆分）
   */
  trySplitTextBlock: (block, lab, remainingHeight) => {
    // 檢查是否包含文字段落
    const paragraphs = block.querySelectorAll('p');
    if (paragraphs.length === 0) return null;
    if (paragraphs.length === 1) return null; // 單段無法拆分

    console.log(`   🔍 Found ${paragraphs.length} paragraphs, attempting split...`);

    // 🔥 找到包含段落的容器（通常是 .flex-1）
    const contentContainer = block.querySelector('.flex-1');
    if (!contentContainer) {
      console.log(`   ⚠️ No .flex-1 container found`);
      return null;
    }

    // 克隆整個 block 用於測試
    const testBlock = block.cloneNode(true);
    lab.innerHTML = '';
    lab.appendChild(testBlock);

    const testContentContainer = testBlock.querySelector('.flex-1');
    const testParagraphs = Array.from(testContentContainer.querySelectorAll('p'));

    // 逐段測試高度，找到拆分點
    let splitPoint = -1;
    let accumulatedHeight = 0;

    // 先測量編號等固定元素的高度
    const numberDiv = testBlock.querySelector('.flex-shrink-0');
    const baseHeight = numberDiv ? RendererTemplate2.getFullHeight(numberDiv) : 0;

    for (let i = 0; i < testParagraphs.length; i++) {
      // 創建臨時測試容器，包含前 i+1 個段落
      const tempContainer = testContentContainer.cloneNode(false);
      for (let j = 0; j <= i; j++) {
        tempContainer.appendChild(testParagraphs[j].cloneNode(true));
      }

      // 測量高度
      testContentContainer.innerHTML = '';
      testContentContainer.appendChild(tempContainer.cloneNode(true));
      const testHeight = RendererTemplate2.getFullHeight(testBlock);

      console.log(`   📏 Testing ${i + 1} paragraphs: height = ${testHeight}px, remaining = ${remainingHeight}px`);

      if (testHeight <= remainingHeight) {
        splitPoint = i;
        accumulatedHeight = testHeight;
      } else {
        break;
      }
    }

    // 如果找不到拆分點，或者拆分點是最後一段，返回 null
    if (splitPoint < 0 || splitPoint >= testParagraphs.length - 1) {
      console.log(`   ⚠️ Cannot split: splitPoint = ${splitPoint}`);
      return null;
    }

    console.log(`   ✂️ Split point found at paragraph ${splitPoint + 1}`);

    // 🔥 創建兩個部分
    const firstPart = block.cloneNode(true);
    const secondPart = block.cloneNode(true);

    // 修改 firstPart：只保留前 splitPoint+1 個段落
    const firstContainer = firstPart.querySelector('.flex-1');
    const firstParagraphs = Array.from(firstContainer.querySelectorAll('p'));
    firstParagraphs.forEach((p, index) => {
      if (index > splitPoint) {
        p.remove();
      }
    });

    // 修改 secondPart：只保留後面的段落
    const secondContainer = secondPart.querySelector('.flex-1');
    const secondParagraphs = Array.from(secondContainer.querySelectorAll('p'));
    secondParagraphs.forEach((p, index) => {
      if (index <= splitPoint) {
        p.remove();
      }
    });

    // 清理空的圖片容器（如果有）
    const firstImages = firstPart.querySelector('.space-y-4.mt-4');
    const secondImages = secondPart.querySelector('.space-y-4.mt-4');

    // 圖片通常在最後，如果有拆分，第一部分可能不需要顯示圖片
    // 這裡簡單處理：如果第二部分有內容，圖片放在第二部分
    if (firstImages && secondContainer.children.length > 0) {
      firstImages.remove();
    }

    return { firstPart, secondPart };
  },

  /**
   * 🔥 從 JSON 渲染並分頁（參考 renderer-1 的成功做法）
   */
  renderAndPaginate: async () => {
    console.log("🧪 ═══════════════════════════════════════════════════════");
    console.log("🧪 RENDER & PAGINATE - RENDERER-2 (Template2 Style)");
    console.log("🧪 ═══════════════════════════════════════════════════════");

    const pages = [];
    let pageCount = 0;

    // 章節頁碼追蹤 Map
    const sectionPageMap = {};

    // 1. 目錄頁
    pageCount++;
    const tocPage = RendererTemplate2.createTocPage();
    tocPage.classList.add("no-page-number");
    pages.push(tocPage);
    console.log(`📄 Page ${pageCount}: TOC page`);

    // 2. 🔥 個人簡歷頁（獨立成頁）
    pageCount++;
    const resumePage = RendererTemplate2.createNewA4Page(pageCount, { currentSection: null });
    const resumeContent = resumePage.querySelector(".page-content");
    const resumeBlock = RendererTemplate2.createBasicInfoBlock();
    resumeContent.appendChild(resumeBlock);
    pages.push(resumePage);
    console.log(`📄 Page ${pageCount}: Resume page (個人簡歷)`);

    // 3. 收集內容區塊（排除個人簡歷區塊，因為已經獨立成頁）
    const contentBlocks = RendererTemplate2.collectContentBlocks();

    // 3. 🔥 建立測量實驗室（完整模擬 A4 頁面）
    const labPage = document.createElement("div");
    labPage.id = "pagination-lab-page";
    labPage.className = "a4-page";
    labPage.style.cssText = `
      position: absolute;
      left: -9999px;
      top: 0;
      visibility: hidden;
      width: 794px;
      padding: 75px;
      box-sizing: border-box;
    `;

    const lab = document.createElement("div");
    lab.id = "pagination-lab";
    lab.className = "page-content";
    lab.style.cssText = `
      width: ${RendererTemplate2.PAGE_CONTENT_WIDTH}px;
    `;

    labPage.appendChild(lab);
    document.body.appendChild(labPage);

    // 4. 測量每個區塊高度
    contentBlocks.forEach(({ block }) => {
      lab.appendChild(block.cloneNode(true));
    });

    // 等待圖片載入
    console.log("⏳ Waiting for images to load...");
    await RendererTemplate2.waitForImages(lab);
    console.log("✅ All images loaded");

    const measuredBlocks = [];
    const effectiveMaxHeight = RendererTemplate2.MAX_PAGE_HEIGHT - RendererTemplate2.SAFETY_BUFFER;

    Array.from(lab.children).forEach((blockEl, index) => {
      const fullHeight = RendererTemplate2.getFullHeight(blockEl);
      const offsetHeight = blockEl.offsetHeight;
      const style = window.getComputedStyle(blockEl);
      const marginTop = parseFloat(style.marginTop) || 0;
      const marginBottom = parseFloat(style.marginBottom) || 0;

      // 檢查是否超出頁面高度
      if (fullHeight > effectiveMaxHeight) {
        console.warn(`   ⚠️ Block ${index + 1} is TOO TALL!`);
        console.warn(`      Full height: ${fullHeight}px (offset: ${offsetHeight}px + margins: ${marginTop}+${marginBottom}px)`);
        console.warn(`      Max allowed: ${effectiveMaxHeight}px`);
      }

      measuredBlocks.push({
        block: contentBlocks[index].block,
        height: fullHeight,
        sectionKey: contentBlocks[index].sectionKey,
        isFirstOfSection: contentBlocks[index].isFirstOfSection,
      });
      console.log(`   Block ${index + 1}: ${fullHeight}px${contentBlocks[index].sectionKey ? ` [Section: ${contentBlocks[index].sectionKey}]` : ""}`);
    });

    // 5. 🔥 動態分頁
    let currentPage = null;
    let currentContentArea = null;
    let currentHeight = 0;
    let currentSectionKey = null;

    console.log("");
    console.log("📄 Starting content pagination...");
    console.log(`   MAX_PAGE_HEIGHT: ${RendererTemplate2.MAX_PAGE_HEIGHT}px`);
    console.log(`   SAFETY_BUFFER: ${RendererTemplate2.SAFETY_BUFFER}px`);
    console.log(`   Effective max height: ${effectiveMaxHeight}px`);

    measuredBlocks.forEach(({ block, height, sectionKey, isFirstOfSection }, index) => {
      // 更新當前章節
      if (sectionKey) {
        currentSectionKey = sectionKey;
      }

      // 🔥 檢查是否需要拆分（block 超過剩餘空間但當前頁不是空的）
      const remainingSpace = effectiveMaxHeight - currentHeight;
      const needsSplit = currentHeight > 0 && currentHeight + height > effectiveMaxHeight;

      if (needsSplit) {
        // 🔥 嘗試智能拆分文字塊
        console.log(`   🔄 Attempting to split block ${index + 1} (height: ${height}px, remaining: ${remainingSpace}px)`);
        const splitResult = RendererTemplate2.trySplitTextBlock(block, lab, remainingSpace);

        if (splitResult) {
          // 成功拆分！第一部分放在當前頁，第二部分放在下一頁
          console.log(`   ✂️ Block ${index + 1} split successfully!`);

          // 第一部分加入當前頁
          currentContentArea.appendChild(splitResult.firstPart);
          console.log(`   📄 First part → Page ${pageCount}`);

          // 保存當前頁並創建新頁
          pages.push(currentPage);
          pageCount++;
          currentPage = RendererTemplate2.createNewA4Page(pageCount, {
            currentSection: currentSectionKey
          });
          currentContentArea = currentPage.querySelector(".page-content");
          currentHeight = 0;
          console.log(`   📄 Created new page ${pageCount} for second part`);

          // 第二部分加入新頁
          currentContentArea.appendChild(splitResult.secondPart);

          // 測量第二部分的實際高度
          lab.innerHTML = '';
          lab.appendChild(splitResult.secondPart.cloneNode(true));
          const secondPartHeight = RendererTemplate2.getFullHeight(lab.firstElementChild);
          currentHeight = secondPartHeight;

          console.log(`   📄 Second part → Page ${pageCount} (height: ${secondPartHeight}px)`);
          return; // 處理完成，跳過後續邏輯
        } else {
          console.log(`   ⚠️ Cannot split block ${index + 1}, moving entire block to next page`);
        }
      }

      // 需要新頁面？（整個 block 移動）
      if (
        !currentPage ||
        (currentHeight + height > effectiveMaxHeight && currentHeight > 0)
      ) {
        // 保存當前頁面
        if (currentPage && currentContentArea.children.length > 0) {
          pages.push(currentPage);
        }

        // 建立新頁面（帶 Sidebar）
        pageCount++;
        currentPage = RendererTemplate2.createNewA4Page(pageCount, {
          currentSection: currentSectionKey
        });
        currentContentArea = currentPage.querySelector(".page-content");
        currentHeight = 0;
        console.log(`   📄 Created content page ${pageCount} [Section: ${currentSectionKey}]`);
      }

      // 🔥 追蹤章節首次出現的頁碼
      if (sectionKey && isFirstOfSection && !sectionPageMap[sectionKey]) {
        sectionPageMap[sectionKey] = pageCount;
        console.log(`   📌 Section "${sectionKey}" starts at page ${pageCount}`);
      }

      // 加入區塊
      const blockClone = block.cloneNode(true);
      currentContentArea.appendChild(blockClone);
      currentHeight += height;
      console.log(
        `   Block ${index + 1} → Page ${pageCount} | used: ${currentHeight}px | remaining: ${effectiveMaxHeight - currentHeight}px`
      );
    });

    // 保存最後一頁
    if (currentPage && currentContentArea && currentContentArea.children.length > 0) {
      pages.push(currentPage);
    }

    // 清理實驗室
    document.body.removeChild(labPage);

    // 🔥 更新所有頁面的頁碼
    const totalPages = pages.length;
    pages.forEach((page, index) => {
      const pageNumEl = page.querySelector(".page-number");
      if (pageNumEl) {
        if (page.classList.contains("no-page-number")) {
          pageNumEl.style.display = "none";
        } else {
          pageNumEl.textContent = `- ${index + 1} / ${totalPages} -`;
        }
      }
    });

    // 🔥 更新目錄頁的頁碼
    RendererTemplate2.updateTocPageNumbers(tocPage, sectionPageMap);

    console.log("");
    console.log("🧪 ═══════════════════════════════════════════════════════");
    console.log(`🧪 PAGINATION COMPLETE: ${pages.length} pages created`);
    console.log("🧪 Section page map:", sectionPageMap);
    console.log("🧪 ═══════════════════════════════════════════════════════");

    return pages;
  },

  /**
   * 🔥 更新目錄頁的章節頁碼
   */
  updateTocPageNumbers: (tocPage, sectionPageMap) => {
    console.log("📑 Updating TOC page numbers...");

    const tocItems = tocPage.querySelectorAll(".toc-page-num[data-section-index]");
    const sections = ["basicInfo", ...RendererTemplate2.SECTIONS.map(s => s.key)];

    tocItems.forEach((pageNumEl) => {
      const sectionIndex = parseInt(pageNumEl.dataset.sectionIndex);
      const sectionKey = sections[sectionIndex];

      if (sectionPageMap[sectionKey]) {
        pageNumEl.textContent = sectionPageMap[sectionKey];
        console.log(`   📌 ${sectionKey} → page ${sectionPageMap[sectionKey]}`);
      }
    });
  },

  /**
   * 🔥 精確測量元素高度（包含 margin）
   */
  getFullHeight: (element) => {
    const style = window.getComputedStyle(element);
    const marginTop = parseFloat(style.marginTop) || 0;
    const marginBottom = parseFloat(style.marginBottom) || 0;
    const fullHeight = element.offsetHeight + marginTop + marginBottom;
    return fullHeight;
  },

  /**
   * 🔥 等待所有圖片載入完成
   */
  waitForImages: (container) => {
    const images = container.querySelectorAll("img");
    const promises = Array.from(images).map((img, index) => {
      return new Promise((resolve) => {
        if (img.complete && img.naturalHeight !== 0) {
          resolve();
        } else {
          img.onload = () => resolve();
          img.onerror = () => {
            console.warn(`   ⚠️ Image ${index + 1} failed to load:`, img.src);
            resolve();
          };
        }
      });
    });
    return Promise.all(promises);
  },

  /**
   * 🔥 建立新的 A4 頁面（Template2 樣式）
   */
  createNewA4Page: (pageNumber = 1, options = {}) => {
    const { currentSection = null } = options;

    const page = document.createElement("div");
    page.className = "a4-page relative";  // 🔥 移除 flex
    page.dataset.pageNumber = pageNumber;

    // 🔥 左側垂直邊欄（使用絕對定位）
    const sidebar = RendererTemplate2.createSidebar(currentSection);
    page.appendChild(sidebar);

    // 🔥 主要內容區（左側留空給 Sidebar）
    const content = document.createElement("div");
    content.className = "page-content";  // 🔥 移除 flex-1 和 p-16
    content.style.paddingLeft = "100px";  // 🔥 左側留空給 80px 的 Sidebar + 20px 間距
    page.appendChild(content);

    // 🔥 頁碼（底部居中）- 在扣除 sidebar 後的內容區域中置中
    const pageNum = document.createElement("div");
    pageNum.className = "page-number";
    pageNum.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 80px;
      right: 0;
      display: flex;
      justify-content: center;
      align-items: center;
      font-size: 12px;
      color: #666;
      z-index: 100;
      pointer-events: none;
    `;
    pageNum.textContent = `${pageNumber}`;
    page.appendChild(pageNum);  // 🔥 加到 page，不是 content

    return page;
  },

  /**
   * 🔥 建立左側垂直邊欄
   */
  createSidebar: (currentSection = null) => {
    const data = RendererTemplate2.portfolioData || {};
    const info = data.personalInfo || {};

    const sidebar = document.createElement("div");
    sidebar.className = "bg-gray-100 border-r-2 border-dotted border-gray-400 flex flex-col items-center pt-12 px-2";
    // 🔥 使用絕對定位，固定在左側
    sidebar.style.cssText = `
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 80px;
      z-index: 10;
    `;

    // 學校科系
    const school = document.createElement("div");
    school.className = "text-gray-600 text-xs font-medium tracking-wide mb-1";
    school.style.writingMode = "vertical-rl";
    school.textContent = info.appliedMajor || "科系";
    sidebar.appendChild(school);

    // 申請學校
    const college = document.createElement("div");
    college.className = "text-gray-400 text-xs mb-10";
    college.style.writingMode = "vertical-rl";
    college.textContent = info.appliedSchool || "學校";
    sidebar.appendChild(college);

    // 姓名
    const name = document.createElement("div");
    name.className = "mb-10 text-base font-bold tracking-wide";
    name.style.writingMode = "vertical-rl";
    name.textContent = info.name || "姓名";
    sidebar.appendChild(name);

    // 章節按鈕
    const sections = [
      { key: 'basicInfo', label: '簡歷', color: 'resume' },
      ...RendererTemplate2.SECTIONS.map(s => ({
        key: s.key,
        label: s.label,
        color: s.color
      }))
    ];

    sections.forEach(section => {
      // 檢查該章節是否有資料
      const hasData = section.key === 'basicInfo' || (data[section.key] && data[section.key].length > 0);
      if (!hasData) return; // 跳過沒有資料的章節

      const isActive = section.key === currentSection;
      const colorClass = section.color;

      const button = document.createElement("div");
      button.className = `w-9 py-4 rounded-full border flex items-center justify-center text-xs tracking-wide mb-3 shadow-sm`;
      button.style.writingMode = "vertical-rl";
      button.textContent = section.label;

      if (isActive) {
        button.className += ` border-${colorClass} bg-${colorClass} text-white`;
        button.style.backgroundColor = RendererTemplate2.COLORS[colorClass];
        button.style.borderColor = RendererTemplate2.COLORS[colorClass];
      } else {
        button.className += " border-gray-300 bg-white text-gray-500";
      }

      sidebar.appendChild(button);
    });

    return sidebar;
  },

  // ---------------------------------
  // 6. UI 函式
  // ---------------------------------

  /**
   * 顯示紅點通知
   */
  showNotification: () => {
    const previewBtn = document.getElementById("previewForm");
    if (!previewBtn) return;

    let notificationDot = previewBtn.querySelector(".notification-dot");
    if (!notificationDot) {
      notificationDot = document.createElement("span");
      notificationDot.className = "position-absolute top-0 start-100 translate-middle p-2 bg-danger border border-light rounded-circle notification-dot";

      const innerSpan = document.createElement("span");
      innerSpan.className = "visually-hidden";
      innerSpan.textContent = "New alerts";

      notificationDot.appendChild(innerSpan);
      previewBtn.classList.add("position-relative");
      previewBtn.appendChild(notificationDot);
    }

    notificationDot.classList.remove("d-none");
  },

  /**
   * 顯示預覽 Modal
   */
  displayPreview: async () => {
    const modalElement = document.getElementById("previewModal");
    if (!modalElement) {
      console.error("❌ previewModal not found in HTML");
      alert("找不到預覽視窗，請重新整理頁面");
      return;
    }

    const modal = new bootstrap.Modal(modalElement);
    const modalBody = document.getElementById("previewContent");
    const modalFooter = modalElement.querySelector(".modal-footer");

    if (!modalBody) {
      console.error("❌ previewContent not found");
      return;
    }

    // 🔥 設定 Modal Body 樣式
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

    modalBody.innerHTML = '<div class="text-center p-5"><div class="spinner-border" role="status"></div><p class="mt-3">正在渲染頁面...</p></div>';
    modal.show();

    try {
      const pages = await RendererTemplate2.renderAndPaginate();

      modalBody.innerHTML = "";
      pages.forEach((page) => {
        modalBody.appendChild(page);
      });

      RendererTemplate2.isPaginationComplete = true;

      console.log("✅ Modal display complete");

      // 🎨 自動顯示工具列
      if (window.PageEditor && typeof window.PageEditor.showToolbarOnly === 'function') {
        setTimeout(() => {
          window.PageEditor.showToolbarOnly(modalBody);
          console.log("🎨 工具列已自動顯示");
        }, 100);
      }
    } catch (error) {
      console.error("❌ Render error:", error);
      modalBody.innerHTML = `
        <div class="text-center p-5">
          <i class="fas fa-exclamation-triangle text-warning fa-3x mb-3"></i>
          <p class="text-white">渲染處理失敗</p>
          <p class="text-white-50 small">${error.message}</p>
        </div>
      `;
    }

    // 設定 Footer 按鈕
    modalFooter.innerHTML = `
      <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">關閉</button>
      <button type="button" class="btn btn-success" id="downloadPdfBtn">
        <i class="fas fa-file-pdf me-1"></i>下載為 PDF
      </button>
    `;

    // 綁定下載 PDF 按鈕
    modalFooter
      .querySelector("#downloadPdfBtn")
      .addEventListener("click", RendererTemplate2.downloadAsPDF);

    // 隱藏紅點
    const previewBtn = document.getElementById("previewForm");
    const notificationDot = previewBtn?.querySelector(".notification-dot");
    if (notificationDot) {
      notificationDot.classList.add("d-none");
    }
  },

  /**
   * displayAiResultInModal 別名（兼容性）
   */
  displayAiResultInModal: async () => {
    return RendererTemplate2.displayPreview();
  },

  /**
   * 下載為 PDF
   */
  downloadAsPDF: async () => {
    if (!window.PDFExporter) {
      alert("PDF 導出模組未載入，請重新整理頁面");
      console.error("❌ PDFExporter module not loaded");
      return;
    }

    const container = document.getElementById("previewContent");
    if (!container) {
      alert("找不到可下載的內容");
      return;
    }

    await window.PDFExporter.exportToPDF(container);
  },
};

// 暴露到全域（使用獨立名稱避免衝突）
window.RendererTemplate2 = RendererTemplate2;

// 🔥 為了向後兼容，如果沒有 LayoutManager，就直接掛到 ResultHandler
if (!window.LayoutManager) {
  window.ResultHandler = RendererTemplate2;
}

console.log('✅ renderer-2.js loaded (Template2 with pagination)');
