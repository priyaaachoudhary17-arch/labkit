(function () {
  'use strict';

  const Logic = window.LabKitLogic;

  let state = null;
  let activeTab = 'equipment';
  let eqFilters = { search: '', category: 'All', availableOnly: false };
  let myFilters = { roll: '', status: 'All' };
  let deskFilters = { status: 'All', search: '' };
  let selectedItemIdForForm = '';

  const el = {
    simTodayInput: document.getElementById('sim-today-input'),
    simBadge: document.getElementById('sim-badge'),
    resetTodayBtn: document.getElementById('reset-today-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    deskExportCsvBtn: document.getElementById('desk-export-csv-btn'),
    dashExportCsvBtn: document.getElementById('dash-export-csv-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    themeIconMoon: document.getElementById('theme-icon-moon'),
    themeIconSun: document.getElementById('theme-icon-sun'),
    resetDemoBtn: document.getElementById('reset-demo-btn'),

    navTabs: document.querySelectorAll('.nav-tab'),
    navBadgeEq: document.getElementById('nav-badge-equipment'),
    navBadgeMy: document.getElementById('nav-badge-my-requests'),
    navBadgeDesk: document.getElementById('nav-badge-lab-desk'),
    navBadgeOverdue: document.getElementById('nav-badge-overdue'),
    views: {
      equipment: document.getElementById('view-equipment'),
      request: document.getElementById('view-request'),
      'my-requests': document.getElementById('view-my-requests'),
      'lab-desk': document.getElementById('view-lab-desk'),
      dashboard: document.getElementById('view-dashboard')
    },

    eqSummaryChips: document.getElementById('equipment-summary-chips'),
    eqSearchInput: document.getElementById('eq-search-input'),
    eqSearchClear: document.getElementById('eq-search-clear'),
    eqCategorySelect: document.getElementById('eq-category-select'),
    eqAvailableOnly: document.getElementById('eq-available-only'),
    eqGrid: document.getElementById('equipment-grid'),
    eqEmpty: document.getElementById('equipment-empty'),
    eqResetFiltersBtn: document.getElementById('eq-reset-filters-btn'),

    borrowForm: document.getElementById('borrow-form'),
    reqFeedbackBanner: document.getElementById('req-feedback-banner'),
    reqStudentName: document.getElementById('req-student-name'),
    reqRollNumber: document.getElementById('req-roll-number'),
    reqItemSelect: document.getElementById('req-item-select'),
    reqItemHint: document.getElementById('req-item-hint'),
    reqQuantity: document.getElementById('req-quantity'),
    reqBorrowDate: document.getElementById('req-borrow-date'),
    reqReturnDate: document.getElementById('req-return-date'),
    reqTodayHint: document.getElementById('req-today-hint'),
    reqDurationHint: document.getElementById('req-duration-hint'),
    reqClearBtn: document.getElementById('req-clear-btn'),
    studentStatusBox: document.getElementById('student-status-box'),

    myRollFilter: document.getElementById('my-roll-filter'),
    myRollClear: document.getElementById('my-roll-clear'),
    myStatusFilter: document.getElementById('my-status-filter'),
    myRollChips: document.getElementById('my-roll-chips'),
    myRequestsContainer: document.getElementById('my-requests-container'),

    deskFeedbackBanner: document.getElementById('desk-feedback-banner'),
    deskStatusTabs: document.getElementById('desk-status-tabs'),
    deskSearchInput: document.getElementById('desk-search-input'),
    labDeskContainer: document.getElementById('lab-desk-container'),

    dashboardKpis: document.getElementById('dashboard-kpis'),
    dashOverdueList: document.getElementById('dash-overdue-list'),
    dashTopItems: document.getElementById('dash-top-items'),
    dashGotoDeskBtn: document.getElementById('dash-goto-desk-btn'),

    toastContainer: document.getElementById('toast-container')
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(Logic.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.equipment) && Array.isArray(parsed.requests)) {
          if (!Logic.isValidDateString(parsed.today)) {
            parsed.today = Logic.getRealTodayDateStr();
          }
          return parsed;
        }
      }
    } catch (_) {
      // Fall back to fresh state
    }
    const fresh = Logic.createInitialState(Logic.getRealTodayDateStr());
    saveState(fresh);
    return fresh;
  }

  function saveState(nextState) {
    state = nextState;
    try {
      localStorage.setItem(Logic.STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      showToast('Could not persist data to browser storage.', 'error');
    }
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type) {
    const kind = type || 'info';
    const toast = document.createElement('div');
    toast.className = `toast toast-${kind}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" class="btn btn-ghost btn-xs" aria-label="Dismiss">&times;</button>
    `;
    const closeBtn = toast.querySelector('button');
    closeBtn.addEventListener('click', () => toast.remove());
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.isConnected) {
        toast.remove();
      }
    }, 4500);
  }

  function setAlert(bannerEl, message, type, actionsHtml) {
    if (!message) {
      bannerEl.className = 'alert hidden';
      bannerEl.innerHTML = '';
      return;
    }
    bannerEl.className = `alert alert-${type}`;
    bannerEl.innerHTML = `
      <div>${escapeHtml(message)}</div>
      ${actionsHtml ? `<div class="alert-actions">${actionsHtml}</div>` : ''}
    `;
  }

  // Theme management
  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(Logic.THEME_KEY);
    } catch (_) {}
    const prefersDark = Boolean(
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    const isDark = saved ? saved === 'dark' : prefersDark;
    applyTheme(isDark);
  }

  function applyTheme(isDark) {
    document.documentElement.classList.toggle('dark', isDark);
    el.themeIconMoon.classList.toggle('hidden', isDark);
    el.themeIconSun.classList.toggle('hidden', !isDark);
    try {
      localStorage.setItem(Logic.THEME_KEY, isDark ? 'dark' : 'light');
    } catch (_) {}
  }

  // Navigation
  function switchTab(tabName) {
    activeTab = tabName;
    el.navTabs.forEach((btn) => {
      const isCurrent = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });
    Object.keys(el.views).forEach((key) => {
      const active = key === tabName;
      el.views[key].classList.toggle('active', active);
      el.views[key].classList.toggle('hidden', !active);
    });

    if (tabName === 'request') {
      syncBorrowFormOptions();
    }
    renderAll();
  }

  // Header & Badges
  function renderHeader() {
    const realToday = Logic.getRealTodayDateStr();
    el.simTodayInput.value = state.today;
    const isSimulated = state.today !== realToday;
    el.simBadge.classList.toggle('hidden', !isSimulated);
    el.resetTodayBtn.classList.toggle('hidden', !isSimulated);

    const stats = Logic.getDashboardStats(state);
    const availableItems = state.equipment.filter((e) => e.availableUnits > 0).length;
    el.navBadgeEq.textContent = `${availableItems}/${state.equipment.length}`;

    const activeTotal = state.requests.filter(
      (r) => r.status === 'Pending' || r.status === 'Approved'
    ).length;
    el.navBadgeMy.textContent = String(activeTotal);
    el.navBadgeDesk.textContent = String(stats.pendingCount);

    if (stats.overdueCount > 0) {
      el.navBadgeOverdue.textContent = `${stats.overdueCount} overdue`;
      el.navBadgeOverdue.classList.remove('hidden');
    } else {
      el.navBadgeOverdue.classList.add('hidden');
    }
  }

  // Equipment View
  function populateCategoryDropdown() {
    const categories = Logic.getCategories(state.equipment);
    const current = eqFilters.category;
    el.eqCategorySelect.innerHTML = categories
      .map((cat) => `<option value="${escapeHtml(cat)}">${cat === 'All' ? 'All Categories' : escapeHtml(cat)}</option>`)
      .join('');
    el.eqCategorySelect.value = categories.includes(current) ? current : 'All';
  }

  function renderEquipment() {
    populateCategoryDropdown();

    const totalUnits = state.equipment.reduce((acc, i) => acc + i.totalUnits, 0);
    const availableUnits = state.equipment.reduce((acc, i) => acc + i.availableUnits, 0);
    const outCount = state.equipment.filter((i) => i.availableUnits === 0).length;

    el.eqSummaryChips.innerHTML = `
      <span class="summary-chip">${state.equipment.length} Items</span>
      <span class="summary-chip">${availableUnits} / ${totalUnits} Units Available</span>
      <span class="summary-chip">${outCount} Out of Stock</span>
    `;

    el.eqSearchClear.classList.toggle('hidden', !eqFilters.search);

    const list = Logic.filterEquipment(state.equipment, eqFilters);
    if (list.length === 0) {
      el.eqGrid.innerHTML = '';
      el.eqEmpty.classList.remove('hidden');
      return;
    }

    el.eqEmpty.classList.add('hidden');
    el.eqGrid.innerHTML = list
      .map((item) => {
        const isOut = item.availableUnits === 0;
        const pct = item.totalUnits > 0 ? Math.round((item.availableUnits / item.totalUnits) * 100) : 0;
        const barClass = isOut ? 'empty' : item.availableUnits <= 2 ? 'low' : '';
        const badge = isOut
          ? '<span class="badge badge-danger">Out of Stock</span>'
          : item.availableUnits <= 2
            ? '<span class="badge badge-warning">Low Stock</span>'
            : '<span class="badge badge-success">Available</span>';

        return `
          <article class="card eq-card ${isOut ? 'is-out' : ''}">
            <div>
              <div class="eq-card-top">
                <span class="eq-category">${escapeHtml(item.category)}</span>
                <span class="eq-id">${escapeHtml(item.id)}</span>
              </div>
              <h3 class="eq-name">${escapeHtml(item.name)}</h3>
            </div>

            <div>
              <div class="eq-stock-row">
                <span class="muted-text">Available units</span>
                <span class="eq-stock-numbers">${item.availableUnits} / ${item.totalUnits}</span>
              </div>
              <div class="stock-bar" aria-hidden="true">
                <div class="stock-bar-fill ${barClass}" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="eq-card-footer">
              ${badge}
              <button
                type="button"
                class="btn ${isOut ? 'btn-outline' : 'btn-primary'} btn-sm eq-request-btn"
                data-item-id="${escapeHtml(item.id)}"
                ${isOut ? 'disabled' : ''}
              >
                ${isOut ? 'Unavailable' : 'Request Item'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Borrow Request View
  function initBorrowFormDates() {
    el.reqBorrowDate.value = state.today;
    el.reqReturnDate.value = Logic.addDays(state.today, 3);
    updateDurationHint();
  }

  function syncBorrowFormOptions() {
    const prevValue = selectedItemIdForForm || el.reqItemSelect.value;
    const options = state.equipment.map((item) => {
      const label =
        item.availableUnits > 0
          ? `${item.name} (${item.availableUnits}/${item.totalUnits} available)`
          : `${item.name} — Out of Stock`;
      return `<option value="${escapeHtml(item.id)}" ${item.availableUnits === 0 ? 'disabled' : ''}>${escapeHtml(label)}</option>`;
    });

    el.reqItemSelect.innerHTML = `<option value="">-- Select equipment item --</option>${options.join('')}`;

    if (prevValue) {
      const match = state.equipment.find((e) => e.id === prevValue);
      if (match && match.availableUnits > 0) {
        el.reqItemSelect.value = prevValue;
      }
    }
    selectedItemIdForForm = '';
    el.reqTodayHint.textContent = state.today;
    updateSelectedItemHint();
    updateDurationHint();
    renderStudentEligibility();
  }

  function updateSelectedItemHint() {
    const item = state.equipment.find((e) => e.id === el.reqItemSelect.value);
    if (!item) {
      el.reqItemHint.textContent = 'Items with 0 available units are marked Out of Stock and blocked.';
      el.reqItemHint.className = 'field-hint';
      return;
    }
    if (item.availableUnits === 0) {
      el.reqItemHint.textContent = `${item.name} is Out of Stock (0 of ${item.totalUnits} available).`;
      el.reqItemHint.className = 'field-hint hint-error';
    } else {
      const maxAllowed = Math.min(Logic.MAX_QUANTITY_PER_REQUEST, item.availableUnits);
      el.reqItemHint.textContent = `${item.category} • ${item.availableUnits} of ${item.totalUnits} available (you may request 1–${maxAllowed}).`;
      el.reqItemHint.className = 'field-hint';
    }
  }

  function updateDurationHint() {
    const b = el.reqBorrowDate.value;
    const r = el.reqReturnDate.value;
    if (!Logic.isValidDateString(b) || !Logic.isValidDateString(r)) {
      el.reqDurationHint.textContent = 'Must be 0 to 7 days after borrow date.';
      el.reqDurationHint.className = 'field-hint';
      return;
    }
    if (Logic.diffDays(state.today, b) < 0) {
      el.reqDurationHint.textContent = `Borrow date cannot be before today (${state.today}).`;
      el.reqDurationHint.className = 'field-hint hint-error';
      return;
    }
    const diff = Logic.diffDays(b, r);
    if (diff < 0) {
      el.reqDurationHint.textContent = 'Return date cannot be before borrow date.';
      el.reqDurationHint.className = 'field-hint hint-error';
    } else if (diff > Logic.MAX_BORROW_DAYS) {
      el.reqDurationHint.textContent = `${diff} days selected — exceeds the 7-day maximum.`;
      el.reqDurationHint.className = 'field-hint hint-error';
    } else {
      el.reqDurationHint.textContent = `Loan duration: ${diff} day(s) (valid: 0–7 days).`;
      el.reqDurationHint.className = 'field-hint hint-ok';
    }
  }

  function renderStudentEligibility() {
    const norm = Logic.normalizeRoll(el.reqRollNumber.value);
    if (!norm) {
      el.studentStatusBox.innerHTML =
        '<p class="muted-text">Enter a roll number to check active requests (max 3 allowed).</p>';
      return;
    }

    const active = Logic.getActiveRequestsForStudent(state.requests, norm);
    const remaining = Math.max(0, Logic.MAX_ACTIVE_REQUESTS - active.length);
    const badgeClass = active.length >= Logic.MAX_ACTIVE_REQUESTS ? 'badge-danger' : 'badge-primary';

    const listHtml =
      active.length === 0
        ? '<p class="muted-text" style="margin-top:8px">No active requests for this student yet.</p>'
        : `<ul class="active-mini-list">
            ${active
              .map(
                (r) => `
                <li class="active-mini-item">
                  <span><strong>${escapeHtml(r.itemName)}</strong> (×${r.quantity})</span>
                  <span class="badge ${r.status === 'Pending' ? 'badge-warning' : 'badge-primary'}">${escapeHtml(r.status)}</span>
                </li>
              `
              )
              .join('')}
          </ul>`;

    el.studentStatusBox.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span class="mono"><strong>${escapeHtml(norm)}</strong></span>
        <span class="badge ${badgeClass}">${active.length} / ${Logic.MAX_ACTIVE_REQUESTS} Active</span>
      </div>
      <p class="muted-text" style="margin:6px 0 0;">
        ${
          remaining > 0
            ? `${remaining} active slot(s) remaining.`
            : 'Active limit reached. Return or cancel an existing request first.'
        }
      </p>
      ${listHtml}
    `;
  }

  // Status & Fine Rendering Helpers
  function renderStatusBadge(req) {
    const overdue = Logic.getOverdueInfo(req, state.today);
    const map = {
      Pending: 'badge-warning',
      Approved: 'badge-primary',
      Rejected: 'badge-danger',
      Returned: 'badge-success',
      Cancelled: 'badge-neutral'
    };
    const cls = map[req.status] || 'badge-neutral';

    if (overdue.isOverdue) {
      return `
        <div class="status-stack">
          <span class="badge badge-danger">Overdue • ${overdue.daysLate}d late</span>
          <span class="cell-sub">Status: Approved</span>
        </div>
      `;
    }
    return `<span class="badge ${cls}">${escapeHtml(req.status)}</span>`;
  }

  function renderFineCell(req) {
    const overdue = Logic.getOverdueInfo(req, state.today);
    if (req.status === 'Approved' && overdue.isOverdue) {
      return `
        <div class="fine-text">Rs. ${overdue.fine}</div>
        <div class="cell-sub">${overdue.daysLate} day(s) late @ Rs. 10/day</div>
      `;
    }
    if (req.status === 'Returned' && overdue.fine > 0) {
      return `
        <div class="fine-text">Rs. ${overdue.fine}</div>
        <div class="cell-sub">Final fine (${overdue.daysLate}d late)</div>
      `;
    }
    return '<span class="fine-zero">Rs. 0</span>';
  }

  // My Requests View
  function renderMyRequests() {
    el.myRollFilter.value = myFilters.roll;
    el.myStatusFilter.value = myFilters.status;

    // Quick-select roll chips
    const uniqueRolls = Array.from(new Set(state.requests.map((r) => r.rollNumber)));
    if (uniqueRolls.length > 0) {
      const chips = [
        `<button type="button" class="chip-btn ${!myFilters.roll ? 'active' : ''}" data-roll-chip="">All Students (${state.requests.length})</button>`,
        ...uniqueRolls.map((roll) => {
          const count = state.requests.filter((r) => r.rollNumber === roll).length;
          const active = Logic.normalizeRoll(myFilters.roll) === roll;
          return `<button type="button" class="chip-btn ${active ? 'active' : ''}" data-roll-chip="${escapeHtml(roll)}">${escapeHtml(roll)} (${count})</button>`;
        })
      ];
      el.myRollChips.innerHTML = `<span class="text-xs muted-text">Students:</span> ${chips.join('')}`;
      el.myRollChips.classList.remove('hidden');
    } else {
      el.myRollChips.innerHTML = '';
      el.myRollChips.classList.add('hidden');
    }

    const normFilter = Logic.normalizeRoll(myFilters.roll);
    const filtered = state.requests.filter((req) => {
      if (normFilter && !req.rollNumber.includes(normFilter)) {
        return false;
      }
      if (myFilters.status === 'Overdue') {
        return Logic.getOverdueInfo(req, state.today).isOverdue;
      }
      if (myFilters.status !== 'All' && req.status !== myFilters.status) {
        return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      el.myRequestsContainer.innerHTML = `
        <div class="card empty-state">
          <p class="empty-title">No matching requests</p>
          <p class="empty-desc">${
            state.requests.length === 0
              ? 'No borrow requests have been submitted yet.'
              : 'Try clearing the roll number or status filter.'
          }</p>
          ${
            state.requests.length === 0
              ? '<button type="button" class="btn btn-primary btn-sm" id="my-goto-request-btn">Create Borrow Request</button>'
              : ''
          }
        </div>
      `;
      const goBtn = document.getElementById('my-goto-request-btn');
      if (goBtn) {
        goBtn.addEventListener('click', () => switchTab('request'));
      }
      return;
    }

    const rows = filtered
      .map((req) => {
        const overdue = Logic.getOverdueInfo(req, state.today);
        const canCancel = req.status === 'Pending';
        const returnInfo = req.returnedDate
          ? `<div class="cell-sub">Returned: ${escapeHtml(req.returnedDate)}</div>`
          : '';

        return `
          <tr class="${overdue.isOverdue ? 'row-overdue' : ''}">
            <td data-label="Request ID"><span class="mono cell-primary">${escapeHtml(req.id)}</span></td>
            <td data-label="Student">
              <div class="cell-primary">${escapeHtml(req.studentName)}</div>
              <div class="cell-sub mono">${escapeHtml(req.rollNumber)}</div>
            </td>
            <td data-label="Item">
              <div class="cell-primary">${escapeHtml(req.itemName)}</div>
              <div class="cell-sub">${escapeHtml(req.category)}</div>
            </td>
            <td data-label="Qty"><span class="mono cell-primary">${req.quantity}</span></td>
            <td data-label="Dates">
              <div class="mono">${escapeHtml(req.borrowDate)} &rarr; ${escapeHtml(req.returnDate)}</div>
              ${returnInfo}
            </td>
            <td data-label="Status">${renderStatusBadge(req)}</td>
            <td data-label="Fine">${renderFineCell(req)}</td>
            <td data-label="Action">
              ${
                canCancel
                  ? `<button type="button" class="btn btn-danger-outline btn-xs cancel-req-btn" data-req-id="${escapeHtml(req.id)}">Cancel Request</button>`
                  : '<span class="muted-text text-xs">—</span>'
              }
            </td>
          </tr>
        `;
      })
      .join('');

    el.myRequestsContainer.innerHTML = `
      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Student</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Borrow &rarr; Return</th>
              <th>Status</th>
              <th>Fine</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // Lab Desk View
  function renderLabDesk() {
    const counts = {
      All: state.requests.length,
      Pending: state.requests.filter((r) => r.status === 'Pending').length,
      Approved: state.requests.filter((r) => r.status === 'Approved').length,
      Overdue: state.requests.filter((r) => Logic.getOverdueInfo(r, state.today).isOverdue).length,
      History: state.requests.filter((r) =>
        ['Returned', 'Rejected', 'Cancelled'].includes(r.status)
      ).length
    };

    const labels = {
      All: 'All',
      Pending: 'Pending',
      Approved: 'Approved',
      Overdue: 'Overdue',
      History: 'History'
    };

    el.deskStatusTabs.querySelectorAll('.pill-tab').forEach((btn) => {
      const key = btn.dataset.deskFilter;
      btn.classList.toggle('active', deskFilters.status === key);
      btn.textContent = `${labels[key]} (${counts[key]})`;
    });

    const q = deskFilters.search.trim().toLowerCase();
    const filtered = state.requests.filter((req) => {
      if (deskFilters.status === 'Pending' && req.status !== 'Pending') return false;
      if (deskFilters.status === 'Approved' && req.status !== 'Approved') return false;
      if (deskFilters.status === 'Overdue' && !Logic.getOverdueInfo(req, state.today).isOverdue) {
        return false;
      }
      if (
        deskFilters.status === 'History' &&
        !['Returned', 'Rejected', 'Cancelled'].includes(req.status)
      ) {
        return false;
      }

      if (q) {
        const hay = `${req.id} ${req.studentName} ${req.rollNumber} ${req.itemName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      el.labDeskContainer.innerHTML = `
        <div class="card empty-state">
          <p class="empty-title">No requests in this view</p>
          <p class="empty-desc">Try switching filter tabs or clearing your search query.</p>
        </div>
      `;
      return;
    }

    const rows = filtered
      .map((req) => {
        const item = state.equipment.find((e) => e.id === req.itemId);
        const avail = item ? item.availableUnits : 0;
        const total = item ? item.totalUnits : 0;
        const overdue = Logic.getOverdueInfo(req, state.today);
        const lowForApproval = req.status === 'Pending' && avail < req.quantity;

        let actionsHtml = '<span class="muted-text text-xs">Completed</span>';
        if (req.status === 'Pending') {
          actionsHtml = `
            <div class="action-row">
              <button type="button" class="btn btn-success btn-xs desk-approve-btn" data-req-id="${escapeHtml(req.id)}">Approve</button>
              <button type="button" class="btn btn-danger-outline btn-xs desk-reject-btn" data-req-id="${escapeHtml(req.id)}">Reject</button>
            </div>
          `;
        } else if (req.status === 'Approved') {
          actionsHtml = `
            <button type="button" class="btn btn-primary btn-xs desk-return-btn" data-req-id="${escapeHtml(req.id)}">Mark Returned</button>
          `;
        }

        return `
          <tr class="${overdue.isOverdue ? 'row-overdue' : ''}">
            <td data-label="Request ID"><span class="mono cell-primary">${escapeHtml(req.id)}</span></td>
            <td data-label="Student">
              <div class="cell-primary">${escapeHtml(req.studentName)}</div>
              <div class="cell-sub mono">${escapeHtml(req.rollNumber)}</div>
            </td>
            <td data-label="Item &amp; Stock">
              <div class="cell-primary">${escapeHtml(req.itemName)}</div>
              <div class="cell-sub ${lowForApproval ? 'hint-error' : ''}">
                Stock: ${avail}/${total} available ${lowForApproval ? '(Insufficient!)' : ''}
              </div>
            </td>
            <td data-label="Qty"><span class="mono cell-primary">${req.quantity}</span></td>
            <td data-label="Dates">
              <div class="mono">${escapeHtml(req.borrowDate)} &rarr; ${escapeHtml(req.returnDate)}</div>
              ${req.returnedDate ? `<div class="cell-sub">Returned: ${escapeHtml(req.returnedDate)}</div>` : ''}
            </td>
            <td data-label="Status">${renderStatusBadge(req)}</td>
            <td data-label="Fine">${renderFineCell(req)}</td>
            <td data-label="Staff Action">${actionsHtml}</td>
          </tr>
        `;
      })
      .join('');

    el.labDeskContainer.innerHTML = `
      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Student</th>
              <th>Item &amp; Stock</th>
              <th>Qty</th>
              <th>Dates</th>
              <th>Status</th>
              <th>Fine</th>
              <th>Staff Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // Dashboard View
  function renderDashboard() {
    const stats = Logic.getDashboardStats(state);
    const most = stats.mostBorrowedItem;

    el.dashboardKpis.innerHTML = `
      <div class="card kpi-card">
        <div class="kpi-label">Items Issued</div>
        <div class="kpi-value">${stats.itemsIssuedUnits} <span class="muted-text" style="font-size:0.9rem;font-weight:500;">units</span></div>
        <div class="kpi-sub">Across ${stats.activeLoansCount} active loan(s) • ${stats.availableEquipmentUnits}/${stats.totalEquipmentUnits} units in lab</div>
      </div>

      <div class="card kpi-card ${stats.overdueCount > 0 ? 'kpi-danger' : ''}">
        <div class="kpi-label">Overdue Requests</div>
        <div class="kpi-value">${stats.overdueCount}</div>
        <div class="kpi-sub">Live accrued fine: <strong>Rs. ${stats.totalLiveFine}</strong></div>
      </div>

      <div class="card kpi-card">
        <div class="kpi-label">Most Borrowed Item</div>
        <div class="kpi-value kpi-value-sm">${most ? escapeHtml(most.itemName) : 'No requests yet'}</div>
        <div class="kpi-sub">${most ? `${most.unitsBorrowed} unit(s) across ${most.requestCount} request(s)` : 'Submit a request to track demand'}</div>
      </div>

      <div class="card kpi-card">
        <div class="kpi-label">Pending &amp; Fines</div>
        <div class="kpi-value">${stats.pendingCount} <span class="muted-text" style="font-size:0.9rem;font-weight:500;">pending</span></div>
        <div class="kpi-sub">Returned fines recorded: <strong>Rs. ${stats.totalCollectedFines}</strong></div>
      </div>
    `;

    if (stats.overdueRequests.length === 0) {
      el.dashOverdueList.innerHTML =
        '<p class="muted-text">No overdue requests as of <span class="mono">' +
        escapeHtml(state.today) +
        '</span>.</p>';
    } else {
      el.dashOverdueList.innerHTML = stats.overdueRequests
        .map(
          ({ request, daysLate, fine }) => `
          <div class="watchlist-item">
            <div>
              <div class="cell-primary">${escapeHtml(request.itemName)} (×${request.quantity})</div>
              <div class="cell-sub">${escapeHtml(request.studentName)} (<span class="mono">${escapeHtml(request.rollNumber)}</span>) • Due ${escapeHtml(request.returnDate)}</div>
            </div>
            <div style="text-align:right;">
              <div class="fine-text">Rs. ${fine}</div>
              <div class="cell-sub">${daysLate} day(s) late</div>
            </div>
          </div>
        `
        )
        .join('');
    }

    // Top items breakdown
    const usage = new Map();
    for (const req of state.requests) {
      if (req.status === 'Rejected' || req.status === 'Cancelled') continue;
      const cur = usage.get(req.itemId) || { name: req.itemName, units: 0, count: 0 };
      cur.units += req.quantity;
      cur.count += 1;
      usage.set(req.itemId, cur);
    }
    const sorted = Array.from(usage.values()).sort((a, b) => b.units - a.units).slice(0, 6);
    if (sorted.length === 0) {
      el.dashTopItems.innerHTML = '<p class="muted-text">No active or completed borrow history yet.</p>';
    } else {
      const maxUnits = sorted[0].units || 1;
      el.dashTopItems.innerHTML = sorted
        .map((row) => {
          const pct = Math.round((row.units / maxUnits) * 100);
          return `
            <div class="top-item-row">
              <div class="top-item-meta">
                <span><strong>${escapeHtml(row.name)}</strong></span>
                <span class="mono muted-text">${row.units} unit(s) • ${row.count} req</span>
              </div>
              <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        })
        .join('');
    }
  }

  function renderAll() {
    renderHeader();
    if (activeTab === 'equipment') renderEquipment();
    if (activeTab === 'request') {
      el.reqTodayHint.textContent = state.today;
      renderStudentEligibility();
    }
    if (activeTab === 'my-requests') renderMyRequests();
    if (activeTab === 'lab-desk') renderLabDesk();
    if (activeTab === 'dashboard') renderDashboard();
  }

  // CSV Export
  function downloadCsv() {
    const csv = Logic.requestsToCsv(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `labkit-requests-${state.today}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${state.requests.length} request(s) to CSV.`, 'success');
  }

  // Event Listeners
  function bindEvents() {
    el.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    el.themeToggleBtn.addEventListener('click', () => {
      const currentlyDark = document.documentElement.classList.contains('dark');
      applyTheme(!currentlyDark);
    });

    el.simTodayInput.addEventListener('change', (e) => {
      const res = Logic.setTodayDate(state, e.target.value);
      if (!res.ok) {
        showToast(res.error, 'error');
        el.simTodayInput.value = state.today;
        return;
      }
      saveState(res.state);
      showToast(`Lab date updated to ${state.today}.`, 'info');
      renderAll();
    });

    el.resetTodayBtn.addEventListener('click', () => {
      const realToday = Logic.getRealTodayDateStr();
      const res = Logic.setTodayDate(state, realToday);
      if (res.ok) {
        saveState(res.state);
        showToast(`Reset today's date to ${realToday}.`, 'info');
        renderAll();
      }
    });

    el.resetDemoBtn.addEventListener('click', () => {
      const fresh = Logic.createInitialState(Logic.getRealTodayDateStr());
      saveState(fresh);
      myFilters = { roll: '', status: 'All' };
      deskFilters = { status: 'All', search: '' };
      eqFilters = { search: '', category: 'All', availableOnly: false };
      el.eqSearchInput.value = '';
      el.eqAvailableOnly.checked = false;
      el.deskSearchInput.value = '';
      initBorrowFormDates();
      syncBorrowFormOptions();
      setAlert(el.reqFeedbackBanner, '');
      setAlert(el.deskFeedbackBanner, '');
      showToast('Demo data reset to initial state.', 'info');
      renderAll();
    });

    el.exportCsvBtn.addEventListener('click', downloadCsv);
    el.deskExportCsvBtn.addEventListener('click', downloadCsv);
    el.dashExportCsvBtn.addEventListener('click', downloadCsv);
    el.dashGotoDeskBtn.addEventListener('click', () => switchTab('lab-desk'));

    // Equipment filters
    el.eqSearchInput.addEventListener('input', (e) => {
      eqFilters.search = e.target.value;
      renderEquipment();
    });
    el.eqSearchClear.addEventListener('click', () => {
      eqFilters.search = '';
      el.eqSearchInput.value = '';
      renderEquipment();
    });
    el.eqCategorySelect.addEventListener('change', (e) => {
      eqFilters.category = e.target.value;
      renderEquipment();
    });
    el.eqAvailableOnly.addEventListener('change', (e) => {
      eqFilters.availableOnly = e.target.checked;
      renderEquipment();
    });
    el.eqResetFiltersBtn.addEventListener('click', () => {
      eqFilters = { search: '', category: 'All', availableOnly: false };
      el.eqSearchInput.value = '';
      el.eqAvailableOnly.checked = false;
      renderEquipment();
    });

    el.eqGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.eq-request-btn');
      if (!btn) return;
      selectedItemIdForForm = btn.dataset.itemId;
      setAlert(el.reqFeedbackBanner, '');
      switchTab('request');
    });

    // Borrow form events
    el.reqRollNumber.addEventListener('input', renderStudentEligibility);
    el.reqItemSelect.addEventListener('change', updateSelectedItemHint);
    el.reqBorrowDate.addEventListener('change', updateDurationHint);
    el.reqReturnDate.addEventListener('change', updateDurationHint);

    el.reqClearBtn.addEventListener('click', () => {
      el.borrowForm.reset();
      initBorrowFormDates();
      syncBorrowFormOptions();
      setAlert(el.reqFeedbackBanner, '');
    });

    el.borrowForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = Logic.submitBorrowRequest(state, {
        studentName: el.reqStudentName.value,
        rollNumber: el.reqRollNumber.value,
        itemId: el.reqItemSelect.value,
        quantity: el.reqQuantity.value,
        borrowDate: el.reqBorrowDate.value,
        returnDate: el.reqReturnDate.value
      });

      if (!res.ok) {
        setAlert(el.reqFeedbackBanner, res.error, 'error');
        showToast(res.error, 'error');
        return;
      }

      saveState(res.state);
      myFilters.roll = res.request.rollNumber;
      el.reqItemSelect.value = '';
      el.reqQuantity.value = '1';
      syncBorrowFormOptions();

      const msg = `Request ${res.request.id} submitted for ${res.request.itemName} (×${res.request.quantity}). Status: Pending approval.`;
      setAlert(
        el.reqFeedbackBanner,
        msg,
        'success',
        '<button type="button" class="btn btn-outline btn-xs" id="banner-goto-my">View My Requests</button>' +
          '<button type="button" class="btn btn-outline btn-xs" id="banner-goto-desk">Open Lab Desk</button>'
      );

      const bMy = document.getElementById('banner-goto-my');
      const bDesk = document.getElementById('banner-goto-desk');
      if (bMy) bMy.addEventListener('click', () => switchTab('my-requests'));
      if (bDesk) bDesk.addEventListener('click', () => switchTab('lab-desk'));

      showToast(msg, 'success');
      renderAll();
    });

    // My Requests events
    el.myRollFilter.addEventListener('input', (e) => {
      myFilters.roll = e.target.value;
      renderMyRequests();
    });
    el.myRollClear.addEventListener('click', () => {
      myFilters.roll = '';
      myFilters.status = 'All';
      renderMyRequests();
    });
    el.myStatusFilter.addEventListener('change', (e) => {
      myFilters.status = e.target.value;
      renderMyRequests();
    });
    el.myRollChips.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-roll-chip]');
      if (!chip) return;
      myFilters.roll = chip.dataset.rollChip;
      renderMyRequests();
    });
    el.myRequestsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.cancel-req-btn');
      if (!btn) return;
      const res = Logic.cancelRequest(state, btn.dataset.reqId);
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      saveState(res.state);
      showToast(`Request ${res.request.id} cancelled.`, 'info');
      renderAll();
    });

    // Lab Desk events
    el.deskStatusTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.pill-tab');
      if (!tab) return;
      deskFilters.status = tab.dataset.deskFilter;
      renderLabDesk();
    });
    el.deskSearchInput.addEventListener('input', (e) => {
      deskFilters.search = e.target.value;
      renderLabDesk();
    });
    el.labDeskContainer.addEventListener('click', (e) => {
      const approveBtn = e.target.closest('.desk-approve-btn');
      const rejectBtn = e.target.closest('.desk-reject-btn');
      const returnBtn = e.target.closest('.desk-return-btn');

      if (approveBtn) {
        const res = Logic.approveRequest(state, approveBtn.dataset.reqId);
        if (!res.ok) {
          setAlert(el.deskFeedbackBanner, res.error, 'error');
          showToast(res.error, 'error');
          return;
        }
        saveState(res.state);
        const msg = `Approved ${res.request.id} (${res.request.itemName} ×${res.request.quantity}). Stock updated.`;
        setAlert(el.deskFeedbackBanner, msg, 'success');
        showToast(msg, 'success');
        renderAll();
      } else if (rejectBtn) {
        const res = Logic.rejectRequest(state, rejectBtn.dataset.reqId);
        if (!res.ok) {
          setAlert(el.deskFeedbackBanner, res.error, 'error');
          showToast(res.error, 'error');
          return;
        }
        saveState(res.state);
        const msg = `Rejected request ${res.request.id}.`;
        setAlert(el.deskFeedbackBanner, msg, 'success');
        showToast(msg, 'info');
        renderAll();
      } else if (returnBtn) {
        const res = Logic.markReturned(state, returnBtn.dataset.reqId);
        if (!res.ok) {
          setAlert(el.deskFeedbackBanner, res.error, 'error');
          showToast(res.error, 'error');
          return;
        }
        saveState(res.state);
        const fineMsg =
          res.request.finalFine > 0
            ? ` Final fine recorded: Rs. ${res.request.finalFine} (${res.request.daysLate} day(s) late).`
            : ' Returned on time (Rs. 0 fine).';
        const msg = `Marked ${res.request.id} as Returned. Stock restored.${fineMsg}`;
        setAlert(el.deskFeedbackBanner, msg, 'success');
        showToast(msg, 'success');
        renderAll();
      }
    });
  }

  function init() {
    state = loadState();
    initTheme();
    initBorrowFormDates();
    syncBorrowFormOptions();
    bindEvents();
    renderAll();
  }

  init();
})();
