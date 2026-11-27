/*
 * File: finance.js
 * Project: School Portal Web Application — CIT2011 Group Project
 * School: University of Technology Jamaica
 * Group Members:
 *   Junior Hutchinson — 2000375 — Lab: Thursday 6:00PM
 *   Shevonne Dixon — 2304771 — Lab: Thursday 6:00PM
 *   Candeece Garrick — 2409063 — Lab: Thursday 6:00PM
 *   James Kerr — 2304758 — Lab: Thursday 6:00PM
 *   Toni-Ann Taylor — 190110 — Lab: Thursday 6:00PM
 * Role Owner: Student 5 — Financial Accounting & Reporting Engineer
 * Description: Finance data layer + controller for financialledger.html.
 *              Builds ledger records from the students saved by the Student
 *              Registry (script.js: getData/saveData, TUITION, SEMESTERS),
 *              stores payments in localStorage, and renders the ledger.
 *              Load AFTER script.js.
 */
"use strict";

/* ---------- DATA LAYER (global functions) ---------- */

const FINANCE_KEY = "financeRecords";
const DEFAULT_DUE_DATE = "2026-12-15";
const PAYMENT_METHODS = ["Cash", "Bank Transfer", "Cheque", "Card"];

// Student objects may use different property names
function studentIdOf(student) {
  return String(student.studentId || student.id || student.idNumber || student.studentID || "");
}

function studentNameOf(student) {
  if (student.name) return student.name;
  if (student.fullName) return student.fullName;
  return ((student.firstName || "") + " " + (student.lastName || "")).trim();
}

// studentID, studentObject
function getStudentMap() {
  const map = {};
  getData("students").forEach(function (student) {
    const id = studentIdOf(student);
    if (id) map[id] = student;
  });
  return map;
}

function getStudentName(studentMap, studentId) {
  const student = studentMap[studentId];
  return student ? (studentNameOf(student) || "Unnamed student") : "Unknown student";
}

// Makes sure every registered student has one finance record.
function syncFinanceRecords() {
  const records = getData(FINANCE_KEY);
  const known = new Set(records.map(function (r) { return String(r.studentId); }));
  let changed = false;

  getData("students").forEach(function (student) {
    const id = studentIdOf(student);
    if (id && !known.has(id)) {
      records.push({
        studentId: id,
        academicYear: SEMESTERS[0],
        tuitionTotal: TUITION,
        dueDate: DEFAULT_DUE_DATE,
        payments: []
      });
      known.add(id);
      changed = true;
    }
  });

  if (changed) saveData(FINANCE_KEY, records);
  return records;
}

function getAllFinanceRecords() {
  syncFinanceRecords();
  return getData(FINANCE_KEY);
}

function findRecord(studentId) {
  return getAllFinanceRecords().find(function (r) {
    return String(r.studentId) === String(studentId);
  });
}

function computeTotalPaid(record) {
  return (record.payments || []).reduce(function (sum, p) { return sum + Number(p.amount); }, 0);
}

function computeBalance(record) {
  return Math.max(0, Number(record.tuitionTotal) - computeTotalPaid(record));
}

// Paid = nothing owed, Pending = part-paid, Outstanding = nothing paid yet.
function computeStatus(record) {
  if (computeBalance(record) <= 0) return "Paid";
  if (computeTotalPaid(record) > 0) return "Pending";
  return "Outstanding";
}

function computeSummary(records) {
  let totalBilled = 0;
  let totalCollected = 0;
  records.forEach(function (r) {
    totalBilled += Number(r.tuitionTotal);
    totalCollected += computeTotalPaid(r);
  });
  const totalOutstanding = Math.max(0, totalBilled - totalCollected);
  const collectionRate = totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0;
  return {
    totalBilled: totalBilled,
    totalCollected: totalCollected,
    totalOutstanding: totalOutstanding,
    collectionRate: collectionRate
  };
}

