// =========================================================================
// NAVIGATION SYSTEM
// =========================================================================

const NavigationManager = {
  // 定義按鈕文字與目標區域的映射關係
  tabMapping: {
    // 基本資料
    "A. 個人資料表": "basic-info-section",

    // 修課紀錄
    "B. 高中(職)在校成績證明": "transcript-section",

    // 課程學習成果
    "C. 成果作品": "achievements-section",
    "D. 小論文(短文)": "essays-section",

    // 多元表現
    "E. 競賽成果(或特殊表現)證明": "performance-section",
    "F. 社團參與證明": "activities-section",
    "G. 學生幹部證明": "activities-section",
    "H. 大學入學考試中心高中英語聽力測驗證明": "certifications-section",
    "I. 英語能力檢定證明": "certifications-section",
    "J. 證照證明": "certifications-section",
    "K. 社會服務證明": "activities-section",
    "L. 數理能力檢定證明": "certifications-section",
    "M. 學習心得": "learning-section",

    // 學習歷程自述
    "N. 自傳(學生自述)": "autobiography-section",
    "O. 讀書計畫(含申請動機)": "study-plan-section",

    // 其他
    "P. 學習檔案": "learning-portfolio-introduction-section",
    "Q. (校系自行輸入限 10 字)": "learning-portfolio-warning-section",
    "R. 體驗資歷(體驗學習報告及雙週誌)": "learning-portfolio-section",
  },

  /**
   * 主要的 tab 切換函數
   */
  openTab: (evt, buttonText) => {
    evt.preventDefault();

    // 1. 隱藏所有內容區域
    NavigationManager.hideAllContent();

    // 2. 移除所有按鈕的 active 狀態
    NavigationManager.removeAllActiveStates();

    // 3. 根據按鈕文字找到目標區域
    const targetId = NavigationManager.findTargetSection(buttonText);

    if (targetId) {
      // 4. 顯示目標區域
      NavigationManager.showTargetContent(targetId);

      // 5. 只為當前點擊的按鈕添加 active 狀態
      if (evt.currentTarget) {
        evt.currentTarget.classList.add("active", "bg-primary", "text-white");
        evt.currentTarget.classList.remove("text-dark");
      }

      // 6. 滾動到目標區域
      NavigationManager.scrollToTarget(targetId);

      // 7. 關閉手機版選單
      NavigationManager.closeMobileMenu();
    }
  },

  /**
   * 根據按鈕文字查找目標區域
   */
  findTargetSection: (buttonText) => {
    // 精確匹配
    if (NavigationManager.tabMapping[buttonText]) {
      return NavigationManager.tabMapping[buttonText];
    }

    // 部分匹配
    for (const [key, value] of Object.entries(NavigationManager.tabMapping)) {
      if (buttonText.includes(key) || key.includes(buttonText)) {
        return value;
      }
    }

    return null;
  },

  /**
   * 隱藏所有內容
   */
  hideAllContent: () => {
    document.querySelectorAll(".form-section").forEach((section) => {
      section.style.display = "none";
    });
  },

  /**
   * 顯示目標內容
   */
  showTargetContent: (targetId) => {
    // 嘗試多種方式找到目標元素
    let targetElement = document.getElementById(targetId);

    if (!targetElement) {
      // 如果是 header ID，查找包含該 ID 的 section
      targetElement = document.querySelector(`#${targetId}`);
      if (targetElement) {
        targetElement = targetElement.closest(".form-section");
      }
    }

    if (!targetElement) {
      // 查找包含該 ID 的任何元素的父 section
      const headerElement = document.querySelector(`[id*="${targetId}"]`);
      if (headerElement) {
        targetElement = headerElement.closest(".form-section");
      }
    }

    if (targetElement) {
      targetElement.style.display = "block";
    }
  },

  /**
   * 移除所有 active 狀態
   */
  removeAllActiveStates: () => {
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.remove("active", "bg-primary", "text-white");
      link.classList.add("text-dark");
    });
  },

  /**
   * 滾動到目標
   */
  scrollToTarget: (targetId) => {
    setTimeout(() => {
      const element =
        document.getElementById(targetId) ||
        document.querySelector(`[id*="${targetId}"]`) ||
        document.querySelector(`#${targetId}`);

      if (element) {
        const offsetTop = element.offsetTop - 100;
        window.scrollTo({
          top: offsetTop,
          behavior: "smooth",
        });
      }
    }, 100);
  },

  /**
   * 關閉手機版選單
   */
  closeMobileMenu: () => {
    const mobileNav = document.getElementById("mobileNav");
    if (mobileNav && mobileNav.classList.contains("show")) {
      const offcanvas = bootstrap.Offcanvas.getInstance(mobileNav);
      if (offcanvas) {
        offcanvas.hide();
      }
    }
  },

  /**
   * 初始化：顯示第一個區域
   */
  initializeFirstTab: () => {
    NavigationManager.hideAllContent();
    NavigationManager.showTargetContent("basic-info-section");

    // 為第一個按鈕添加 active 狀態
    const firstLink = document.querySelector(".nav-link");
    if (firstLink) {
      firstLink.classList.add("active", "bg-primary", "text-white");
      firstLink.classList.remove("text-dark");
    }
  },

  /**
   * 初始化導航系統
   */
  initialize: () => {
    // 綁定所有導航連結的點擊事件（只綁定 collapse 內的 nav-link，避免干擾 Bootstrap collapse）
    document.querySelectorAll(".collapse .nav-link").forEach((link) => {
      link.addEventListener("click", function (e) {
        const buttonText = this.textContent.trim();
        NavigationManager.openTab(e, buttonText);
      });
    });

    // 初始化
    NavigationManager.initializeFirstTab();
  }
};

// Export for global access
window.NavigationManager = NavigationManager;
window.openTab = NavigationManager.openTab;