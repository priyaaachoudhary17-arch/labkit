(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LabKitLogic = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'labkit_state_v1';
  const THEME_KEY = 'labkit_theme_v1';
  const FINE_PER_DAY = 10;
  const MAX_QUANTITY_PER_REQUEST = 2;
  const MAX_BORROW_DAYS = 7;
  const MAX_ACTIVE_REQUESTS = 3;

  const DEFAULT_EQUIPMENT = [
    { id: 'EQ-01', name: 'Arduino Uno R3', category: 'Microcontrollers', totalUnits: 8, availableUnits: 8 },
    { id: 'EQ-02', name: 'ESP32 DevKit V1 (Wi-Fi/BLE)', category: 'Microcontrollers', totalUnits: 6, availableUnits: 6 },
    { id: 'EQ-03', name: 'Raspberry Pi 4 Model B (4GB)', category: 'Microcontrollers', totalUnits: 2, availableUnits: 2 },
    { id: 'EQ-04', name: 'Digital Multimeter', category: 'Measurement', totalUnits: 5, availableUnits: 5 },
    { id: 'EQ-05', name: 'USB Logic Analyzer (8-Ch)', category: 'Measurement', totalUnits: 3, availableUnits: 3 },
    { id: 'EQ-06', name: 'Ultrasonic Sensor HC-SR04', category: 'Sensors', totalUnits: 12, availableUnits: 12 },
    { id: 'EQ-07', name: 'DHT22 Temp & Humidity Sensor', category: 'Sensors', totalUnits: 10, availableUnits: 10 },
    { id: 'EQ-08', name: 'MPU-6050 Gyro + Accelerometer', category: 'Sensors', totalUnits: 6, availableUnits: 6 },
    { id: 'EQ-09', name: '830-Point Solderless Breadboard', category: 'Prototyping', totalUnits: 15, availableUnits: 15 },
    { id: 'EQ-10', name: 'Jumper Wire Kit (120 pcs)', category: 'Prototyping', totalUnits: 10, availableUnits: 10 },
    { id: 'EQ-11', name: 'SG90 Micro Servo Motor', category: 'Actuators', totalUnits: 8, availableUnits: 8 },
    { id: 'EQ-12', name: '0.96" OLED Display (I2C)', category: 'Displays', totalUnits: 5, availableUnits: 5 },
    { id: 'EQ-13', name: 'Temperature-Controlled Soldering Station', category: 'Tools', totalUnits: 3, availableUnits: 3 }
  ];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getRealTodayDateStr(now) {
    const d = now instanceof Date ? now : new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function isValidDateString(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return false;
    }
    const [y, m, d] = str.split('-').map(Number);
    if (m < 1 || m > 12 || d < 1 || d > 31) {
      return false;
    }
    const utc = new Date(Date.UTC(y, m - 1, d));
    return (
      utc.getUTCFullYear() === y &&
      utc.getUTCMonth() === m - 1 &&
      utc.getUTCDate() === d
    );
  }

  function toUtcMs(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  }

  function diffDays(fromDateStr, toDateStr) {
    if (!isValidDateString(fromDateStr) || !isValidDateString(toDateStr)) {
      return NaN;
    }
    return Math.round((toUtcMs(toDateStr) - toUtcMs(fromDateStr)) / 86400000);
  }

  function addDays(dateStr, days) {
    if (!isValidDateString(dateStr)) {
      return '';
    }
    const ms = toUtcMs(dateStr) + days * 86400000;
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  }

  function normalizeRoll(rollNumber) {
    return String(rollNumber || '').trim().toUpperCase();
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function createInitialState(todayStr, options) {
    const today = isValidDateString(todayStr) ? todayStr : getRealTodayDateStr();
    const withSeed = !options || options.seed !== false;
    const equipment = DEFAULT_EQUIPMENT.map((item) => ({ ...item }));

    if (!withSeed) {
      return {
        today,
        nextRequestNumber: 1001,
        equipment,
        requests: [],
        lastStudentRoll: ''
      };
    }

    // Seed REQ-1001 as Approved + Overdue (consumes all 2 Raspberry Pi units -> Out of Stock)
    const rpi = equipment.find((e) => e.id === 'EQ-03');
    if (rpi) {
      rpi.availableUnits = 0;
    }

    const requests = [
      {
        id: 'REQ-1001',
        studentName: 'Aarav Mehta',
        rollNumber: '24EC014',
        itemId: 'EQ-03',
        itemName: 'Raspberry Pi 4 Model B (4GB)',
        category: 'Microcontrollers',
        quantity: 2,
        borrowDate: addDays(today, -10),
        returnDate: addDays(today, -3),
        returnedDate: null,
        status: 'Approved',
        daysLate: 0,
        finalFine: 0,
        createdAt: addDays(today, -10)
      },
      {
        id: 'REQ-1002',
        studentName: 'Diya Nair',
        rollNumber: '24CS042',
        itemId: 'EQ-01',
        itemName: 'Arduino Uno R3',
        category: 'Microcontrollers',
        quantity: 1,
        borrowDate: today,
        returnDate: addDays(today, 4),
        returnedDate: null,
        status: 'Pending',
        daysLate: 0,
        finalFine: 0,
        createdAt: today
      }
    ];

    return {
      today,
      nextRequestNumber: 1003,
      equipment,
      requests,
      lastStudentRoll: ''
    };
  }

  function filterEquipment(equipment, filters) {
    const f = filters || {};
    const search = String(f.search || '').trim().toLowerCase();
    const category = f.category || 'All';
    const availableOnly = Boolean(f.availableOnly);

    return equipment.filter((item) => {
      if (search && !item.name.toLowerCase().includes(search)) {
        return false;
      }
      if (category !== 'All' && item.category !== category) {
        return false;
      }
      if (availableOnly && item.availableUnits <= 0) {
        return false;
      }
      return true;
    });
  }

  function getCategories(equipment) {
    const set = new Set(equipment.map((item) => item.category));
    return ['All', ...Array.from(set).sort()];
  }

  function getActiveRequestsForStudent(requests, rollNumber) {
    const norm = normalizeRoll(rollNumber);
    if (!norm) return [];
    return requests.filter(
      (r) =>
        normalizeRoll(r.rollNumber) === norm &&
        (r.status === 'Pending' || r.status === 'Approved')
    );
  }

  function validateBorrowRequest(state, input) {
    const data = input || {};
    const studentName = String(data.studentName || '').trim();
    const rollNumber = normalizeRoll(data.rollNumber);
    const itemId = String(data.itemId || '').trim();
    const rawQty = data.quantity;
    const borrowDate = String(data.borrowDate || '').trim();
    const returnDate = String(data.returnDate || '').trim();

    if (!studentName) {
      return { ok: false, error: 'Student name is required.' };
    }
    if (!rollNumber) {
      return { ok: false, error: 'Roll number is required.' };
    }
    if (!/^[A-Z0-9][A-Z0-9/_-]{1,24}$/.test(rollNumber)) {
      return { ok: false, error: 'Enter a valid roll number (2-25 alphanumeric characters, e.g. 24CS042).' };
    }
    if (!itemId) {
      return { ok: false, error: 'Please select an equipment item.' };
    }

    const item = state.equipment.find((e) => e.id === itemId);
    if (!item) {
      return { ok: false, error: 'Selected equipment item does not exist.' };
    }

    if (item.availableUnits <= 0) {
      return { ok: false, error: `${item.name} is currently Out of Stock and cannot be requested.` };
    }

    const qtyStr = String(rawQty === undefined || rawQty === null ? '' : rawQty).trim();
    if (!/^\d+$/.test(qtyStr)) {
      return { ok: false, error: 'Quantity must be a whole number.' };
    }
    const quantity = Number(qtyStr);
    if (quantity < 1) {
      return { ok: false, error: 'Quantity must be at least 1.' };
    }
    if (quantity > MAX_QUANTITY_PER_REQUEST) {
      return { ok: false, error: `You can request at most ${MAX_QUANTITY_PER_REQUEST} units of one item per request.` };
    }
    if (quantity > item.availableUnits) {
      return { ok: false, error: `Only ${item.availableUnits} unit(s) of ${item.name} are available.` };
    }

    if (!isValidDateString(borrowDate)) {
      return { ok: false, error: 'Please enter a valid borrow date.' };
    }
    if (!isValidDateString(returnDate)) {
      return { ok: false, error: 'Please enter a valid return date.' };
    }

    if (diffDays(state.today, borrowDate) < 0) {
      return { ok: false, error: `Borrow date cannot be in the past (before ${state.today}).` };
    }

    const duration = diffDays(borrowDate, returnDate);
    if (duration < 0) {
      return { ok: false, error: 'Return date cannot be earlier than the borrow date.' };
    }
    if (duration > MAX_BORROW_DAYS) {
      return { ok: false, error: `Return date must be 0 to ${MAX_BORROW_DAYS} days after the borrow date.` };
    }

    const activeRequests = getActiveRequestsForStudent(state.requests, rollNumber);
    const duplicate = activeRequests.find((r) => r.itemId === item.id);
    if (duplicate) {
      return {
        ok: false,
        error: `Student ${rollNumber} already has an active request (${duplicate.id}, ${duplicate.status}) for ${item.name}.`
      };
    }

    if (activeRequests.length >= MAX_ACTIVE_REQUESTS) {
      return {
        ok: false,
        error: `Student ${rollNumber} already holds ${MAX_ACTIVE_REQUESTS} active requests (Pending or Approved).`
      };
    }

    return {
      ok: true,
      value: {
        studentName,
        rollNumber,
        item,
        quantity,
        borrowDate,
        returnDate
      }
    };
  }

  function submitBorrowRequest(state, input) {
    const validation = validateBorrowRequest(state, input);
    if (!validation.ok) {
      return { ok: false, error: validation.error, state };
    }

    const next = cloneState(state);
    const { studentName, rollNumber, item, quantity, borrowDate, returnDate } = validation.value;
    const request = {
      id: `REQ-${next.nextRequestNumber}`,
      studentName,
      rollNumber,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      quantity,
      borrowDate,
      returnDate,
      returnedDate: null,
      status: 'Pending',
      daysLate: 0,
      finalFine: 0,
      createdAt: next.today
    };

    next.nextRequestNumber += 1;
    next.requests.unshift(request);
    next.lastStudentRoll = rollNumber;

    return { ok: true, request, state: next };
  }

  function cancelRequest(state, requestId) {
    const next = cloneState(state);
    const req = next.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: `Request ${requestId} not found.`, state };
    }
    if (req.status !== 'Pending') {
      return {
        ok: false,
        error: `Only Pending requests can be cancelled (${req.id} is ${req.status}).`,
        state
      };
    }
    req.status = 'Cancelled';
    return { ok: true, request: req, state: next };
  }

  function approveRequest(state, requestId) {
    const next = cloneState(state);
    const req = next.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: `Request ${requestId} not found.`, state };
    }
    if (req.status !== 'Pending') {
      return {
        ok: false,
        error: `Only Pending requests can be approved (${req.id} is ${req.status}).`,
        state
      };
    }
    const item = next.equipment.find((e) => e.id === req.itemId);
    if (!item) {
      return { ok: false, error: `Equipment item ${req.itemName} not found.`, state };
    }
    if (item.availableUnits < req.quantity) {
      return {
        ok: false,
        error: `Cannot approve ${req.id}: requested ${req.quantity} unit(s) of ${item.name}, but only ${item.availableUnits} available.`,
        state
      };
    }

    item.availableUnits -= req.quantity;
    req.status = 'Approved';
    return { ok: true, request: req, state: next };
  }

  function rejectRequest(state, requestId) {
    const next = cloneState(state);
    const req = next.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: `Request ${requestId} not found.`, state };
    }
    if (req.status !== 'Pending') {
      return {
        ok: false,
        error: `Only Pending requests can be rejected (${req.id} is ${req.status}).`,
        state
      };
    }
    req.status = 'Rejected';
    return { ok: true, request: req, state: next };
  }

  function getOverdueInfo(req, todayStr) {
    if (!req) {
      return { isOverdue: false, daysLate: 0, fine: 0 };
    }
    if (req.status === 'Approved') {
      const daysLate = Math.max(0, diffDays(req.returnDate, todayStr) || 0);
      return {
        isOverdue: daysLate > 0,
        daysLate,
        fine: daysLate * FINE_PER_DAY
      };
    }
    if (req.status === 'Returned') {
      return {
        isOverdue: false,
        daysLate: req.daysLate || 0,
        fine: req.finalFine || 0
      };
    }
    return { isOverdue: false, daysLate: 0, fine: 0 };
  }

  function markReturned(state, requestId) {
    const next = cloneState(state);
    const req = next.requests.find((r) => r.id === requestId);
    if (!req) {
      return { ok: false, error: `Request ${requestId} not found.`, state };
    }
    if (req.status !== 'Approved') {
      return {
        ok: false,
        error: `Only Approved requests can be marked Returned (${req.id} is ${req.status}).`,
        state
      };
    }

    const item = next.equipment.find((e) => e.id === req.itemId);
    if (!item) {
      return { ok: false, error: `Equipment item ${req.itemName} not found.`, state };
    }

    const overdue = getOverdueInfo(req, next.today);
    req.status = 'Returned';
    req.returnedDate = next.today;
    req.daysLate = overdue.daysLate;
    req.finalFine = overdue.fine;

    item.availableUnits = Math.min(item.totalUnits, item.availableUnits + req.quantity);
    return { ok: true, request: req, state: next };
  }

  function setTodayDate(state, newTodayStr) {
    if (!isValidDateString(newTodayStr)) {
      return { ok: false, error: 'Please select a valid date (YYYY-MM-DD).', state };
    }
    const next = cloneState(state);
    next.today = newTodayStr;
    return { ok: true, state: next };
  }

  function getDashboardStats(state) {
    let itemsIssuedUnits = 0;
    let activeLoansCount = 0;
    let pendingCount = 0;
    let totalLiveFine = 0;
    let totalCollectedFines = 0;
    const overdueRequests = [];
    const borrowTotals = new Map();

    for (const req of state.requests) {
      if (req.status === 'Pending') {
        pendingCount += 1;
      }
      if (req.status === 'Approved') {
        activeLoansCount += 1;
        itemsIssuedUnits += req.quantity;
        const overdue = getOverdueInfo(req, state.today);
        if (overdue.isOverdue) {
          overdueRequests.push({ request: req, ...overdue });
          totalLiveFine += overdue.fine;
        }
      }
      if (req.status === 'Returned') {
        totalCollectedFines += req.finalFine || 0;
      }

      if (req.status !== 'Rejected' && req.status !== 'Cancelled') {
        const prev = borrowTotals.get(req.itemId) || {
          itemId: req.itemId,
          itemName: req.itemName,
          category: req.category,
          requestCount: 0,
          unitsBorrowed: 0
        };
        prev.requestCount += 1;
        prev.unitsBorrowed += req.quantity;
        borrowTotals.set(req.itemId, prev);
      }
    }

    let mostBorrowedItem = null;
    for (const entry of borrowTotals.values()) {
      if (
        !mostBorrowedItem ||
        entry.unitsBorrowed > mostBorrowedItem.unitsBorrowed ||
        (entry.unitsBorrowed === mostBorrowedItem.unitsBorrowed &&
          entry.requestCount > mostBorrowedItem.requestCount)
      ) {
        mostBorrowedItem = entry;
      }
    }

    const totalEquipmentUnits = state.equipment.reduce((acc, e) => acc + e.totalUnits, 0);
    const availableEquipmentUnits = state.equipment.reduce((acc, e) => acc + e.availableUnits, 0);
    const outOfStockCount = state.equipment.filter((e) => e.availableUnits === 0).length;

    return {
      itemsIssuedUnits,
      activeLoansCount,
      pendingCount,
      overdueCount: overdueRequests.length,
      overdueRequests,
      totalLiveFine,
      totalCollectedFines,
      mostBorrowedItem,
      totalEquipmentUnits,
      availableEquipmentUnits,
      outOfStockCount,
      totalRequests: state.requests.length
    };
  }

  function csvEscape(val) {
    const str = String(val === null || val === undefined ? '' : val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function requestsToCsv(state) {
    const headers = [
      'Request ID',
      'Student Name',
      'Roll Number',
      'Item ID',
      'Item Name',
      'Category',
      'Quantity',
      'Borrow Date',
      'Return Date',
      'Returned Date',
      'Status',
      'Overdue',
      'Days Late',
      'Fine (Rs.)'
    ];

    const rows = state.requests.map((req) => {
      const info = getOverdueInfo(req, state.today);
      return [
        req.id,
        req.studentName,
        req.rollNumber,
        req.itemId,
        req.itemName,
        req.category,
        req.quantity,
        req.borrowDate,
        req.returnDate,
        req.returnedDate || '',
        req.status,
        info.isOverdue ? 'Yes' : 'No',
        info.daysLate,
        info.fine
      ].map(csvEscape).join(',');
    });

    return [headers.map(csvEscape).join(','), ...rows].join('\r\n');
  }

  return {
    STORAGE_KEY,
    THEME_KEY,
    FINE_PER_DAY,
    MAX_QUANTITY_PER_REQUEST,
    MAX_BORROW_DAYS,
    MAX_ACTIVE_REQUESTS,
    DEFAULT_EQUIPMENT,
    getRealTodayDateStr,
    isValidDateString,
    diffDays,
    addDays,
    normalizeRoll,
    createInitialState,
    filterEquipment,
    getCategories,
    getActiveRequestsForStudent,
    validateBorrowRequest,
    submitBorrowRequest,
    cancelRequest,
    approveRequest,
    rejectRequest,
    markReturned,
    getOverdueInfo,
    setTodayDate,
    getDashboardStats,
    requestsToCsv
  };
});
