/**
 * JEE/NEET/CET College Predictor & Counseling Suite - Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE ---
  const state = {
    currentScreen: 'landing', // 'landing', 'wizard', 'engine-loader', 'results'
    currentStep: 1,
    inputs: {
      exams: [
        { id: 1, exam: 'JEE Main', rank: 3500, roll: '' } // Default row
      ],
      category: 'General',
      gender: 'Gender-Neutral',
      domicile: '',
      careerFocus: 'Industry',
      maxBudget: 350000,
      loanInterest: 9.5,
      loanTenure: 7,
      isBranchFlexible: true,
      branches: [],
      cityPreference: 'Any',
      campusPreference: 'Any'
    },
    selectedForCompare: [], // List of college objects (max 3)
    activeResultTab: 'predictions-tab',
    activeMobileKanbanCol: 'col-safe', // For mobile swipeable columns
    fetchedRanks: {
      'JEE Main': 1420,
      'JEE Advanced': 980,
      'NEET': 620,
      'MHT-CET': 88,
      'WBJEE': 105,
      'VITEEE': 1120,
      'COMEDK': 640
    }
  };

  // --- CONSTANTS ---
  const ALL_EXAMS = ["JEE Main", "JEE Advanced", "NEET", "MHT-CET", "WBJEE", "VITEEE", "COMEDK"];
  
  const BRANCHES = {
    "Engineering": ["Computer Science Engineering", "Electronics & Communication Engineering", "Mechanical Engineering", "Civil Engineering", "Electrical Engineering", "Aerospace Engineering"],
    "Medical": ["MBBS", "BDS"]
  };

  const CATEGORY_MULTIPLIERS = {
    "General": 1.0,
    "OBC": 1.5,
    "EWS": 1.25,
    "SC": 4.0,
    "ST": 6.0
  };

  let rowCounter = 1;
  let activeFetchRowId = null;

  // --- DOM ELEMENTS ---
  const screens = {
    landing: document.getElementById('landing-screen'),
    wizard: document.getElementById('wizard-screen'),
    loader: document.getElementById('engine-loader-screen'),
    results: document.getElementById('results-screen')
  };

  const steps = {
    1: document.getElementById('step-1'),
    2: document.getElementById('step-2'),
    3: document.getElementById('step-3'),
    4: document.getElementById('step-4')
  };

  // Buttons
  const startBtn = document.getElementById('start-btn');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const addExamRowBtn = document.getElementById('add-exam-row-btn');
  const editSearchBtn = document.getElementById('edit-search-btn');
  const compareNowBtn = document.getElementById('compare-now-btn');
  const clearCompareBtn = document.getElementById('clear-compare-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');
  
  // Scorecard Fetch Modal Elements
  const fetchModal = document.getElementById('fetch-modal');
  const closeFetchModal = document.getElementById('close-fetch-modal');
  const verifyFetchBtn = document.getElementById('verify-fetch-btn');
  const rollInput = document.getElementById('roll-input');

  // Step 2 Profile Inputs
  const categoryChips = document.querySelectorAll('#category-chip-grid .chip');
  const genderToggles = document.querySelectorAll('#gender-toggle-group .toggle-btn');
  const domicileSelect = document.getElementById('domicile-select');
  const focusOptions = document.querySelectorAll('#career-focus-selector .focus-option');

  // Step 3 Financial Inputs
  const budgetSlider = document.getElementById('budget-slider');
  const budgetValueText = document.getElementById('budget-value');
  const rateSlider = document.getElementById('rate-slider');
  const rateValueText = document.getElementById('rate-value');
  const tenureSlider = document.getElementById('tenure-slider');
  const tenureValueText = document.getElementById('tenure-value');
  const emiAmountDisplay = document.getElementById('emi-amount-display');

  // Step 4 Preferences Inputs
  const branchFlexibleCheckbox = document.getElementById('branch-flexible-checkbox');
  const branchSelectionContainer = document.getElementById('branch-selection-container');
  const branchChipGrid = document.getElementById('branch-chip-grid');
  const cityToggles = document.querySelectorAll('#city-toggle-group .toggle-btn');
  const campusChips = document.querySelectorAll('#campus-governance-grid .chip');

  // Wizard Navigation Indicators
  const progressBarFill = document.getElementById('progress-bar-fill');
  const stepIndicators = document.querySelectorAll('.step-indicator');

  // Loader Elements
  const loaderStatusText = document.getElementById('loader-status-text');
  const miniProgressFill = document.getElementById('mini-progress-fill');

  // Dashboard Tabs & Columns
  const tabLinks = document.querySelectorAll('.tab-link');
  const tabContents = document.querySelectorAll('.tab-content');
  const mobileKanbanBtns = document.querySelectorAll('.mobile-tab-btn');
  const kanbanColumns = document.querySelectorAll('.kanban-col');

  // Kanban grids list
  const lists = {
    safe: document.getElementById('list-safe'),
    mod: document.getElementById('list-mod'),
    amb: document.getElementById('list-amb')
  };

  const counts = {
    safe: document.getElementById('count-safe'),
    mod: document.getElementById('count-mod'),
    amb: document.getElementById('count-amb')
  };

  // Timeline & ROI grids
  const financeRoiGrid = document.getElementById('finance-roi-grid');
  const alternativesAiGrid = document.getElementById('alternatives-ai-grid');
  const timelineFlowContainer = document.getElementById('timeline-flow-container');
  const dashboardSummaryText = document.getElementById('dashboard-summary-text');

  // Compare elements
  const comparisonDrawer = document.getElementById('comparison-drawer');
  const comparisonCountText = document.getElementById('comparison-count');
  const compareModal = document.getElementById('compare-modal');
  const comparisonTable = document.getElementById('comparison-table');
  const comparisonCardsMobile = document.getElementById('comparison-cards-mobile');

  // CTA form
  const ctaForm = document.getElementById('cta-form');
  const ctaSuccessMsg = document.getElementById('cta-success-msg');
  const ctaResetBtn = document.getElementById('cta-reset-btn');

  // --- INITIALIZATION ---
  function init() {
    lucide.createIcons();
    setupEventListeners();
    renderExamRows();
    updateBudgetSliderText();
    recalculateStep3MockEMI();
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    // Nav Toggles
    startBtn.addEventListener('click', () => switchScreen('wizard'));
    prevBtn.addEventListener('click', handlePrevStep);
    nextBtn.addEventListener('click', handleNextStep);
    editSearchBtn.addEventListener('click', () => switchScreen('wizard'));

    // Step 1: Exams management
    addExamRowBtn.addEventListener('click', addExamRow);

    // Modal Close
    closeFetchModal.addEventListener('click', () => {
      fetchModal.classList.remove('active');
    });
    verifyFetchBtn.addEventListener('click', handleScorecardVerify);

    // Step 2: Category
    categoryChips.forEach(chip => {
      chip.addEventListener('click', () => {
        categoryChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.inputs.category = chip.dataset.value;
      });
    });

    // Step 2: Gender
    genderToggles.forEach(btn => {
      btn.addEventListener('click', () => {
        genderToggles.forEach(g => g.classList.remove('active'));
        btn.classList.add('active');
        state.inputs.gender = btn.dataset.gender;
      });
    });

    // Step 2: Domicile State
    domicileSelect.addEventListener('change', (e) => {
      state.inputs.domicile = e.target.value;
    });

    // Step 2: Career focus
    focusOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        focusOptions.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        state.inputs.careerFocus = opt.dataset.focus;
      });
    });

    // Step 3: Budget slider change
    budgetSlider.addEventListener('input', () => {
      updateBudgetSliderText();
      recalculateStep3MockEMI();
    });

    // Step 3: Loan slider changes
    rateSlider.addEventListener('input', (e) => {
      rateValueText.textContent = `${e.target.value}%`;
      state.inputs.loanInterest = parseFloat(e.target.value);
      recalculateStep3MockEMI();
    });
    
    tenureSlider.addEventListener('input', (e) => {
      tenureValueText.textContent = `${e.target.value} Years`;
      state.inputs.loanTenure = parseInt(e.target.value, 10);
      recalculateStep3MockEMI();
    });

    // Step 4: Branch selections
    branchFlexibleCheckbox.addEventListener('change', (e) => {
      state.inputs.isBranchFlexible = e.target.checked;
      if (e.target.checked) {
        branchSelectionContainer.style.display = 'none';
        state.inputs.branches = [];
      } else {
        branchSelectionContainer.style.display = 'flex';
        renderBranchPreferenceChips();
      }
    });

    // Step 4: City Toggles
    cityToggles.forEach(btn => {
      btn.addEventListener('click', () => {
        cityToggles.forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        state.inputs.cityPreference = btn.dataset.city;
      });
    });

    // Step 4: Campus Governance
    campusChips.forEach(chip => {
      chip.addEventListener('click', () => {
        campusChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.inputs.campusPreference = chip.dataset.value;
      });
    });

    // Dashboard Tabs
    tabLinks.forEach(link => {
      link.addEventListener('click', () => {
        tabLinks.forEach(l => l.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        link.classList.add('active');
        const contentId = link.dataset.tab;
        document.getElementById(contentId).classList.add('active');
        state.activeResultTab = contentId;
      });
    });

    // Mobile Kanban Tab Selectors
    mobileKanbanBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        mobileKanbanBtns.forEach(b => b.classList.remove('active'));
        kanbanColumns.forEach(c => c.classList.remove('active-col'));
        
        btn.classList.add('active');
        const colId = btn.dataset.column;
        document.getElementById(colId).classList.add('active-col');
        state.activeMobileKanbanCol = colId;
      });
    });

    // Compare trigger actions
    clearCompareBtn.addEventListener('click', clearComparison);
    compareNowBtn.addEventListener('click', openComparisonModal);
    closeModalBtn.addEventListener('click', closeComparisonModal);
    compareModal.addEventListener('click', (e) => {
      if (e.target === compareModal) closeComparisonModal();
    });

    // Counseling Request Form
    ctaForm.addEventListener('submit', handleCounselingSubmit);
    if (ctaResetBtn) {
      ctaResetBtn.addEventListener('click', () => {
        ctaForm.reset();
        ctaForm.style.display = 'flex';
        ctaSuccessMsg.style.display = 'none';
        
        const submitBtn = ctaForm.querySelector('button[type="submit"]');
        submitBtn.removeAttribute('disabled');
        submitBtn.innerHTML = `Request Free Mentorship <i data-lucide="arrow-right"></i>`;
        lucide.createIcons();
      });
    }

    const backToTopBtn = document.querySelector('.back-to-top-btn');
    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // --- SCREEN FLOWS ---
  function switchScreen(screenName) {
    state.currentScreen = screenName;
    
    // Hide all screens
    Object.values(screens).forEach(s => s.classList.remove('active'));
    
    // Show active screen
    screens[screenName].classList.add('active');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (screenName === 'engine-loader') {
      runRegressionEngine();
    }
  }

  function handleNextStep() {
    if (!validateCurrentStep()) return;

    if (state.currentStep < 4) {
      state.currentStep++;
      updateWizardUI();
    } else {
      switchScreen('engine-loader');
    }
  }

  function handlePrevStep() {
    if (state.currentStep > 1) {
      state.currentStep--;
      updateWizardUI();
    }
  }

  function validateCurrentStep() {
    if (state.currentStep === 1) {
      // Must have at least one exam with a valid rank
      if (state.inputs.exams.length === 0) {
        alert("Please add at least one exam score to proceed.");
        return false;
      }
      for (let i = 0; i < state.inputs.exams.length; i++) {
        const item = state.inputs.exams[i];
        if (isNaN(item.rank) || item.rank <= 0) {
          alert(`Please enter a valid rank for ${item.exam}.`);
          return false;
        }
      }
    } else if (state.currentStep === 2) {
      if (!state.inputs.domicile) {
        alert("Please select your Home Domicile state to evaluate regional state seats.");
        domicileSelect.focus();
        return false;
      }
    } else if (state.currentStep === 4) {
      if (!state.inputs.isBranchFlexible && state.inputs.branches.length === 0) {
        alert("Please select at least one branch or toggle the branch flexibility checkbox.");
        return false;
      }
    }
    return true;
  }

  function updateWizardUI() {
    // Show active wizard card step
    Object.keys(steps).forEach(stepNum => {
      if (parseInt(stepNum) === state.currentStep) {
        steps[stepNum].classList.add('active');
      } else {
        steps[stepNum].classList.remove('active');
      }
    });

    // Toggle Back button
    if (state.currentStep === 1) {
      prevBtn.style.visibility = 'hidden';
    } else {
      prevBtn.style.visibility = 'visible';
    }

    // Toggle next button text
    if (state.currentStep === 4) {
      nextBtn.innerHTML = `Analyze & Predict <i data-lucide="sparkles"></i>`;
    } else {
      nextBtn.innerHTML = `Next <i data-lucide="chevron-right"></i>`;
    }
    lucide.createIcons();

    // Progress percentage
    const progressPercent = ((state.currentStep - 1) / 3) * 100;
    progressBarFill.style.width = `${progressPercent}%`;

    // Step indicators highlight
    stepIndicators.forEach(indicator => {
      const idx = parseInt(indicator.dataset.step);
      if (idx < state.currentStep) {
        indicator.classList.remove('active');
        indicator.classList.add('completed');
      } else if (idx === state.currentStep) {
        indicator.classList.remove('completed');
        indicator.classList.add('active');
      } else {
        indicator.classList.remove('active', 'completed');
      }
    });
  }

  // --- STEP 1: ADDITIVE EXAMS ROWS ---
  function renderExamRows() {
    const container = document.getElementById('exams-list-container');
    container.innerHTML = '';

    state.inputs.exams.forEach(row => {
      const div = document.createElement('div');
      div.className = 'exam-row';
      div.dataset.id = row.id;

      let selectOptions = ALL_EXAMS.map(examName => `
        <option value="${examName}" ${row.exam === examName ? 'selected' : ''}>${examName}</option>
      `).join('');

      div.innerHTML = `
        <div class="exam-select-box">
          <select class="exam-select-trigger">
            ${selectOptions}
          </select>
        </div>
        <div class="exam-rank-box">
          <input type="number" class="exam-rank-trigger" placeholder="CRL Rank" value="${row.rank || ''}" min="1">
        </div>
        <div class="exam-fetch-box">
          <button type="button" class="btn btn-outline btn-sm fetch-score-trigger">
            <i data-lucide="sync"></i> Auto-Fetch
          </button>
        </div>
        <div>
          ${state.inputs.exams.length > 1 ? `
            <button type="button" class="remove-exam-btn" title="Remove Score">
              <i data-lucide="trash-2"></i>
            </button>
          ` : ''}
        </div>
      `;

      // Event hookups
      div.querySelector('.exam-select-trigger').addEventListener('change', (e) => {
        row.exam = e.target.value;
      });

      div.querySelector('.exam-rank-trigger').addEventListener('input', (e) => {
        row.rank = parseInt(e.target.value, 10);
      });

      div.querySelector('.fetch-score-trigger').addEventListener('click', () => {
        activeFetchRowId = row.id;
        rollInput.value = '';
        fetchModal.classList.add('active');
      });

      const removeBtn = div.querySelector('.remove-exam-btn');
      if (removeBtn) {
        removeBtn.addEventListener('click', () => {
          removeExamRow(row.id);
        });
      }

      container.appendChild(div);
    });

    lucide.createIcons();
  }

  function addExamRow() {
    rowCounter++;
    
    // Auto pick next unused exam if possible
    const usedExams = state.inputs.exams.map(e => e.exam);
    const unused = ALL_EXAMS.filter(e => !usedExams.includes(e));
    const nextExam = unused.length > 0 ? unused[0] : ALL_EXAMS[0];

    state.inputs.exams.push({
      id: rowCounter,
      exam: nextExam,
      rank: 5000,
      roll: ''
    });

    renderExamRows();
  }

  function removeExamRow(rowId) {
    state.inputs.exams = state.inputs.exams.filter(e => e.id !== rowId);
    renderExamRows();
  }

  function handleScorecardVerify() {
    const roll = rollInput.value.trim();
    if (!roll) {
      alert("Please enter your Application Roll Number.");
      return;
    }

    const row = state.inputs.exams.find(e => e.id === activeFetchRowId);
    if (!row) return;

    // Simulate Sync
    verifyFetchBtn.setAttribute('disabled', 'true');
    verifyFetchBtn.textContent = 'Syncing...';

    setTimeout(() => {
      // Pull simulated mock rank for this exam type
      const simulatedRank = state.fetchedRanks[row.exam] || 2500;
      row.rank = simulatedRank;
      row.roll = roll;
      
      verifyFetchBtn.removeAttribute('disabled');
      verifyFetchBtn.textContent = 'Verify & Sync Scorecard';
      fetchModal.classList.remove('active');
      
      renderExamRows();
    }, 1000);
  }

  // --- STEP 3: FINANCIAL MATH & ROI TEXTS ---
  function updateBudgetSliderText() {
    const val = parseInt(budgetSlider.value, 10);
    if (val >= 600000) {
      budgetValueText.textContent = "No Limit";
      state.inputs.maxBudget = Infinity;
    } else {
      budgetValueText.textContent = `₹${(val / 100000).toFixed(2)}L/year`;
      state.inputs.maxBudget = val;
    }
  }

  function recalculateStep3MockEMI() {
    // Baseline calculator displaying how variables affect a simulated loan
    // Assume an example total loan needed = ₹4.5 Lakhs
    const loanPrincipal = 450000;
    const monthlyRate = (state.inputs.loanInterest / 100) / 12;
    const totalMonths = state.inputs.loanTenure * 12;

    const emi = (loanPrincipal * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
    emiAmountDisplay.textContent = `₹${Math.round(emi).toLocaleString()}`;
  }

  // --- STEP 4: PREFERENCE CHIPS INJECTION ---
  function renderBranchPreferenceChips() {
    branchChipGrid.innerHTML = '';
    
    // Find all active exams, gather branches category
    const activeExams = state.inputs.exams.map(e => e.exam);
    let branchTypeToLoad = [];

    if (activeExams.includes("NEET")) {
      branchTypeToLoad = branchTypeToLoad.concat(BRANCHES["Medical"]);
    }
    // If they selected JEE or WBJEE or MHT-CET, load engineering
    const hasEngineeringExams = activeExams.some(e => ["JEE Main", "JEE Advanced", "MHT-CET", "WBJEE", "VITEEE", "COMEDK"].includes(e));
    if (hasEngineeringExams) {
      branchTypeToLoad = branchTypeToLoad.concat(BRANCHES["Engineering"]);
    }

    // De-duplicate
    const uniqueBranches = Array.from(new Set(branchTypeToLoad));

    if (uniqueBranches.length === 0) {
      branchChipGrid.innerHTML = `<span class="empty-state-text">No branch preferences available for selected exams.</span>`;
      return;
    }

    uniqueBranches.forEach(branch => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip ${state.inputs.branches.includes(branch) ? 'active' : ''}`;
      chip.textContent = branch;

      chip.addEventListener('click', () => {
        if (state.inputs.branches.includes(branch)) {
          state.inputs.branches = state.inputs.branches.filter(b => b !== branch);
          chip.classList.remove('active');
        } else {
          state.inputs.branches.push(branch);
          chip.classList.add('active');
        }
      });

      branchChipGrid.appendChild(chip);
    });
  }

  // --- STEP 5: REGRESSION CALCULATOR ANIMATED LOADER ---
  function runRegressionEngine() {
    const statuses = [
      "Loading historical 3-year cutoff ranges...",
      "Calibrating state quota domicile factors...",
      "Fitting regression margins (±5% confidence check)...",
      "Calculating placement ROI ratios...",
      "Matching career aspiration focus criteria...",
      "Synthesizing ratings and reviews..."
    ];

    let currentStatusIdx = 0;
    let progress = 0;

    const interval = setInterval(() => {
      progress += 5;
      miniProgressFill.style.width = `${progress}%`;

      if (progress % 20 === 0 && currentStatusIdx < statuses.length - 1) {
        currentStatusIdx++;
        loaderStatusText.textContent = statuses[currentStatusIdx];
      }

      if (progress >= 100) {
        clearInterval(interval);
        switchScreen('results');
      }
    }, 90);
  }

  // --- STEPS 6-8: MAIN INTERACTIVE DASHBOARD CONTROLLER ---
  function calculatePredictions() {
    // Update summary title
    const examSummary = state.inputs.exams.map(e => `${e.exam}: ${e.rank.toLocaleString()}`).join(' | ');
    dashboardSummaryText.textContent = `${examSummary} • Category: ${state.inputs.category} • Domicile: ${state.inputs.domicile}`;

    const predictions = {
      safe: [],
      moderate: [],
      ambitious: [],
      alternatives: []
    };

    // Loop mock records
    window.COLLEGE_DATA.forEach(row => {
      // 1. Domicile state / Quota filters
      // If domicile state does not match row.state, and row is state-quota specific (Home State), exclude.
      if (row.quota === "Home State" && row.state !== state.inputs.domicile) {
        return;
      }

      // Check if user has uploaded a rank for this specific exam
      const studentExamRecord = state.inputs.exams.find(e => e.exam === row.exam);
      if (!studentExamRecord) return; // Student didn't take this exam

      // 2. Preferences: Branch Filters
      if (!state.inputs.isBranchFlexible && state.inputs.branches.length > 0) {
        if (!state.inputs.branches.includes(row.branch)) return;
      }

      // 3. Preferences: City Tier Preference
      if (state.inputs.cityPreference !== 'Any' && row.cityTier !== state.inputs.cityPreference) {
        return;
      }

      // 4. Preferences: Campus Governance Preference
      if (state.inputs.campusPreference !== 'Any' && row.campusType !== state.inputs.campusPreference) {
        return;
      }

      // 5. Category Cutoff rank calculation
      let closingRank = null;
      if (row.category === state.inputs.category) {
        closingRank = row.lastYearClosingRank;
      } else if (row.category === 'General') {
        const multiplier = CATEGORY_MULTIPLIERS[state.inputs.category] || 1.0;
        closingRank = Math.round(row.lastYearClosingRank * multiplier);
      } else {
        return;
      }

      if (!closingRank) return;

      // Calculate Ratio
      const studentRank = studentExamRecord.rank;
      const ratio = studentRank / closingRank;

      let probability = 0;
      let status = '';
      let statusClass = '';
      let reasoningText = '';

      if (ratio < 0.85) {
        status = 'Safe';
        statusClass = 'safe';
        probability = Math.round(99 - (ratio * 15));
        reasoningText = `Last year's closing rank was ${closingRank.toLocaleString()} (${state.inputs.category} quota). You are ${Math.round(closingRank - studentRank).toLocaleString()} ranks ahead. Estimated chance of admission: ${probability}%.`;
      } else if (ratio >= 0.85 && ratio <= 1.1) {
        status = 'Moderate';
        statusClass = 'moderate';
        probability = Math.round(85 - ((ratio - 0.85) * 200));
        reasoningText = `Target fit. Closing cutoff was ${closingRank.toLocaleString()}. Your rank is within a ±5% variance margin. Estimated chance: ${probability}%.`;
      } else if (ratio > 1.1 && ratio <= 1.3) {
        status = 'Ambitious';
        statusClass = 'ambitious';
        probability = Math.round(35 - ((ratio - 1.1) * 100));
        reasoningText = `Dream option. Closing cutoff was ${closingRank.toLocaleString()}. Slightly ahead, but highly recommended as stretch preference choice. Chance: ${probability}%.`;
      } else if (ratio > 1.3 && ratio <= 1.6) {
        status = 'Alternative';
        statusClass = 'ambitious';
        probability = Math.round(15 - ((ratio - 1.3) * 50));
        reasoningText = `Alternative choice. Last cutoff was ${closingRank.toLocaleString()}. Worth monitoring during slide rounds. Chance: ${probability}%.`;
      } else {
        return; // Too far out
      }

      // Keep probability realistic
      probability = Math.max(5, Math.min(99, probability));

      // 6. Financial Loan Calculations for this card
      const yearlyFee = row.tuitionFeePerYear + row.hostelFeePerYear;
      let loanRequired = 0;
      let emiAmount = 0;
      let paybackPeriodYears = 0;
      
      const totalDegreesDuration = (row.branch === 'MBBS') ? 5 : 4;
      const totalFeesForCourse = yearlyFee * totalDegreesDuration;

      // Payback period
      paybackPeriodYears = (totalFeesForCourse / row.averagePackage);

      if (yearlyFee > state.inputs.maxBudget) {
        const yearlyLoanVal = yearlyFee - state.inputs.maxBudget;
        loanRequired = yearlyLoanVal * totalDegreesDuration;

        // EMI
        const monthlyRate = (state.inputs.loanInterest / 100) / 12;
        const totalMonths = state.inputs.loanTenure * 12;
        emiAmount = (loanRequired * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1);
      }

      const roiGrade = paybackPeriodYears <= 1.8 ? 'High' : (paybackPeriodYears <= 3.2 ? 'Moderate' : 'Low');

      const itemPrediction = {
        ...row,
        adjustedClosingRank: closingRank,
        status,
        statusClass,
        probability,
        reasoningText,
        loanRequired,
        emiAmount: Math.round(emiAmount),
        paybackPeriodYears: paybackPeriodYears.toFixed(1),
        roiGrade,
        examRank: studentRank,
        totalFeesForCourse
      };

      if (status === 'Alternative') {
        predictions.alternatives.push(itemPrediction);
      } else if (status === 'Safe') {
        predictions.safe.push(itemPrediction);
      } else if (status === 'Moderate') {
        predictions.moderate.push(itemPrediction);
      } else if (status === 'Ambitious') {
        predictions.ambitious.push(itemPrediction);
      }
    });

    renderPredictionsDashboard(predictions);
  }

  function renderPredictionsDashboard(predictions) {
    // 1. RENDER KANBAN DECISIONS MATRIX
    Object.keys(lists).forEach(key => {
      lists[key].innerHTML = '';
      const listData = predictions[key] || [];
      
      counts[key].textContent = listData.length;

      if (listData.length === 0) {
        lists[key].innerHTML = `<div class="empty-state-text" style="padding: 1.5rem; text-align: center; border: 1px dashed var(--border); border-radius: var(--radius-md);">No predictions matching this category.</div>`;
      } else {
        // Sort by probability DESC
        listData.sort((a, b) => b.probability - a.probability);
        listData.forEach(item => {
          lists[key].appendChild(createKanbanCard(item));
        });
      }
    });

    // 2. RENDER FINANCIAL ROI GRID
    renderFinancialRoiGrid(predictions);

    // 3. RENDER ALTERNATIVES TAB
    renderAlternativesTab(predictions);

    // 4. RENDER TIMELINE ROUNDS
    renderTimelineTab();

    // Default Mobile Active Kanban Column trigger
    mobileKanbanBtns.forEach(btn => {
      if (btn.dataset.column === state.activeMobileKanbanCol) {
        btn.classList.add('active');
        document.getElementById(state.activeMobileKanbanCol).classList.add('active-col');
      } else {
        btn.classList.remove('active');
        document.getElementById(btn.dataset.column).classList.remove('active-col');
      }
    });

    lucide.createIcons();
  }

  // Kanban Card Creator
  function createKanbanCard(item) {
    const card = document.createElement('div');
    card.className = 'result-card';

    const isSelected = state.selectedForCompare.some(c => c.college === item.college && c.branch === item.branch);
    
    let probabilityClass = 'high';
    if (item.probability < 40) probabilityClass = 'low';
    else if (item.probability < 80) probabilityClass = 'mid';

    let trendArrow = '➡️';
    if (item.trend === 'rising') trendArrow = '↗️';
    else if (item.trend === 'falling') trendArrow = '↘️';

    card.innerHTML = `
      <div class="card-header-row">
        <div>
          <span class="college-name">${item.college}</span>
          <div class="branch-name" style="margin-top: 0.2rem;">
            <i data-lucide="graduation-cap"></i> ${item.branch}
          </div>
        </div>
      </div>

      <div class="card-meta-row">
        <span class="probability-indicator ${probabilityClass}">
          <i data-lucide="sparkles"></i> ${item.probability}% Probability
        </span>
        <span class="trend-indicator ${item.trend}">
          Cutoff ${trendArrow}
        </span>
      </div>

      <div class="card-details-row">
        <div class="detail-item">
          <i data-lucide="map-pin"></i> ${item.state}
        </div>
        <div class="detail-item">
          <i data-lucide="wallet"></i> ₹${(item.tuitionFeePerYear / 100000).toFixed(1)}L/yr
        </div>
        <div class="detail-item">
          <i data-lucide="briefcase"></i> Avg ${formatPackage(item.averagePackage)}
        </div>
      </div>

      <div class="card-reasoning">
        <i data-lucide="info"></i>
        <span>${item.reasoningText}</span>
      </div>

      <!-- Expandable rating drawer inside card -->
      <div class="reviews-rating-drawer" id="ratings-drawer-${item.college.replace(/\s+/g, '')}-${item.branch.replace(/\s+/g, '')}">
        <span class="rating-drawer-title">Student Reviews Overview</span>
        ${renderReviewBars(item.ratings)}
      </div>

      <div class="card-actions-row">
        <button type="button" class="card-reviews-trigger">
          <i data-lucide="star"></i> View Reviews
        </button>
        <button type="button" class="compare-btn ${isSelected ? 'selected' : ''}">
          <i data-lucide="${isSelected ? 'check' : 'plus'}"></i> 
          <span>${isSelected ? 'Compare' : 'Add Compare'}</span>
        </button>
      </div>
    `;

    // Hook views reviews expansion toggle
    const ratingTrigger = card.querySelector('.card-reviews-trigger');
    const ratingDrawer = card.querySelector('.reviews-rating-drawer');
    ratingTrigger.addEventListener('click', () => {
      const isVisible = window.getComputedStyle(ratingDrawer).display !== 'none';
      if (isVisible) {
        ratingDrawer.style.display = 'none';
        ratingTrigger.innerHTML = `<i data-lucide="star"></i> View Reviews`;
      } else {
        ratingDrawer.style.display = 'flex';
        ratingTrigger.innerHTML = `<i data-lucide="eye-off"></i> Hide Reviews`;
      }
      lucide.createIcons();
    });

    // Hook Compare toggle
    const compareBtn = card.querySelector('.compare-btn');
    compareBtn.addEventListener('click', () => {
      toggleCompareItem(item, compareBtn);
    });

    return card;
  }

  function renderReviewBars(ratings) {
    if (!ratings) return '';
    const categories = [
      { key: 'collegeLife', label: 'College Life', icon: 'smile' },
      { key: 'placements', label: 'Placements', icon: 'briefcase' },
      { key: 'fees', label: 'ROI / Fees', icon: 'wallet' },
      { key: 'strictness', label: 'Strictness', icon: 'shield-alert' },
      { key: 'campus', label: 'Campus Infrastructure', icon: 'home' }
    ];

    return categories.map(cat => {
      const score = ratings[cat.key] || 3.0;
      const fillPercentage = (score / 5) * 100;
      return `
        <div class="rating-item-bar">
          <div class="rating-label-wrapper">
            <i data-lucide="${cat.icon}"></i>
            <span>${cat.label}</span>
          </div>
          <div class="rating-track">
            <div class="rating-fill" style="width: ${fillPercentage}%"></div>
          </div>
          <span class="rating-num">${score.toFixed(1)}/5</span>
        </div>
      `;
    }).join('');
  }

  function formatPackage(num) {
    return `₹${(num / 100000).toFixed(1)} LPA`;
  }

  // Financial ROI Tab Renderer
  function renderFinancialRoiGrid(predictions) {
    const allPredicted = []
      .concat(predictions.safe)
      .concat(predictions.moderate)
      .concat(predictions.ambitious);

    financeRoiGrid.innerHTML = '';

    if (allPredicted.length === 0) {
      financeRoiGrid.innerHTML = `<p style="padding: 1.5rem; color: var(--text-muted);">No ROI models calculated. Complete your rankings flow.</p>`;
      return;
    }

    // Header row
    const head = document.createElement('div');
    head.className = 'roi-row-item header';
    head.innerHTML = `
      <div class="roi-college-cell">College & Branch</div>
      <div>Yearly Fee</div>
      <div>Average Placement</div>
      <div>Payback Period</div>
      <div>Repayment Loan EMI</div>
    `;
    financeRoiGrid.appendChild(head);

    allPredicted.forEach(item => {
      const row = document.createElement('div');
      row.className = 'roi-row-item';

      const emiText = item.emiAmount > 0 
        ? `₹${item.emiAmount.toLocaleString()}/mo <br><small style="color:var(--text-muted);font-size:0.65rem;">(Loan: ₹${(item.loanRequired/100000).toFixed(1)}L)</small>` 
        : `<span style="color: var(--status-safe-text); font-weight:700;">₹0 (Within Budget)</span>`;

      row.innerHTML = `
        <div class="roi-college-cell">
          <strong>${item.college}</strong>
          <br><small style="color: var(--text-muted); font-weight:500;">${item.branch}</small>
        </div>
        <div>₹${((item.tuitionFeePerYear + item.hostelFeePerYear) / 100000).toFixed(1)}L/yr</div>
        <div style="font-weight: 600; color: var(--status-safe-text);">${formatPackage(item.averagePackage)}</div>
        <div class="roi-badge-cell">
          <strong>${item.paybackPeriodYears} Yrs</strong>
          <br><span class="${item.roiGrade.toLowerCase()}">${item.roiGrade} ROI</span>
        </div>
        <div>${emiText}</div>
      `;
      financeRoiGrid.appendChild(row);
    });
  }

  // Alternatives Drawer Renderer
  function renderAlternativesTab(predictions) {
    alternativesAiGrid.innerHTML = '';
    const list = predictions.alternatives || [];

    if (list.length === 0) {
      alternativesAiGrid.innerHTML = `<div class="empty-state-text" style="padding: 2rem; text-align: center;">No close alternative suggestions found. Ranks are aligned with target matrix options!</div>`;
      return;
    }

    list.forEach(item => {
      alternativesAiGrid.appendChild(createAlternativeCard(item));
    });
  }

  function createAlternativeCard(item) {
    const card = document.createElement('div');
    card.className = 'result-card';
    const isSelected = state.selectedForCompare.some(c => c.college === item.college && c.branch === item.branch);

    card.innerHTML = `
      <div class="card-header-row">
        <div>
          <span class="college-name">${item.college}</span>
          <div class="branch-name" style="margin-top: 0.2rem;">
            <i data-lucide="shuffle"></i> Swap Option: ${item.branch}
          </div>
        </div>
        <span class="status-badge" style="background-color: var(--primary-glow); color: var(--primary); border-color: var(--border);">Stretch</span>
      </div>

      <div class="card-details-row">
        <div class="detail-item">
          <i data-lucide="map-pin"></i> ${item.state}
        </div>
        <div class="detail-item">
          <i data-lucide="wallet"></i> ₹${((item.tuitionFeePerYear + item.hostelFeePerYear)/100000).toFixed(1)}L/yr
        </div>
        <div class="detail-item">
          <i data-lucide="briefcase"></i> Avg ${formatPackage(item.averagePackage)}
        </div>
      </div>

      <div class="card-reasoning">
        <i data-lucide="help-circle"></i>
        <span>${item.reasoningText}</span>
      </div>

      <div class="card-actions-row" style="justify-content: flex-end;">
        <button type="button" class="compare-btn ${isSelected ? 'selected' : ''}">
          <i data-lucide="${isSelected ? 'check' : 'plus'}"></i> 
          <span>${isSelected ? 'Added to Compare' : 'Add to Compare'}</span>
        </button>
      </div>
    `;

    // Hook Compare toggle
    const compareBtn = card.querySelector('.compare-btn');
    compareBtn.addEventListener('click', () => {
      toggleCompareItem(item, compareBtn);
    });

    return card;
  }

  // Timeline Event List Builder
  function renderTimelineTab() {
    timelineFlowContainer.innerHTML = '';
    const activeExams = state.inputs.exams.map(e => e.exam);
    const events = [];

    // Basic events
    events.push({
      date: "June 20, 2026",
      title: "Scorecard Upload Deadline",
      desc: "Ensure all roll card credentials are sync-verified in counseling databases.",
      completed: false
    });

    if (activeExams.some(e => ["JEE Main", "JEE Advanced"].includes(e))) {
      events.push({
        date: "June 22, 2026",
        title: "JoSAA Counseling Registration Starts",
        desc: "Login to JoSAA portal. Fill initial choices list with IITs, NITs, and IIITs.",
        completed: false
      });
      events.push({
        date: "June 29, 2026",
        title: "JoSAA Choice Locking Deadline",
        desc: "Freeze your priority listings. Keep Safe options in bottom-third of listings.",
        completed: false
      });
    }

    if (activeExams.includes("NEET")) {
      events.push({
        date: "July 2, 2026",
        title: "MCC NEET AIQ Seat Registrations",
        desc: "All India Quota counselling portal opens for Medical institutions.",
        completed: false
      });
      events.push({
        date: "July 10, 2026",
        title: "NEET Round 1 Seat Allocation",
        desc: "Verify allotments. Decide Freeze/Slide options before state portal registrations.",
        completed: false
      });
    }

    if (activeExams.includes("MHT-CET")) {
      events.push({
        date: "July 5, 2026",
        title: "DTE Maharashtra CAP Portal Registration",
        desc: "Enter details for CAP Round 1 seat allocations for VJTI, COEP, etc.",
        completed: false
      });
    }

    if (activeExams.includes("WBJEE")) {
      events.push({
        date: "July 8, 2026",
        title: "WBJEE Choice Filling & Locking",
        desc: "Counselling choice logs lock for Jadavpur and state engineering units.",
        completed: false
      });
    }

    events.push({
      date: "July 18, 2026",
      title: "Reporting to Institutes",
      desc: "Report to allocated colleges with scorecards, domicile proofs, and fee checks.",
      completed: false
    });

    events.forEach((ev, index) => {
      const row = document.createElement('div');
      row.className = 'timeline-item-row';
      row.innerHTML = `
        <div class="timeline-circle"></div>
        <div class="timeline-content-card">
          <div class="timeline-details">
            <h5>${ev.date}: ${ev.title}</h5>
            <p>${ev.desc}</p>
          </div>
          <div>
            <input type="checkbox" class="timeline-checkbox-trigger" id="tl-check-${index}">
          </div>
        </div>
      `;

      const check = row.querySelector('.timeline-checkbox-trigger');
      check.addEventListener('change', (e) => {
        if (e.target.checked) {
          row.classList.add('completed');
        } else {
          row.classList.remove('completed');
        }
      });

      timelineFlowContainer.appendChild(row);
    });
  }

  // --- COMPARISON MANAGEMENT ---
  function toggleCompareItem(item, buttonEl) {
    const index = state.selectedForCompare.findIndex(c => c.college === item.college && c.branch === item.branch);

    if (index !== -1) {
      // Remove
      state.selectedForCompare.splice(index, 1);
      buttonEl.classList.remove('selected');
      buttonEl.innerHTML = `<i data-lucide="plus"></i> <span>Add Compare</span>`;
    } else {
      // Add
      if (state.selectedForCompare.length >= 3) {
        alert("You can compare a maximum of 3 colleges side-by-side.");
        return;
      }
      state.selectedForCompare.push(item);
      buttonEl.classList.add('selected');
      buttonEl.innerHTML = `<i data-lucide="check"></i> <span>Added</span>`;
    }

    lucide.createIcons();
    updateComparisonDrawer();
  }

  function updateComparisonDrawer() {
    const count = state.selectedForCompare.length;
    
    if (count > 0) {
      comparisonDrawer.classList.add('active');
      comparisonCountText.textContent = `${count} College${count > 1 ? 's' : ''} selected (max 3)`;
      
      if (count >= 2) {
        compareNowBtn.removeAttribute('disabled');
      } else {
        compareNowBtn.setAttribute('disabled', 'true');
      }
    } else {
      comparisonDrawer.classList.remove('active');
    }
  }

  function clearComparison() {
    state.selectedForCompare = [];
    updateComparisonDrawer();
    
    // Reset buttons on cards
    document.querySelectorAll('.compare-btn').forEach(btn => {
      btn.classList.remove('selected');
      btn.innerHTML = `<i data-lucide="plus"></i> <span>Add Compare</span>`;
    });
    
    lucide.createIcons();
  }

  function openComparisonModal() {
    if (state.selectedForCompare.length < 2) return;

    buildComparisonTable();
    compareModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeComparisonModal() {
    compareModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function buildComparisonTable() {
    const items = state.selectedForCompare;
    
    // Desktop Layout
    let tableHtml = `
      <thead>
        <tr>
          <th>Metric</th>
          ${items.map(item => `<th>${item.college}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="col-header">Branch</td>
          ${items.map(item => `<td><strong>${item.branch}</strong></td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">Admission Chances</td>
          ${items.map(item => `<td class="badge-cell"><span class="status-badge ${item.statusClass}">${item.status === 'Alternative' ? 'Ambitious' : item.status}</span></td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">Tuition Fees</td>
          ${items.map(item => `<td>₹${(item.tuitionFeePerYear/100000).toFixed(2)}L/yr</td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">Average Package</td>
          ${items.map(item => `<td style="color:var(--status-safe-text); font-weight:700;">${formatPackage(item.averagePackage)}</td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">ROI Payback</td>
          ${items.map(item => `<td><strong>${item.paybackPeriodYears} Years</strong> <br><small style="color:var(--text-light); text-transform:uppercase;">(${item.roiGrade} ROI)</small></td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">Campus Type</td>
          ${items.map(item => `<td>${item.campusType} Domicile</td>`).join('')}
        </tr>
        <tr>
          <td class="col-header">Ratings Overview</td>
          ${items.map(item => `<td>
            Life: ${item.ratings.collegeLife.toFixed(1)}/5<br>
            Campus: ${item.ratings.campus.toFixed(1)}/5<br>
            Strictness: ${item.ratings.strictness.toFixed(1)}/5
          </td>`).join('')}
        </tr>
      </tbody>
    `;
    comparisonTable.innerHTML = tableHtml;

    // Mobile Stacking Layout
    let cardsHtml = '';
    items.forEach(item => {
      cardsHtml += `
        <div class="mobile-compare-card">
          <div class="mobile-compare-header">
            <span class="mobile-compare-title">${item.college}</span>
            <span class="status-badge ${item.statusClass}">${item.status === 'Alternative' ? 'Ambitious' : item.status}</span>
          </div>
          <div class="mobile-compare-row">
            <span class="mobile-compare-label">Branch</span>
            <span class="mobile-compare-value">${item.branch}</span>
          </div>
          <div class="mobile-compare-row">
            <span class="mobile-compare-label">Tuition Fee</span>
            <span class="mobile-compare-value">₹${(item.tuitionFeePerYear/100000).toFixed(2)}L/yr</span>
          </div>
          <div class="mobile-compare-row">
            <span class="mobile-compare-label">Average Placement</span>
            <span class="mobile-compare-value" style="color:var(--status-safe-text);">${formatPackage(item.averagePackage)}</span>
          </div>
          <div class="mobile-compare-row">
            <span class="mobile-compare-label">Payback Period</span>
            <span class="mobile-compare-value">${item.paybackPeriodYears} Years (${item.roiGrade} ROI)</span>
          </div>
          <div class="mobile-compare-row">
            <span class="mobile-compare-label">Reviews</span>
            <span class="mobile-compare-value">Life: ${item.ratings.collegeLife.toFixed(1)}/5 | Campus: ${item.ratings.campus.toFixed(1)}/5</span>
          </div>
        </div>
      `;
    });
    comparisonCardsMobile.innerHTML = cardsHtml;

    lucide.createIcons();
  }

  // --- CTA COUNSELING funnel ---
  function handleCounselingSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('cta-name').value.trim();
    const phone = document.getElementById('cta-phone').value.trim();

    if (!name || !phone) return;

    const submitBtn = ctaForm.querySelector('button[type="submit"]');
    submitBtn.setAttribute('disabled', 'true');
    submitBtn.innerHTML = `Submitting Request...`;

    setTimeout(() => {
      ctaForm.style.display = 'none';
      ctaSuccessMsg.style.display = 'flex';
      
      console.log("LEAD CAPTURED:", {
        name,
        phone,
        filtersApplied: state.inputs
      });
    }, 1200);
  }

  // Start app
  init();
});