function formatCurrency(amount) {
  return "J$" + Number(amount).toLocaleString("en-JM", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// Validates and saves a payment. Returns True or False errors.
function recordPayment(studentId, amount, method, reference) {
  const errors = { amount: [], method: [], reference: [], form: [] };
  const records = getAllFinanceRecords();
  const record = records.find(function (r) { return String(r.studentId) === String(studentId); });

  if (!record) {
    errors.form.push("Student record not found.");
    return { ok: false, errors: errors };
  }

  const balance = computeBalance(record);

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    errors.amount.push("Enter a valid amount (e.g. 25000 or 25000.50).");
  } else if (Number(amount) <= 0) {
    errors.amount.push("Amount must be greater than zero.");
  } else if (Number(amount) > balance) {
    errors.amount.push("Amount cannot exceed the balance of " + formatCurrency(balance) + ".");
  }

  if (PAYMENT_METHODS.indexOf(method) === -1) {
    errors.method.push("Select a payment method.");
  }

  if (!/^[A-Za-z0-9-]{4,20}$/.test(reference)) {
    errors.reference.push("Use 4–20 letters, numbers or hyphens.");
  } else {
    const duplicate = records.some(function (r) {
      return (r.payments || []).some(function (p) { return p.reference === reference; });
    });
    if (duplicate) errors.reference.push("This reference has already been used.");
  }

  const hasErrors = errors.amount.length || errors.method.length ||
                    errors.reference.length || errors.form.length;
  if (hasErrors) return { ok: false, errors: errors };

  record.payments = record.payments || [];
  record.payments.push({
    amount: Number(amount),
    method: method,
    reference: reference,
    date: new Date().toISOString().slice(0, 10)
  });
  saveData(FINANCE_KEY, records);
  return { ok: true };
}

/* ---------- LEDGER CONTROLLER for financialledger.html ---------- */

(function () {

  let dom = {};

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    if (!document.getElementById("ledgerBody")) return; // not the ledger page
    cacheDom();
    populateYearFilter();
    bindEvents();
    refresh();
  }

  function cacheDom() {
    dom.searchInput = document.getElementById("searchInput");
    dom.statusFilter = document.getElementById("statusFilter");
    dom.yearFilter = document.getElementById("yearFilter");
    dom.ledgerBody = document.getElementById("ledgerBody");
    dom.emptyMessage = document.getElementById("emptyMessage");

    dom.cardBilled = document.getElementById("cardBilled");
    dom.cardCollected = document.getElementById("cardCollected");
    dom.cardOutstanding = document.getElementById("cardOutstanding");
    dom.cardRate = document.getElementById("cardRate");
    dom.rateBar = document.getElementById("rateBar");

    dom.paymentDialog = document.getElementById("paymentDialog");
    dom.paymentForm = document.getElementById("paymentForm");
    dom.paymentStudentInfo = document.getElementById("paymentStudentInfo");
    dom.paymentAmount = document.getElementById("paymentAmount");
    dom.paymentMethod = document.getElementById("paymentMethod");
    dom.paymentReference = document.getElementById("paymentReference");
    dom.paymentFormError = document.getElementById("paymentFormError");
    dom.cancelPayment = document.getElementById("cancelPayment");
    dom.savePayment = document.getElementById("savePayment");
  }

  function bindEvents() {
    dom.searchInput.addEventListener("input", refresh);
    dom.statusFilter.addEventListener("change", refresh);
    dom.yearFilter.addEventListener("change", refresh);
    dom.paymentForm.addEventListener("submit", handlePaymentSubmit);
    dom.cancelPayment.addEventListener("click", function () { dom.paymentDialog.close(); });
  }

  // Populates the academic-year dropdown from the distinct years in storage.
  function populateYearFilter() {
    const years = new Set();
    getAllFinanceRecords().forEach(function (record) {
      years.add(record.academicYear);
    });
    Array.from(years).sort().forEach(function (year) {
      const option = document.createElement("option");
      option.value = year;
      option.textContent = year;
      dom.yearFilter.appendChild(option);
    });
  }

  // Re-renders everything from storage — one render path for all events.
  function refresh() {
    const studentMap = getStudentMap();
    const allRecords = getAllFinanceRecords();
    const filtered = filterRecords(allRecords, {
      search: dom.searchInput.value,
      status: dom.statusFilter.value,
      year: dom.yearFilter.value,
      studentMap: studentMap
    });
    renderSummary(allRecords);
    renderLedger(filtered, studentMap);
  }

  function renderSummary(records) {
    const summary = computeSummary(records);
    dom.cardBilled.textContent = formatCurrency(summary.totalBilled);
    dom.cardCollected.textContent = formatCurrency(summary.totalCollected);
    dom.cardOutstanding.textContent = formatCurrency(summary.totalOutstanding);
    dom.cardRate.textContent = summary.collectionRate.toFixed(1) + "%";
    dom.rateBar.style.width = summary.collectionRate.toFixed(1) + "%";
  }

  function renderLedger(records, studentMap) {
    dom.ledgerBody.textContent = ""; // clear existing rows

    records.forEach(function (record) {
      dom.ledgerBody.appendChild(buildLedgerRow(record, studentMap));
    });

    dom.emptyMessage.hidden = records.length > 0;
  }

  function buildLedgerRow(record, studentMap) {
    const row = document.createElement("tr");
    row.dataset.studentId = record.studentId;

    const status = computeStatus(record);

    appendCell(row, record.studentId);
    appendCell(row, getStudentName(studentMap, record.studentId));
    appendCell(row, record.academicYear);
    appendCell(row, formatCurrency(record.tuitionTotal));
    appendCell(row, formatCurrency(computeTotalPaid(record)));
    appendCell(row, formatCurrency(computeBalance(record)));
    appendCell(row, record.dueDate);

    const statusCell = document.createElement("td");
    statusCell.appendChild(createEl("span", "badge badge-" + status.toLowerCase(), status));
    row.appendChild(statusCell);

    const actionCell = document.createElement("td");
    const payButton = createEl("button", "btn btn-small", "Record Payment");
    payButton.type = "button";
    payButton.addEventListener("click", function () {
      openPaymentDialog(record.studentId, studentMap);
    });
    actionCell.appendChild(payButton);
    row.appendChild(actionCell);

    return row;
  }

  function appendCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.appendChild(cell);
  }

  // Filters by search text (student ID or name), status and academic year.
  function filterRecords(records, { search, status, year, studentMap }) {
    const query = String(search || "").trim().toLowerCase();

    return records.filter(function (record) {
      const name = String(getStudentName(studentMap, record.studentId)).toLowerCase();
      const studentId = String(record.studentId).toLowerCase();

      const matchesSearch = studentId.includes(query) || name.includes(query);
      const matchesStatus = status === "all" || computeStatus(record) === status;
      const matchesYear = year === "all" || String(record.academicYear) === year;

      return matchesSearch && matchesStatus && matchesYear;
    });
  }

  /* ---------- Payment dialog ---------- */

  function openPaymentDialog(studentId, studentMap) {
    const record = findRecord(studentId);
    if (!record) return;

    dom.paymentDialog.dataset.studentId = studentId;
    dom.paymentStudentInfo.textContent =
      getStudentName(studentMap, studentId) + " (" + studentId + ") — Balance: " +
      formatCurrency(computeBalance(record));

    dom.paymentForm.reset();
    clearFieldErrors();

    dom.paymentDialog.showModal();
    dom.paymentAmount.focus();
  }

  function clearFieldErrors() {
    dom.paymentAmount.setAttribute("aria-invalid", "false");
    dom.paymentReference.setAttribute("aria-invalid", "false");
    document.getElementById("errorAmount").textContent = "";
    document.getElementById("errorMethod").textContent = "";
    document.getElementById("errorReference").textContent = "";
    dom.paymentFormError.textContent = "";
  }

  function showFieldErrors(errors) {
    const mappings = {
      amount: { input: dom.paymentAmount, span: document.getElementById("errorAmount") },
      method: { input: dom.paymentMethod, span: document.getElementById("errorMethod") },
      reference: { input: dom.paymentReference, span: document.getElementById("errorReference") }
    };

    Object.keys(mappings).forEach(function (key) {
      const list = errors[key] || [];
      mappings[key].span.textContent = list.join(" ");
      mappings[key].input.setAttribute("aria-invalid", list.length > 0 ? "true" : "false");
    });

    dom.paymentFormError.textContent = (errors.form || []).join(" ");
  }

  function handlePaymentSubmit(event) {
    event.preventDefault();
    clearFieldErrors();

    const studentId = dom.paymentDialog.dataset.studentId;
    const amount = dom.paymentAmount.value.trim();
    const method = dom.paymentMethod.value;
    const reference = dom.paymentReference.value.trim().toUpperCase();

    const result = recordPayment(studentId, amount, method, reference);

    if (!result.ok) {
      showFieldErrors(result.errors);
      return;
    }

    dom.paymentDialog.close();
    refresh();

    // Flash the updated row and the collected-total card.
    const updatedRow = dom.ledgerBody.querySelector('tr[data-student-id="' + studentId + '"]');
    if (updatedRow) flashElement(updatedRow);
    flashElement(dom.cardCollected);
  }

  // Restarts a CSS keyframe animation on an element.
  function flashElement(element) {
    element.classList.remove("flash");
    void element.offsetWidth; 
    
    // force reflow so the animation restarts
    element.classList.add("flash");
    element.addEventListener("animationend", function () {
      element.classList.remove("flash");
    }, { once: true });
  }

})();