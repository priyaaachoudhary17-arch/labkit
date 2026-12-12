'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../logic.js');

const TODAY = '2026-12-12';

test('Initial state has >= 10 equipment items and valid seeded state', () => {
  const state = Logic.createInitialState(TODAY);
  assert.ok(state.equipment.length >= 10, 'Expected at least 10 equipment items');
  const outOfStock = state.equipment.filter((e) => e.availableUnits === 0);
  assert.ok(outOfStock.length >= 1, 'Expected at least 1 Out of Stock item in demo seed');
});

test('Equipment filtering works by name, category, and availableOnly', () => {
  const state = Logic.createInitialState(TODAY);
  const bySearch = Logic.filterEquipment(state.equipment, { search: 'arduino' });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 'EQ-01');

  const byCat = Logic.filterEquipment(state.equipment, { category: 'Sensors' });
  assert.equal(byCat.length, 3);

  const availOnly = Logic.filterEquipment(state.equipment, { availableOnly: true });
  assert.ok(availOnly.every((e) => e.availableUnits > 0));
  assert.equal(availOnly.length, state.equipment.length - 1);
});

test('Borrow request rejects empty, invalid, out-of-stock, and excessive quantity', () => {
  let state = Logic.createInitialState(TODAY, { seed: false });
  // Make EQ-03 out of stock
  state.equipment.find((e) => e.id === 'EQ-03').availableUnits = 0;
  // Make EQ-05 have only 1 unit available
  state.equipment.find((e) => e.id === 'EQ-05').availableUnits = 1;

  // Empty name
  let res = Logic.submitBorrowRequest(state, {
    studentName: '   ',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);

  // Empty roll number
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);

  // Out of stock
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-03',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /Out of Stock/i);

  // Quantity > 2
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 3,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /at most 2/i);

  // Quantity > available units
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-05',
    quantity: 2,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /Only 1 unit/i);

  // Non-integer quantity
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: '1.5',
    borrowDate: TODAY,
    returnDate: TODAY
  });
  assert.equal(res.ok, false);
});

test('Borrow date cannot be in past and return date must be 0 to 7 days after borrow date', () => {
  const state = Logic.createInitialState(TODAY, { seed: false });

  // Past borrow date
  let res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: '2026-12-11',
    returnDate: '2026-12-12'
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /past/i);

  // Return date before borrow date
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: '2026-12-14',
    returnDate: '2026-12-13'
  });
  assert.equal(res.ok, false);

  // Return date 8 days after borrow date (> 7)
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: '2026-12-12',
    returnDate: '2026-12-20'
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /0 to 7 days/i);

  // Return date 0 days after borrow date (same day) -> allowed
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: '2026-12-12',
    returnDate: '2026-12-12'
  });
  assert.equal(res.ok, true);

  // Return date 7 days after borrow date -> allowed
  res = Logic.submitBorrowRequest(res.state, {
    studentName: 'Riya',
    rollNumber: '24CS101',
    itemId: 'EQ-02',
    quantity: 2,
    borrowDate: '2026-12-12',
    returnDate: '2026-12-19'
  });
  assert.equal(res.ok, true);
});

test('Student active request limits: max 3 active and no duplicate active item', () => {
  let state = Logic.createInitialState(TODAY, { seed: false });

  // 1st request
  let res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24ec099',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, true);
  state = res.state;

  // Duplicate active item (case-insensitive roll number)
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24EC099',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /already has an active request/i);

  // 2nd request (approved)
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24EC099',
    itemId: 'EQ-02',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, true);
  state = Logic.approveRequest(res.state, res.request.id).state;

  // 3rd request
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24EC099',
    itemId: 'EQ-04',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, true);
  state = res.state;

  // 4th active request -> blocked
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24EC099',
    itemId: 'EQ-06',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, false);
  assert.match(res.error, /3 active requests/i);

  // Cancel one pending request -> now only 2 active -> can submit new request and re-request cancelled item
  const pendingId = state.requests.find((r) => r.itemId === 'EQ-01').id;
  state = Logic.cancelRequest(state, pendingId).state;
  res = Logic.submitBorrowRequest(state, {
    studentName: 'Karan',
    rollNumber: '24EC099',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  assert.equal(res.ok, true);
});

