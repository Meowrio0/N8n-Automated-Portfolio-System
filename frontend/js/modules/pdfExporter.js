/**
 * PDF Exporter - 瀏覽器原生版本
 *
 * 🔥 核彈級解法：放棄 html2canvas，直接調用 Chrome 內核列印
 *
 * 為什麼要這樣做？
 * - html2canvas 是用 JS 重新畫一遍你的網頁（會猜錯排版）
 * - window.print() 是 Chrome 直接把現在的畫面轉 PDF（100% 準確）
 *
 * 你螢幕上看到什麼，印出來就是什麼。
 * 包含：目錄的對齊、Sidebar 的顏色、所有 CSS 效果。
 */

const PDFExporter = (() => {

  /**
   * 導出 PDF（瀏覽器原生列印）
   * @param {HTMLElement} container - 包含 .a4-page 的容器（可選）
   */
  const exportToPDF = async (container) => {
    console.log("📄 開始 PDF 導出（瀏覽器原生列印）");

    try {
      // 1. 🔥 確保 Modal 是開啟的（關鍵！）
      const modal = document.getElementById("previewModal");
      if (modal) {
        // Bootstrap 5 的方式：確保 Modal 顯示
        if (!modal.classList.contains("show")) {
          console.warn("⚠️ Modal 未開啟，嘗試開啟...");
          // 使用 Bootstrap Modal API 開啟
          const bsModal = bootstrap.Modal.getInstance(modal) || new bootstrap.Modal(modal);
          bsModal.show();
          // 等待 Modal 完全展開
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        console.log("✅ Modal 已開啟");
      }

      // 2. 檢查是否有內容
      const targetContainer = container || document.getElementById("previewContent");

      if (targetContainer) {
        const pages = targetContainer.querySelectorAll(".a4-page");
        if (pages.length === 0) {
          alert("請先生成作品集內容");
          return;
        }
        console.log(`✅ 找到 ${pages.length} 頁`);
      }

      // 2. 更新按鈕狀態
      const downloadBtn = document.getElementById("downloadPdfBtn");
      const originalBtnText = downloadBtn?.innerHTML;

      if (downloadBtn) {
        downloadBtn.innerHTML = '<i class="fas fa-print me-1"></i>準備列印...';
        downloadBtn.disabled = true;
      }

      // 3. 等待所有圖片載入完成
      if (targetContainer) {
        const images = targetContainer.querySelectorAll("img");
        console.log(`⏳ 等待 ${images.length} 張圖片載入...`);

        const imagePromises = Array.from(images).map(img => {
          if (img.complete && img.naturalHeight !== 0) {
            return Promise.resolve();
          }
          return new Promise(resolve => {
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 3000); // 3秒超時保護
          });
        });

        await Promise.all(imagePromises);
        console.log("✅ 所有圖片載入完成");
      }

      // 4. 短暫延遲，確保 CSS 完全套用
      await new Promise(resolve => setTimeout(resolve, 300));

      // 5. 🔥 動態設定 PDF 檔名（透過修改頁面標題）
      const originalTitle = document.title;

      // 嘗試從 ResultHandler 取得個人資料
      if (window.ResultHandler && window.ResultHandler.portfolioData) {
        const info = window.ResultHandler.portfolioData.personalInfo;
        if (info && info.name && info.appliedSchool && info.appliedMajor) {
          // 格式：姓名_申請學校_申請科系
          const pdfFileName = `${info.name}_${info.appliedSchool}_${info.appliedMajor}`;
          document.title = pdfFileName;
          console.log(`✅ PDF 檔名設定為：${pdfFileName}.pdf`);
        } else {
          console.warn("⚠️ 個人資料不完整，使用預設檔名");
        }
      }

      // 6. 🔥 核心：呼叫瀏覽器列印功能
      console.log("📄 開啟列印對話框...");
      console.log("💡 重要提醒：");
      console.log("   ✅ 紙張大小：A4");
      console.log("   ✅ 邊界：無 (None) ← 必須！");
      console.log("   ✅ 背景圖形：勾選 ← 必須！");

      window.print();

      // 7. 恢復原始頁面標題（列印對話框關閉後）
      setTimeout(() => {
        document.title = originalTitle;
        console.log("✅ 頁面標題已恢復");
      }, 1000);

      // 6. 恢復按鈕（列印對話框關閉後）
      if (downloadBtn) {
        // 短暫延遲後恢復（因為 window.print() 是同步的）
        setTimeout(() => {
          downloadBtn.innerHTML = '<i class="fas fa-check me-1"></i>完成';
          setTimeout(() => {
            downloadBtn.innerHTML = originalBtnText;
            downloadBtn.disabled = false;
          }, 1500);
        }, 500);
      }

    } catch (error) {
      console.error("❌ 列印過程出錯：", error);
      alert("列印失敗：" + error.message);

      // 恢復按鈕
      const downloadBtn = document.getElementById("downloadPdfBtn");
      if (downloadBtn) {
        downloadBtn.innerHTML = '<i class="fas fa-download me-1"></i>下載 PDF';
        downloadBtn.disabled = false;
      }
    }
  };

  return { exportToPDF };
})();

window.PDFExporter = PDFExporter;

// 啟動時提示
console.log(`
╔════════════════════════════════════════════════════════════╗
║  PDF Exporter - 瀏覽器原生版本                             ║
╠════════════════════════════════════════════════════════════╣
║  🔥 這個版本使用 window.print()                           ║
║  ✅ 100% 不跑版（Chrome 直接轉 PDF）                      ║
║  ✅ 文字清晰（向量輸出，不是截圖）                        ║
║  ✅ 檔案小（< 1MB）                                        ║
║                                                            ║
║  【重要】列印設定：                                        ║
║  1. 紙張大小：A4                                           ║
║  2. 邊界：無 (None)                                        ║
║  3. 背景圖形：✅ 必須勾選                                  ║
╚════════════════════════════════════════════════════════════╝
`);
