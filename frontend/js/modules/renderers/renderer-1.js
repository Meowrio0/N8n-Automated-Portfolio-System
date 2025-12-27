/**
 * RendererTemplate1 - Template1 經典右側欄版型
 * 從 n8n 接收 JSON 資料，渲染成 A4 分頁
 */
const RendererTemplate1 = {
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

  /** A4 頁面內容寬度 (px) - 210mm - 40mm padding = 170mm ≈ 642px @96dpi */
  PAGE_CONTENT_WIDTH: 642,

  /** 圖片基礎路徑 (nginx) */
  IMAGE_BASE_URL: "http://localhost:5678",  // nginx 提供的圖片服務

  /** 章節定義 */
  SECTIONS: [
    { key: "projects", title: "專題/作品", icon: "fa-project-diagram", pattern: "projects[{index}][proof]" },
    { key: "essays", title: "小論文/心得", icon: "fa-pen-fancy", pattern: "essays[{index}][proofs][]" },
    { key: "awards", title: "競賽/獲獎", icon: "fa-trophy", pattern: "awards[{index}][proofs][]" },
    { key: "activities", title: "社團/活動", icon: "fa-users", pattern: "activities[{index}][proofs][]" },
    { key: "certifications", title: "證照/檢定", icon: "fa-certificate", pattern: "certifications[{index}][proofs][]" },
    { key: "experiences", title: "個人經歷", icon: "fa-briefcase", pattern: "experiences[{index}][proofs][]" },
  ],

  // ---------------------------------
  // 3. 主要函式
  // ---------------------------------

  /**
   * 初始化函式
   */
  init: () => {
    console.log("ResultHandler initialized (JSON Edition).");

    const previewBtn = document.getElementById("previewForm");
    if (previewBtn) {
      if (!previewBtn.classList.contains("position-relative")) {
        previewBtn.classList.add("position-relative");
      }
    }

    if (typeof html2pdf === "undefined") {
      console.warn("html2pdf library not loaded. PDF download will not work.");
    }
  },

  /**
   * 接收並儲存 JSON 結果
   * @param {Object|Array} jsonData - 從 n8n 收到的 JSON 資料
   */
  setResult: (jsonData) => {
    if (!jsonData) {
      console.warn("setResult called with no data.");
      return;
    }

    console.log("═══════════════════════════════════════════════════════");
    console.log("📥 JSON DATA FROM N8N - JSON EDITION");
    console.log("═══════════════════════════════════════════════════════");

    // 🔥 支援三種格式：
    // 1. 數組包裹: [{portfolioData: {...}}]
    // 2. 直接是 portfolioData: {portfolioData: {...}}
    // 3. 直接是數據: {...}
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

    // 🔥 解析實際的 n8n 結構
    const parsedData = RendererTemplate1.parseN8nData(rawData);
    console.log("Parsed data:", parsedData);

    RendererTemplate1.isAiResultReady = true;
    RendererTemplate1.isPaginationComplete = false;
    RendererTemplate1.portfolioData = parsedData;

    RendererTemplate1.showNotification();
    console.log("✅ JSON data stored. Ready for rendering.");
  },

  /**
   * 🔥 解析 n8n 回傳的特殊結構
   * @param {Object} rawData - 原始資料
   * @returns {Object} - 標準化後的資料
   */
  parseN8nData: (rawData) => {
    const result = {
      personalInfo: {},
      profilePhoto: null,
      transcriptFiles: [],
      projects: [],
      essays: [],
      awards: [],
      activities: [],
      certifications: [],
      experiences: [],
    };

    // 1. 解析 personalInfo (在 profilePhoto 裡面)
    if (rawData.profilePhoto && rawData.profilePhoto.personalInfo) {
      result.personalInfo = rawData.profilePhoto.personalInfo;
      console.log("✅ Found personalInfo in profilePhoto");
    }

    // 2. 解析 profilePhoto
    if (rawData.profilePhoto && rawData.profilePhoto.storagePaths && rawData.profilePhoto.storagePaths.length > 0) {
      result.profilePhoto = rawData.profilePhoto.storagePaths[0];
      console.log("✅ Found profilePhoto:", result.profilePhoto);
    }

    // 3. 解析 transcriptFiles
    if (rawData.transcriptFiles && rawData.transcriptFiles.storagePaths) {
      result.transcriptFiles = rawData.transcriptFiles.storagePaths;
      console.log("✅ Found transcriptFiles:", result.transcriptFiles.length);
    }

    // 4. 解析各章節 (projects[0][proof], essays[0][proofs][], etc.)
    RendererTemplate1.SECTIONS.forEach((section) => {
      const items = [];
      let index = 0;

      while (true) {
        const key = section.pattern.replace("{index}", index);
        const item = rawData[key];

        if (!item) break;

        items.push({
          text: item.text || "",
          storagePaths: item.storagePaths || [],
          index: index,
        });

        index++;
      }

      result[section.key] = items;
      console.log(`✅ Found ${section.key}: ${items.length} items`);
    });

    return result;
  },

  // ---------------------------------
  // 4. 渲染函式
  // ---------------------------------

  /**
   * 修正圖片路徑
   * @param {string} path - 原始路徑
   * @returns {string} - 修正後的完整 URL
   */
  fixImagePath: (path) => {
    if (!path) {
      console.log("🖼️  fixImagePath: empty path");
      return "";
    }
    if (path.startsWith("http")) {
      console.log("🖼️  fixImagePath: already full URL:", path);
      return path;
    }
    if (path.startsWith("data:")) {
      console.log("🖼️  fixImagePath: data URL");
      return path;
    }

    let cleanPath = path.replace(/^\.\.?\/?/, "");
    if (!cleanPath.startsWith("/")) cleanPath = "/" + cleanPath;
    const finalUrl = RendererTemplate1.IMAGE_BASE_URL + cleanPath;
    console.log(`🖼️  fixImagePath: "${path}" → "${finalUrl}"`);
    return finalUrl;
  },

  /**
   * 建立封面頁 HTML
   * @returns {HTMLElement}
   */
  createCoverPage: () => {
    const data = RendererTemplate1.portfolioData || {};
    const info = data.personalInfo || {};

    console.log("📸 Creating template1-style cover page");

    const page = RendererTemplate1.createNewA4Page(1);
    page.classList.add("cover-page");
    const content = page.querySelector(".page-content");

    // 🎯 動態生成目錄項目（先用 p.- 佔位，稍後會更新）
    let tocItems = '<li class="flex justify-between" data-section-key="basicInfo"><span>I. 個人簡歷</span> <span class="toc-page-num">p.-</span></li>';
    let sectionNumber = 2;

    if (data && RendererTemplate1.SECTIONS) {
      RendererTemplate1.SECTIONS.forEach((section) => {
        const items = data[section.key];
        if (items && items.length > 0) {
          const romanNum = ['II', 'III', 'IV', 'V', 'VI', 'VII'][sectionNumber - 2] || sectionNumber;
          tocItems += `<li class="flex justify-between" data-section-key="${section.key}"><span>${romanNum}. ${section.title}</span> <span class="toc-page-num">p.-</span></li>`;
          sectionNumber++;
        }
      });
    }

    // 🔥 左側裝飾線直接加到 page 中（模仿 template1.html）
    const decorLine1 = document.createElement('div');
    decorLine1.className = 'absolute left-10 top-10 bottom-10 w-1 bg-teal-600';
    decorLine1.style.zIndex = '1';
    page.appendChild(decorLine1);

    const decorLine2 = document.createElement('div');
    decorLine2.className = 'absolute left-12 top-10 bottom-10 w-0.5 bg-teal-200';
    decorLine2.style.zIndex = '1';
    page.appendChild(decorLine2);

    // 設定內容區為 flex 佈局
    content.className = 'page-content flex flex-col justify-between h-full';
    content.style.position = 'relative';
    content.style.zIndex = '2';

    content.innerHTML = `
        <div class="pl-16 pt-20">
          <h2 class="text-2xl font-bold text-gray-600 mb-2">${info.appliedSchool || "申請學校"}</h2>
          <h1 class="text-6xl font-black text-teal-600 mb-20">${info.appliedMajor || "申請科系"}</h1>

          <h1 class="text-8xl font-black tracking-widest text-gray-900">
            學習歷程自述
          </h1>
        </div>

        <div class="pl-16 pb-20">
          <p class="text-xl font-bold text-gray-700">${info.currentSchool || ""}</p>
          <h2 class="text-6xl font-black text-gray-900 mt-4 mb-12">${info.name || "姓名"}</h2>

          <div class="border-t-2 border-teal-500 pt-6 w-3/4">
            <h3 class="text-xl font-bold text-teal-600 mb-4">
              目錄 (Table of Contents)
            </h3>
            <ul class="space-y-2 text-gray-600 font-medium">
              ${tocItems}
            </ul>
          </div>
        </div>
    `;

    return page;
  },

  /**
   * 建立目錄頁 HTML
   * @returns {HTMLElement}
   */
  createTocPage: () => {
    const data = RendererTemplate1.portfolioData;
    const page = RendererTemplate1.createNewA4Page(2);
    page.classList.add("toc-page");
    const content = page.querySelector(".page-content");

    let tocItems = "";
    let sectionNumber = 1;

    // 🔥 TOC 行的 inline style（確保絕對不換行）
    const tocItemStyle = "display:flex; flex-wrap:nowrap; align-items:baseline; gap:8px; padding:12px 0; border-bottom:1px solid #eee;";
    const tocDotsStyle = "flex:1 1 0; min-width:0; border-bottom:2px dotted #ccc; margin:0 8px;";

    // 基本資料永遠存在 - 🔥 加入 data-section-key
    tocItems += `
      <div class="toc-item" data-section-key="basicInfo" style="${tocItemStyle}">
        <span class="toc-number" style="flex-shrink:0; font-weight:700; color:#667eea;">${sectionNumber}.</span>
        <span class="toc-title" style="flex-shrink:0; white-space:nowrap;">基本資料</span>
        <span class="toc-dots" style="${tocDotsStyle}"></span>
        <span class="toc-page-num" style="flex-shrink:0; font-weight:600; color:#667eea;">-</span>
      </div>
    `;
    sectionNumber++;

    // 檢查各章節是否有內容 - 🔥 加入 data-section-key
    RendererTemplate1.SECTIONS.forEach((section) => {
      const items = data[section.key];
      if (items && items.length > 0) {
        tocItems += `
          <div class="toc-item" data-section-key="${section.key}" style="${tocItemStyle}">
            <span class="toc-number" style="flex-shrink:0; font-weight:700; color:#667eea;">${sectionNumber}.</span>
            <span class="toc-title" style="flex-shrink:0; white-space:nowrap;">${section.title}</span>
            <span class="toc-dots" style="${tocDotsStyle}"></span>
            <span class="toc-page-num" style="flex-shrink:0; font-weight:600; color:#667eea;">-</span>
          </div>
        `;
        sectionNumber++;
      }
    });

    content.innerHTML = `
      <h2 style="text-align: center; margin-bottom: 40px; color: #667eea;">
        <i class="fas fa-list-ul me-2"></i>目錄
      </h2>
      <div class="toc-list">
        ${tocItems}
      </div>
    `;

    return page;
  },

  /**
   * 建立基本資料區塊（template1 風格）
   * @returns {HTMLElement}
   */
  createBasicInfoBlock: () => {
    const data = RendererTemplate1.portfolioData;
    const info = data.personalInfo || {};
    const photoPath = data.profilePhoto || "";

    const block = document.createElement("div");
    block.className = "content-section";

    // 🔥 標題區 - 獨立可編輯元素
    const titleSection = document.createElement("div");
    titleSection.className = "flex items-center gap-6 mb-8";

    // 圓形頭像（可拖拽）
    const photoContainer = document.createElement("div");
    photoContainer.className = "w-32 h-32 rounded-full border-4 border-teal-500 flex items-center justify-center bg-gray-200 overflow-hidden flex-shrink-0";
    if (photoPath) {
      const img = document.createElement("img");
      img.src = RendererTemplate1.fixImagePath(photoPath);
      img.alt = info.name || "照片";
      img.className = "w-full h-full object-cover";
      photoContainer.appendChild(img);
    } else {
      photoContainer.innerHTML = `<span class="text-gray-500">頭像</span>`;
    }

    // 標題容器
    const titleContainer = document.createElement("div");
    titleContainer.className = "border-b-4 border-black w-full pb-2";

    // 🔥 "個人簡歷" 標題 - 獨立可編輯
    const sectionTitle = document.createElement("h2");
    sectionTitle.className = "text-3xl font-bold text-teal-600 mb-1 editable-element";
    sectionTitle.contentEditable = "true";
    sectionTitle.textContent = "個人簡歷";
    sectionTitle.dataset.field = "sectionTitle";

    // 🔥 姓名 - 獨立可編輯
    const nameElement = document.createElement("span");
    nameElement.className = "text-2xl font-bold text-black editable-element";
    nameElement.contentEditable = "true";
    nameElement.textContent = info.name || "姓名";
    nameElement.dataset.field = "name";

    // 🔥 Email - 獨立可編輯
    const emailElement = document.createElement("span");
    emailElement.className = "text-lg font-normal text-gray-600 editable-element ml-2";
    emailElement.contentEditable = "true";
    emailElement.textContent = info.email ? `(${info.email})` : "";
    emailElement.dataset.field = "email";

    // 🔥 學校資訊 - 獨立可編輯
    const schoolElement = document.createElement("p");
    schoolElement.className = "text-sm font-bold mt-1 editable-element";
    schoolElement.contentEditable = "true";
    schoolElement.textContent = `學校：${info.currentSchool || "-"} ${info.currentGrade || ""}`;
    schoolElement.dataset.field = "school";

    // 組合標題區
    const nameContainer = document.createElement("h3");
    nameContainer.appendChild(nameElement);
    if (info.email) {
      nameContainer.appendChild(emailElement);
    }

    titleContainer.appendChild(sectionTitle);
    titleContainer.appendChild(nameContainer);
    titleContainer.appendChild(schoolElement);

    titleSection.appendChild(photoContainer);
    titleSection.appendChild(titleContainer);
    block.appendChild(titleSection);

    // 🔥 表格式資訊 - 每個字段都是獨立可編輯元素
    const tableContainer = document.createElement("div");
    tableContainer.className = "w-full text-sm mb-8 border-t border-b border-gray-300";

    const createTableRow = (label, value, fieldName, isGrayBg = false) => {
      if (!value) return null;

      const row = document.createElement("div");
      row.className = `flex border-b border-gray-300 ${isGrayBg ? 'bg-gray-100' : ''}`;

      const labelCell = document.createElement("div");
      labelCell.className = "py-3 px-2 font-black text-gray-900 w-24 flex-shrink-0 editable-element";
      labelCell.contentEditable = "true";
      labelCell.textContent = label;
      labelCell.dataset.field = `${fieldName}_label`;

      const valueCell = document.createElement("div");
      valueCell.className = "py-3 px-2 text-gray-800 flex-grow editable-element";
      valueCell.contentEditable = "true";
      valueCell.textContent = value;
      valueCell.dataset.field = fieldName;

      row.appendChild(labelCell);
      row.appendChild(valueCell);
      return row;
    };

    // 添加各個字段
    let isGray = true;
    const skillsRow = createTableRow("軟體能力", info.skills, "skills", isGray);
    if (skillsRow) {
      tableContainer.appendChild(skillsRow);
      isGray = !isGray;
    }

    const interestsRow = createTableRow("興趣&嗜好", info.interests, "interests", isGray);
    if (interestsRow) {
      tableContainer.appendChild(interestsRow);
      isGray = !isGray;
    }

    const phoneRow = createTableRow("聯絡電話", info.phone, "phone", isGray);
    if (phoneRow) {
      tableContainer.appendChild(phoneRow);
      isGray = !isGray;
    }

    // 🔥 個人連結 - 每個連結都獨立可編輯
    if (info.githubUrl || info.portfolioUrl || info.linkedinUrl) {
      const linksRow = document.createElement("div");
      linksRow.className = `flex border-b border-gray-300 ${isGray ? 'bg-gray-100' : ''}`;

      const linksLabel = document.createElement("div");
      linksLabel.className = "py-3 px-2 font-black text-gray-900 w-24 flex-shrink-0 editable-element";
      linksLabel.contentEditable = "true";
      linksLabel.textContent = "個人連結";
      linksLabel.dataset.field = "links_label";

      const linksValue = document.createElement("div");
      linksValue.className = "py-3 px-2 text-gray-800 flex-grow";

      if (info.githubUrl) {
        const githubLink = document.createElement("a");
        githubLink.href = info.githubUrl;
        githubLink.className = "text-teal-600 hover:underline mr-3 editable-element";
        githubLink.contentEditable = "true";
        githubLink.textContent = "GitHub";
        githubLink.dataset.field = "githubUrl";
        linksValue.appendChild(githubLink);
      }

      if (info.portfolioUrl) {
        const portfolioLink = document.createElement("a");
        portfolioLink.href = info.portfolioUrl;
        portfolioLink.className = "text-teal-600 hover:underline mr-3 editable-element";
        portfolioLink.contentEditable = "true";
        portfolioLink.textContent = "Portfolio";
        portfolioLink.dataset.field = "portfolioUrl";
        linksValue.appendChild(portfolioLink);
      }

      if (info.linkedinUrl) {
        const linkedinLink = document.createElement("a");
        linkedinLink.href = info.linkedinUrl;
        linkedinLink.className = "text-teal-600 hover:underline editable-element";
        linkedinLink.contentEditable = "true";
        linkedinLink.textContent = "LinkedIn";
        linkedinLink.dataset.field = "linkedinUrl";
        linksValue.appendChild(linkedinLink);
      }

      linksRow.appendChild(linksLabel);
      linksRow.appendChild(linksValue);
      tableContainer.appendChild(linksRow);
    }

    block.appendChild(tableContainer);

    // 🔥 如果有成績單圖片，加入成績總覽 - 標題和圖片都獨立可編輯
    if (data.transcriptFiles && data.transcriptFiles.length > 0) {
      // 成績總覽標題 - 獨立可編輯
      const transcriptTitle = document.createElement("h3");
      transcriptTitle.className = "text-xl font-bold text-teal-600 mb-2 border-b-2 border-teal-100 inline-block editable-element";
      transcriptTitle.contentEditable = "true";
      transcriptTitle.textContent = "成績總覽";
      transcriptTitle.dataset.field = "transcript_title";
      block.appendChild(transcriptTitle);

      // 成績單圖片容器
      const transcriptContainer = document.createElement("div");
      transcriptContainer.className = "mt-4";

      // 每張成績單圖片都是獨立可拖拽元素
      data.transcriptFiles.forEach((path, index) => {
        const img = document.createElement("img");
        img.src = RendererTemplate1.fixImagePath(path);
        img.alt = "成績單";
        img.className = "w-full rounded border border-gray-200 mb-4";
        img.dataset.field = `transcript_${index}`;
        transcriptContainer.appendChild(img);
      });

      block.appendChild(transcriptContainer);
    }

    return block;
  },

  /**
   * 建立章節項目區塊（template1 風格）
   * @param {Object} item - 項目資料
   * @param {string} sectionKey - 章節 key
   * @param {number} index - 項目索引（0-based）
   * @param {Object|null} sectionHeader - 如果是第一個項目，傳入章節標題資訊
   * @param {number} sectionNumber - 全局章節編號（1-based）
   * @returns {HTMLElement}
   */
  createItemBlock: (item, sectionKey, index, sectionHeader = null, sectionNumber = 1) => {
    const block = document.createElement("div");
    block.className = "space-y-6";

    // 取得文字內容
    const textContent = item.text || item.description || "";

    // 🔥 如果是第一個項目，加入章節大標題 - 獨立可編輯
    if (sectionHeader) {
      const sectionTitle = document.createElement("h2");
      sectionTitle.className = "text-3xl font-bold text-teal-600 border-b-2 border-teal-200 pb-2 mb-8 editable-element";
      sectionTitle.contentEditable = "true";
      sectionTitle.textContent = `${sectionNumber}、${sectionHeader.title}`;
      sectionTitle.dataset.field = `section_title_${sectionKey}`;
      block.appendChild(sectionTitle);
    }

    // 項目內容容器
    const itemContainer = document.createElement("div");
    itemContainer.className = "space-y-4";

    // 🔥 子標題（章節編號.項目編號）- 獨立可編輯
    const itemNumber = `${sectionNumber}.${index + 1}`;
    const itemNumberElement = document.createElement("h3");
    itemNumberElement.className = "text-lg font-black text-gray-800 editable-element";
    itemNumberElement.contentEditable = "true";
    itemNumberElement.textContent = itemNumber;
    itemNumberElement.dataset.field = `item_number_${sectionKey}_${index}`;
    itemContainer.appendChild(itemNumberElement);

    // 🔥 文字內容 - 獨立可編輯
    if (textContent) {
      const textElement = document.createElement("p");
      textElement.className = "text-sm text-gray-700 leading-7 text-justify editable-element";
      textElement.contentEditable = "true";
      textElement.textContent = textContent;
      textElement.dataset.field = `item_text_${sectionKey}_${index}`;
      itemContainer.appendChild(textElement);
    }

    block.appendChild(itemContainer);
    return block;
  },

  /**
   * 建立圖片區塊（靈活排版：支援 0-N 張圖片，每行最多 2 張）
   * @param {Array<string>} imagePaths - 圖片路徑數組
   * @param {string} sectionKey - 章節 key
   * @param {number} index - 項目索引
   * @param {number} sectionNumber - 全局章節編號（未使用，但保持參數一致）
   * @returns {HTMLElement}
   */
  createImageBlock: (imagePaths, sectionKey, index, sectionNumber = 1) => {
    const block = document.createElement("div");
    block.className = "space-y-4";

    const validPaths = imagePaths.filter((path) => path);
    const totalImages = validPaths.length;

    if (totalImages === 0) {
      return block; // 返回空區塊
    }

    // 🔥 靈活排版：每張圖片都是獨立可拖拽元素
    let i = 0;

    while (i < totalImages) {
      const remaining = totalImages - i;

      if (remaining === 1) {
        // 單張圖片：置中顯示，最大寬度 2/3
        const rowContainer = document.createElement("div");
        rowContainer.className = "flex justify-center";

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "w-full md:w-2/3";

        const img = document.createElement("img");
        img.src = RendererTemplate1.fixImagePath(validPaths[i]);
        img.alt = "證明文件";
        img.className = "w-full rounded border border-gray-200 shadow-sm";
        img.dataset.field = `item_image_${sectionKey}_${index}_${i}`;

        imgWrapper.appendChild(img);
        rowContainer.appendChild(imgWrapper);
        block.appendChild(rowContainer);
        i += 1;
      } else {
        // 兩張並列：各佔 50%
        const rowContainer = document.createElement("div");
        rowContainer.className = "grid grid-cols-2 gap-4";

        // 第一張圖
        const wrapper1 = document.createElement("div");
        const img1 = document.createElement("img");
        img1.src = RendererTemplate1.fixImagePath(validPaths[i]);
        img1.alt = "證明文件";
        img1.className = "w-full rounded border border-gray-200 shadow-sm";
        img1.dataset.field = `item_image_${sectionKey}_${index}_${i}`;
        wrapper1.appendChild(img1);

        // 第二張圖
        const wrapper2 = document.createElement("div");
        const img2 = document.createElement("img");
        img2.src = RendererTemplate1.fixImagePath(validPaths[i + 1]);
        img2.alt = "證明文件";
        img2.className = "w-full rounded border border-gray-200 shadow-sm";
        img2.dataset.field = `item_image_${sectionKey}_${index}_${i + 1}`;
        wrapper2.appendChild(img2);

        rowContainer.appendChild(wrapper1);
        rowContainer.appendChild(wrapper2);
        block.appendChild(rowContainer);
        i += 2;
      }
    }

    return block;
  },

  /**
   * 建立章節標題區塊
   * @param {Object} section - 章節定義
   * @returns {HTMLElement}
   */
  createSectionTitleBlock: (section) => {
    const block = document.createElement("div");
    block.className = "section-title-main";
    block.innerHTML = `<i class="fas ${section.icon} me-2"></i>${section.title}`;
    return block;
  },

  /**
   * 收集所有內容區塊（🔥 文字和圖片分離，大標題合併到第一個項目）
   * @returns {Array<{block: HTMLElement, sectionKey: string|null}>} - 包含區塊和章節標記
   */
  collectContentBlocks: () => {
    const data = RendererTemplate1.portfolioData;
    const blocks = [];

    // 1. 基本資料 - 標記為 "basicInfo"（章節 1）
    const basicInfoBlock = RendererTemplate1.createBasicInfoBlock();
    basicInfoBlock.dataset.sectionKey = "basicInfo";
    blocks.push({ block: basicInfoBlock, sectionKey: "basicInfo", isFirstOfSection: true });

    // 🔥 追蹤全局章節編號（基本資料是第 1 章，所以從 2 開始）
    let globalSectionNumber = 2;

    // 2. 各章節內容
    RendererTemplate1.SECTIONS.forEach((section) => {
      const items = data[section.key];
      if (items && items.length > 0) {
        // 🔥 不再獨立建立章節標題區塊，而是合併到第一個項目

        // 各項目 - 🔥 文字和圖片分開處理
        items.forEach((item, index) => {
          // 🔥 第一個項目時傳入章節標題，讓大標題和內容在同一個框框內
          const sectionHeader = index === 0 ? section : null;
          const itemBlock = RendererTemplate1.createItemBlock(
            item,
            section.key,
            index,
            sectionHeader,
            globalSectionNumber  // 🔥 傳遞全局章節編號
          );

          // 🔥 標記章節資訊（只有第一個項目標記為章節開始）
          if (index === 0) {
            itemBlock.dataset.sectionKey = section.key;
          }
          blocks.push({
            block: itemBlock,
            sectionKey: index === 0 ? section.key : null,
            isFirstOfSection: index === 0
          });

          // 如果有圖片，加入獨立的圖片區塊
          const proofs = item.storagePaths || [];
          if (proofs && proofs.length > 0) {
            console.log(`🖼️  Creating separate image block for ${section.key}[${index}] with ${proofs.length} images`);
            blocks.push({
              block: RendererTemplate1.createImageBlock(proofs, section.key, index, globalSectionNumber),
              sectionKey: null,
              isFirstOfSection: false
            });
          }
        });

        // 🔥 處理完一個章節後，增加全局章節編號
        globalSectionNumber++;
      }
    });

    console.log(`📦 Collected ${blocks.length} content blocks (text + images separated, headers merged)`);
    return blocks;
  },

  // ---------------------------------
  // 5. 分頁邏輯
  // ---------------------------------

  /**
   * 從 JSON 渲染並分頁
   * @returns {Promise<Array<HTMLElement>>}
   */
  renderAndPaginate: async () => {
    console.log("");
    console.log("🧪 ═══════════════════════════════════════════════════════");
    console.log("🧪 RENDER & PAGINATE - JSON EDITION");
    console.log("🧪 ═══════════════════════════════════════════════════════");

    const pages = [];
    let pageCount = 0;

    // 🔥 章節頁碼追蹤 Map
    const sectionPageMap = {};

    // 1. 封面頁（包含目錄，不顯示頁碼）
    pageCount++;
    const coverPage = RendererTemplate1.createCoverPage();
    coverPage.classList.add("no-page-number");  // 封面不顯示頁碼
    pages.push(coverPage);
    console.log(`📄 Page ${pageCount}: Cover page (with TOC)`);

    // 2. 🎯 template1 風格：封面頁已包含目錄，不需要獨立目錄頁
    // 如需恢復獨立目錄頁，取消註釋以下代碼：
    // pageCount++;
    // const tocPage = RendererTemplate1.createTocPage();
    // pages.push(tocPage);
    // console.log(`📄 Page ${pageCount}: TOC page`);

    // 3. 收集內容區塊（現在包含章節標記）
    const contentBlocks = RendererTemplate1.collectContentBlocks();

    // 4. 🔥 建立完整的模擬 A4 頁面來測量（確保 CSS 選擇器生效）
    const labPage = document.createElement("div");
    labPage.id = "pagination-lab-page";
    labPage.className = "a4-page";  // 🔥 關鍵：讓 .a4-page .xxx 的 CSS 生效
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
    lab.className = "page-content";  // 🔥 關鍵：讓 .page-content 的 CSS 生效
    lab.style.cssText = `
      width: ${RendererTemplate1.PAGE_CONTENT_WIDTH}px;
    `;

    labPage.appendChild(lab);
    document.body.appendChild(labPage);

    // 5. 測量每個區塊高度
    contentBlocks.forEach(({ block }) => {
      lab.appendChild(block.cloneNode(true));
    });

    // 等待圖片載入
    console.log("⏳ Waiting for images to load...");
    await RendererTemplate1.waitForImages(lab);
    console.log("✅ All images loaded");

    const measuredBlocks = [];
    const effectiveMaxHeight = RendererTemplate1.MAX_PAGE_HEIGHT - RendererTemplate1.SAFETY_BUFFER;

    Array.from(lab.children).forEach((blockEl, index) => {
      // 🔥 使用精確測量（包含 margin）
      const fullHeight = RendererTemplate1.getFullHeight(blockEl);
      const offsetHeight = blockEl.offsetHeight;
      const style = window.getComputedStyle(blockEl);
      const marginTop = parseFloat(style.marginTop) || 0;
      const marginBottom = parseFloat(style.marginBottom) || 0;

      // 🔥 檢查是否超出頁面高度
      if (fullHeight > effectiveMaxHeight) {
        console.warn(`   ⚠️ Block ${index + 1} is TOO TALL!`);
        console.warn(`      Full height: ${fullHeight}px (offsetHeight: ${offsetHeight}px + margins: ${marginTop}+${marginBottom}px)`);
        console.warn(`      Max allowed: ${effectiveMaxHeight}px (${RendererTemplate1.MAX_PAGE_HEIGHT} - ${RendererTemplate1.SAFETY_BUFFER} buffer)`);
      }

      // 🔥 保留章節標記資訊
      measuredBlocks.push({
        block: contentBlocks[index].block,
        height: fullHeight,
        sectionKey: contentBlocks[index].sectionKey,
        isFirstOfSection: contentBlocks[index].isFirstOfSection,
      });
      console.log(`   Block ${index + 1}: ${fullHeight}px (offset: ${offsetHeight}, margin: ${marginTop}+${marginBottom})${contentBlocks[index].sectionKey ? ` [Section: ${contentBlocks[index].sectionKey}]` : ""}`);
    });

    // 6. 動態分頁
    let currentPage = null;
    let currentContentArea = null;
    let currentHeight = 0;
    let currentSectionKey = null; // 🎯 追蹤當前章節

    console.log("");
    console.log("📄 Starting content pagination...");
    console.log(`   MAX_PAGE_HEIGHT: ${RendererTemplate1.MAX_PAGE_HEIGHT}px`);
    console.log(`   SAFETY_BUFFER: ${RendererTemplate1.SAFETY_BUFFER}px`);
    console.log(`   Effective max height: ${effectiveMaxHeight}px`);

    measuredBlocks.forEach(({ block, height, sectionKey, isFirstOfSection }, index) => {
      // 🎯 更新當前章節（在創建新頁面之前更新，確保 sidebar 正確高亮）
      if (sectionKey) {
        currentSectionKey = sectionKey;
      }

      // 需要新頁面？（使用有效高度 = MAX_PAGE_HEIGHT - SAFETY_BUFFER）
      if (
        !currentPage ||
        (currentHeight + height > effectiveMaxHeight &&
          currentHeight > 0)
      ) {
        // 保存當前頁面
        if (currentPage && currentContentArea.children.length > 0) {
          pages.push(currentPage);
        }

        // 🎯 建立新頁面（帶 Sidebar）- 使用已更新的 currentSectionKey
        pageCount++;
        currentPage = RendererTemplate1.createNewA4Page(pageCount, {
          withSidebar: true,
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
      const remainingSpace = effectiveMaxHeight - currentHeight;
      console.log(
        `   Block ${index + 1} → Page ${pageCount} | used: ${currentHeight}px | remaining: ${remainingSpace}px`
      );
    });

    // 保存最後一頁
    if (currentPage && currentContentArea && currentContentArea.children.length > 0) {
      pages.push(currentPage);
    }

    // 清理實驗室
    document.body.removeChild(labPage);

    // 🔥 更新所有頁面的頁碼（顯示「共 X 頁」）
    const totalPages = pages.length;
    pages.forEach((page, index) => {
      const pageNumEl = page.querySelector(".page-number");
      if (pageNumEl) {
        // 封面頁不顯示頁碼
        if (page.classList.contains("no-page-number") || page.classList.contains("cover-page")) {
          pageNumEl.style.display = "none";
        } else {
          pageNumEl.textContent = `- ${index + 1} / ${totalPages} -`;
        }
      }
    });

    // 🔥 更新封面頁的目錄頁碼
    RendererTemplate1.updateCoverTocPageNumbers(coverPage, sectionPageMap);

    console.log("");
    console.log("🧪 ═══════════════════════════════════════════════════════");
    console.log(`🧪 PAGINATION COMPLETE: ${pages.length} pages created`);
    console.log("🧪 Section page map:", sectionPageMap);
    console.log("🧪 ═══════════════════════════════════════════════════════");

    return pages;
  },

  /**
   * 🔥 更新目錄頁的章節頁碼
   * @param {HTMLElement} tocPage - 目錄頁元素
   * @param {Object} sectionPageMap - 章節頁碼對照表
   */
  updateTocPageNumbers: (tocPage, sectionPageMap) => {
    console.log("📑 Updating TOC page numbers...");

    const tocItems = tocPage.querySelectorAll(".toc-item[data-section-key]");
    tocItems.forEach((item) => {
      const sectionKey = item.dataset.sectionKey;
      const pageNumEl = item.querySelector(".toc-page-num");

      if (pageNumEl && sectionPageMap[sectionKey]) {
        pageNumEl.textContent = sectionPageMap[sectionKey];
        console.log(`   📌 ${sectionKey} → page ${sectionPageMap[sectionKey]}`);
      }
    });
  },

  /**
   * 🔥 更新封面頁的目錄頁碼
   * @param {HTMLElement} coverPage - 封面頁元素
   * @param {Object} sectionPageMap - 章節頁碼對照表
   */
  updateCoverTocPageNumbers: (coverPage, sectionPageMap) => {
    console.log("📑 Updating cover page TOC numbers...");

    const tocItems = coverPage.querySelectorAll("li[data-section-key]");
    tocItems.forEach((item) => {
      const sectionKey = item.dataset.sectionKey;
      const pageNumEl = item.querySelector(".toc-page-num");

      if (pageNumEl && sectionPageMap[sectionKey]) {
        pageNumEl.textContent = `p.${sectionPageMap[sectionKey]}`;
        console.log(`   📌 ${sectionKey} → p.${sectionPageMap[sectionKey]}`);
      }
    });
  },

  /**
   * 🔥 精確測量元素高度（包含 margin box）
   * @param {HTMLElement} element - 要測量的元素
   * @returns {number} - 完整高度（content + padding + border + margin）
   */
  getFullHeight: (element) => {
    const style = window.getComputedStyle(element);
    const marginTop = parseFloat(style.marginTop) || 0;
    const marginBottom = parseFloat(style.marginBottom) || 0;
    const fullHeight = element.offsetHeight + marginTop + marginBottom;

    return fullHeight;
  },

  /**
   * 等待所有圖片載入完成
   * @param {HTMLElement} container - 容器
   * @returns {Promise}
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
   * 建立新的 A4 頁面
   * @param {number} pageNumber - 頁碼
   * @returns {HTMLElement}
   */
  createNewA4Page: (pageNumber = 1, options = {}) => {
    const { withSidebar = false, currentSection = null } = options;

    const page = document.createElement("div");
    page.className = "a4-page relative";
    page.dataset.pageNumber = pageNumber;

    // 🎯 加入右側 Sidebar（template1 風格）
    if (withSidebar && RendererTemplate1.portfolioData) {
      const data = RendererTemplate1.portfolioData;
      const sections = [
        { key: 'basicInfo', title: '個人<br />簡歷' },
        ...RendererTemplate1.SECTIONS
          .filter(s => data && data[s.key] && data[s.key].length > 0)
          .map(s => ({
            key: s.key,
            title: s.title.replace('/', '<br />')
          }))
      ];

      // 🔥 創建 sidebar 容器
      const sidebar = document.createElement("div");
      sidebar.className = "absolute left-0 top-0 bottom-0 w-24 bg-gray-50 flex flex-col items-center pt-20 space-y-12 text-gray-400 font-bold text-sm z-10";

      // 🔥 為每個 section 創建獨立可編輯的元素
      sections.forEach(s => {
        const isActive = s.key === currentSection;
        const sidebarItem = document.createElement("div");
        sidebarItem.className = `editable-element ${isActive ? 'text-teal-600 scale-110' : ''}`;
        sidebarItem.contentEditable = "true";
        sidebarItem.innerHTML = s.title; // 保留 <br /> 標籤
        sidebarItem.dataset.field = `sidebar_${s.key}`;
        sidebar.appendChild(sidebarItem);
      });

      // 🔥 頁碼也可編輯
      const pageNumElement = document.createElement("div");
      pageNumElement.className = "mt-auto pb-10 text-2xl opacity-20 editable-element";
      pageNumElement.contentEditable = "true";
      pageNumElement.textContent = String(pageNumber).padStart(2, '0');
      pageNumElement.dataset.field = `page_number_${pageNumber}`;
      sidebar.appendChild(pageNumElement);

      page.appendChild(sidebar);
    }

    const content = document.createElement("div");
    content.className = withSidebar ? "page-content pl-20" : "page-content";

    page.appendChild(content);
    return page;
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
      notificationDot.className =
        "position-absolute top-0 start-100 translate-middle p-2 bg-danger border border-light rounded-circle notification-dot";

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
   * 在 Modal 中顯示分頁結果
   */
  displayAiResultInModal: async () => {
    console.log("");
    console.log("🖼️  ═══════════════════════════════════════════════════════");
    console.log("🖼️  DISPLAY AI RESULT - JSON EDITION");
    console.log("🖼️  ═══════════════════════════════════════════════════════");

    const modalEl = document.getElementById("previewModal");
    if (!modalEl) {
      console.error("❌ Modal element not found");
      return;
    }

    const modalTitle = modalEl.querySelector("#previewModalLabel");
    const modalBody = modalEl.querySelector("#previewContent");
    const modalFooter = modalEl.querySelector(".modal-footer");

    if (!modalTitle || !modalBody || !modalFooter) {
      console.error("❌ Modal elements not found");
      return;
    }

    // 修改標題
    modalTitle.innerHTML =
      '<i class="fas fa-robot me-2"></i>AI 產出結果 (可編輯)';

    // 顯示 Loading
    modalBody.innerHTML = `
      <div class="text-center py-5">
        <div class="spinner-border text-light mb-3" role="status" style="width: 3rem; height: 3rem;">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="text-white mb-0">🔬 正在渲染備審資料...</p>
        <p class="text-white-50 small">這可能需要幾秒鐘</p>
      </div>
    `;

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

    // 放大 Modal
    const modalDialog = modalEl.querySelector(".modal-dialog");
    if (modalDialog) {
      modalDialog.classList.remove("modal-xl");
      modalDialog.style.maxWidth = "95vw";
      modalDialog.style.margin = "1.75rem auto";
    }

    // 顯示 Modal
    let bsModal = bootstrap.Modal.getInstance(modalEl);
    if (!bsModal) {
      bsModal = new bootstrap.Modal(modalEl);
    }
    bsModal.show();

    // 等待 Modal 動畫完成
    await new Promise((resolve) => setTimeout(resolve, 300));

    try {
      // 執行渲染與分頁
      const pages = await RendererTemplate1.renderAndPaginate();

      // 清空並填入分頁結果
      modalBody.innerHTML = "";

      pages.forEach((page, index) => {
        // 讓內容可編輯
        const contentArea = page.querySelector(".page-content");
        if (contentArea) {
          contentArea.setAttribute("contenteditable", "true");
        }
        modalBody.appendChild(page);
        console.log(`   📄 Page ${index + 1} injected into modal`);
      });

      RendererTemplate1.isPaginationComplete = true;

      console.log("✅ Modal display complete");

      // 🎨 自動顯示工具列（不需要點擊按鈕）
      if (window.PageEditor && typeof window.PageEditor.showToolbarOnly === 'function') {
        setTimeout(() => {
          window.PageEditor.showToolbarOnly(modalBody);
          console.log("🎨 工具列已自動顯示");
        }, 100);
      }
    } catch (error) {
      console.error("❌ Rendering failed:", error);
      modalBody.innerHTML = `
        <div class="text-center py-5">
          <i class="fas fa-exclamation-triangle text-warning fa-3x mb-3"></i>
          <p class="text-white">渲染處理失敗</p>
          <p class="text-white-50 small">${error.message}</p>
        </div>
      `;
    }

    // 設定 Footer 按鈕（移除編輯模式按鈕，因為工具列已自動顯示）
    modalFooter.innerHTML = `
      <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">關閉</button>
      <button type="button" class="btn btn-success" id="downloadPdfBtn">
        <i class="fas fa-file-pdf me-1"></i>下載為 PDF
      </button>
    `;

    // 綁定下載 PDF 按鈕
    modalFooter
      .querySelector("#downloadPdfBtn")
      .addEventListener("click", RendererTemplate1.downloadAsPDF);

    // 隱藏紅點
    const previewBtn = document.getElementById("previewForm");
    const notificationDot = previewBtn?.querySelector(".notification-dot");
    if (notificationDot) {
      notificationDot.classList.add("d-none");
    }
  },

  /**
   * 下載 PDF
   */
  /**
   * 📄 下載為 PDF（使用新的 PDFExporter 模組）
   */
  downloadAsPDF: async () => {
    // 檢查 PDFExporter 模組是否載入
    if (!window.PDFExporter) {
      alert("PDF 導出模組未載入，請重新整理頁面");
      console.error("❌ PDFExporter module not loaded");
      return;
    }

    // 取得預覽容器
    const container = document.getElementById("previewContent");
    if (!container) {
      alert("找不到可下載的內容");
      return;
    }

    // 調用 PDFExporter 模組
    await window.PDFExporter.exportToPDF(container);
  },
};

// 暴露到全域
// 暴露到全域（使用獨立名稱避免衝突）
window.RendererTemplate1 = RendererTemplate1;

// 🔥 為了向後兼容，如果沒有 LayoutManager，就直接掛到 ResultHandler
if (!window.LayoutManager) {
  window.ResultHandler = RendererTemplate1;
}
