// =========================================================================
// GLOBAL FORM DATA COLLECTION
// =========================================================================

const FormDataCollector = {
  /**
   * Collect all form data in proper order (1-10)
   */
  collectFormData: () => {
    const formData = {
      timestamp: new Date().toISOString(),
      sections: {}, // All sections organized by order
      fileInfo: { // Store file information for reference
        totalFiles: 0,
        sectionFiles: {}
      }
    };

    // 1. 個人資料表 (基本資料欄位)
    const basicInfoData = {};
    const basicInputs = document.querySelectorAll('input:not([data-dynamic]), textarea:not([data-dynamic]), select:not([data-dynamic])');
    basicInputs.forEach(input => {
      if (input.name && input.type !== 'file') {
        // Skip autobiography, study plan, and dynamic form fields
        const isAutobiographyField = input.closest('#autobiography-section');
        const isStudyPlanField = input.closest('#study-plan-section');
        const isDynamicField = input.closest('[data-dynamic]') || input.hasAttribute('data-dynamic');

        if (!isAutobiographyField && !isStudyPlanField && !isDynamicField) {
          if (input.type === 'checkbox' || input.type === 'radio') {
            basicInfoData[input.name] = input.checked;
          } else {
            basicInfoData[input.name] = input.value;
          }
        }
      }
    });

    if (Object.keys(basicInfoData).length > 0) {
      formData.sections['1_personalInfo'] = {
        title: '個人資料表',
        order: 1,
        data: basicInfoData
      };
    }

    // 2. 高中職在校成績證明
    const transcriptFiles = document.querySelectorAll('input[name*="transcript"]');
    const transcriptData = {};
    transcriptFiles.forEach(input => {
      if (input._uploadedFiles && input._uploadedFiles.length > 0) {
        transcriptData[input.name] = input._uploadedFiles.map(f => f.name);
        formData.fileInfo.totalFiles += input._uploadedFiles.length;
        formData.fileInfo.sectionFiles['transcript'] = input._uploadedFiles.length;
      }
    });

    if (Object.keys(transcriptData).length > 0) {
      formData.sections['2_transcript'] = {
        title: '高中職在校成績證明',
        order: 2,
        data: transcriptData
      };
    }

    // Helper function to collect section data
    const collectSectionData = (listId, itemSelector, sectionTitle, order) => {
      const listElement = document.getElementById(listId);
      if (listElement) {
        const items = listElement.querySelectorAll(itemSelector);
        const sectionData = [];

        items.forEach((item) => {
          const itemData = {};
          const inputs = item.querySelectorAll('input, textarea, select');

          inputs.forEach(input => {
            if (input.name) {
              if (input.type === 'file') {
                if (input._uploadedFiles && input._uploadedFiles.length > 0) {
                  const fileNames = input._uploadedFiles.map(f => f.name);
                  itemData[input.name + '_fileNames'] = fileNames;

                  formData.fileInfo.totalFiles += fileNames.length;
                  if (!formData.fileInfo.sectionFiles[listId]) {
                    formData.fileInfo.sectionFiles[listId] = 0;
                  }
                  formData.fileInfo.sectionFiles[listId] += fileNames.length;
                }
              } else if (input.type === 'checkbox' || input.type === 'radio') {
                itemData[input.name] = input.checked;
              } else {
                itemData[input.name] = input.value;
              }
            }
          });

          sectionData.push(itemData);
        });

        if (sectionData.length > 0) {
          formData.sections[`${order}_${listId}`] = {
            title: sectionTitle,
            order: order,
            data: sectionData
          };
        }
      }
    };

    // 3. 成果作品
    collectSectionData('projectsList', '.project-item', '成果作品', 3);

    // 4. 小論文
    collectSectionData('essaysList', '.essay-item', '小論文', 4);

    // 5. 競賽成果
    collectSectionData('awardsList', '.award-item', '競賽成果', 5);

    // 6. 社團參與證明、學生幹部證明、社會服務證明
    collectSectionData('activitiesList', '.activity-item', '社團參與證明、學生幹部證明、社會服務證明', 6);

    // 7. 英語聽力測驗證明、英語能力檢定證明、證照證明、數理能力檢定證明
    collectSectionData('certificationsList', '.certification-item', '英語聽力測驗證明、英語能力檢定證明、證照證明、數理能力檢定證明', 7);

    // 8. 自傳
    const autobiographySection = document.getElementById('autobiography-section');
    if (autobiographySection) {
      const autobiographyData = {};
      const inputs = autobiographySection.querySelectorAll('input, textarea, select');
      inputs.forEach(input => {
        if (input.name && input.type !== 'file') {
          if (input.type === 'checkbox' || input.type === 'radio') {
            autobiographyData[input.name] = input.checked;
          } else {
            autobiographyData[input.name] = input.value;
          }
        }
      });

      if (Object.keys(autobiographyData).length > 0) {
        formData.sections['8_autobiography'] = {
          title: '自傳',
          order: 8,
          data: autobiographyData
        };
      }
    }

    // 9. 讀書計劃
    const studyPlanSection = document.getElementById('study-plan-section');
    if (studyPlanSection) {
      const studyPlanData = {};
      const inputs = studyPlanSection.querySelectorAll('input, textarea, select');
      inputs.forEach(input => {
        if (input.name && input.type !== 'file') {
          if (input.type === 'checkbox' || input.type === 'radio') {
            studyPlanData[input.name] = input.checked;
          } else {
            studyPlanData[input.name] = input.value;
          }
        }
      });

      if (Object.keys(studyPlanData).length > 0) {
        formData.sections['9_studyPlan'] = {
          title: '讀書計劃',
          order: 9,
          data: studyPlanData
        };
      }
    }

    // 10. 體驗資歷
    collectSectionData('experiencesList', '.experience-item', '體驗資歷', 10);

    // 為了向後兼容草稿功能，也創建舊格式的 staticFields 和 dynamicForms
    const legacyFormat = {
      staticFields: {},
      dynamicForms: {}
    };

    // 從 sections 重新建構 staticFields
    if (formData.sections['1_personalInfo']) {
      Object.assign(legacyFormat.staticFields, formData.sections['1_personalInfo'].data);
    }
    if (formData.sections['2_transcript']) {
      Object.assign(legacyFormat.staticFields, formData.sections['2_transcript'].data);
    }

    // 從 sections 重新建構 dynamicForms
    Object.entries(formData.sections).forEach(([key, section]) => {
      if (key.includes('_autobiography')) {
        legacyFormat.dynamicForms['autobiography'] = section.data;
      } else if (key.includes('_studyPlan')) {
        legacyFormat.dynamicForms['studyPlan'] = section.data;
      } else if (key.includes('_projectsList')) {
        legacyFormat.dynamicForms['projectsList'] = section.data;
      } else if (key.includes('_essaysList')) {
        legacyFormat.dynamicForms['essaysList'] = section.data;
      } else if (key.includes('_awardsList')) {
        legacyFormat.dynamicForms['awardsList'] = section.data;
      } else if (key.includes('_activitiesList')) {
        legacyFormat.dynamicForms['activitiesList'] = section.data;
      } else if (key.includes('_certificationsList')) {
        legacyFormat.dynamicForms['certificationsList'] = section.data;
      } else if (key.includes('_experiencesList')) {
        legacyFormat.dynamicForms['experiencesList'] = section.data;
      }
    });

    // 添加舊格式到新資料結構中以保持向後兼容
    formData.staticFields = legacyFormat.staticFields;
    formData.dynamicForms = legacyFormat.dynamicForms;

    return formData;
  }
};

// Export for global access
window.FormDataCollector = FormDataCollector;
window.collectFormData = FormDataCollector.collectFormData;