test('Cancellation only allowed while Pending', () => {
  let state = Logic.createInitialState(TODAY, { seed: false });
  const r1 = Logic.submitBorrowRequest(state, {
    studentName: 'Maya',
    rollNumber: '24CS010',
    itemId: 'EQ-01',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: TODAY
  });
  state = Logic.approveRequest(r1.state, r1.request.id).state;

  const cancelApproved = Logic.cancelRequest(state, r1.request.id);
  assert.equal(cancelApproved.ok, false);
  assert.match(cancelApproved.error, /Only Pending/i);
});

test('Lab desk approval reduces stock, blocks insufficient stock, and return restores stock', () => {
  let state = Logic.createInitialState(TODAY, { seed: false });
  // EQ-05 has 3 total units
  const s1 = Logic.submitBorrowRequest(state, {
    studentName: 'Student A',
    rollNumber: '24CS001',
    itemId: 'EQ-05',
    quantity: 2,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  state = s1.state;
  const reqA = s1.request.id;

  const s2 = Logic.submitBorrowRequest(state, {
    studentName: 'Student B',
    rollNumber: '24CS002',
    itemId: 'EQ-05',
    quantity: 2,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2)
  });
  state = s2.state;
  const reqB = s2.request.id;

  // Approve A -> available drops from 3 to 1
  const appA = Logic.approveRequest(state, reqA);
  assert.equal(appA.ok, true);
  state = appA.state;
  assert.equal(state.equipment.find((e) => e.id === 'EQ-05').availableUnits, 1);

  // Approve B (needs 2, only 1 left) -> blocked!
  const appB = Logic.approveRequest(state, reqB);
  assert.equal(appB.ok, false);
  assert.match(appB.error, /Cannot approve/i);

  // Return A -> available restored to 3
  const retA = Logic.markReturned(state, reqA);
  assert.equal(retA.ok, true);
  state = retA.state;
  assert.equal(state.equipment.find((e) => e.id === 'EQ-05').availableUnits, 3);

  // Now B can be approved
  const appB2 = Logic.approveRequest(state, reqB);
  assert.equal(appB2.ok, true);
});

test('Overdue detection and Rs. 10/day fine preserved after return', () => {
  let state = Logic.createInitialState(TODAY, { seed: false });
  const sub = Logic.submitBorrowRequest(state, {
    studentName: 'Vikram',
    rollNumber: '24ME020',
    itemId: 'EQ-04',
    quantity: 1,
    borrowDate: TODAY,
    returnDate: Logic.addDays(TODAY, 2) // 2026-12-14
  });
  state = Logic.approveRequest(sub.state, sub.request.id).state;
  const reqId = sub.request.id;

  // On return date: not overdue
  state = Logic.setTodayDate(state, '2026-12-14').state;
  let info = Logic.getOverdueInfo(state.requests[0], state.today);
  assert.equal(info.isOverdue, false);
  assert.equal(info.fine, 0);

  // 4 days after return date (2026-12-18): overdue, Rs. 40 fine
  state = Logic.setTodayDate(state, '2026-12-18').state;
  info = Logic.getOverdueInfo(state.requests[0], state.today);
  assert.equal(info.isOverdue, true);
  assert.equal(info.daysLate, 4);
  assert.equal(info.fine, 40);

  // Mark returned on 2026-12-18 -> finalFine = 40 preserved
  state = Logic.markReturned(state, reqId).state;
  assert.equal(state.requests[0].status, 'Returned');
  assert.equal(state.requests[0].finalFine, 40);
  assert.equal(state.requests[0].daysLate, 4);

  // Even if today changes later, final fine remains 40
  state = Logic.setTodayDate(state, '2026-12-25').state;
  info = Logic.getOverdueInfo(state.requests[0], state.today);
  assert.equal(info.isOverdue, false);
  assert.equal(info.fine, 40);
});

test('Dashboard stats and CSV export work accurately', () => {
  const state = Logic.createInitialState(TODAY);
  const stats = Logic.getDashboardStats(state);
  assert.equal(stats.itemsIssuedUnits, 2);
  assert.equal(stats.overdueCount, 1);
  assert.equal(stats.totalLiveFine, 30);
  assert.equal(stats.mostBorrowedItem.itemId, 'EQ-03');

  const csv = Logic.requestsToCsv(state);
  assert.ok(csv.startsWith('Request ID,Student Name,Roll Number'));
  assert.ok(csv.includes('REQ-1001'));
  assert.ok(csv.includes('REQ-1002'));
});
