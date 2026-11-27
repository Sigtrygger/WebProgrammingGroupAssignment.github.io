/*
 * File: reporting.js
 * Project: School Portal Web Application — CIT2011 Group Project
 * School: University of Technology Jamaica
 * Group Members:
  1. Junior Hutchinson (ID: 2000375) - Student 1 (Lab: Thursday 6:00PM)
  2. Shevonne Dixon (ID: 2304771) - Student 3 (Lab: Thursday 6:00PM)
  3. Candeece Garrick (ID: 2409063) - Student 2 (Lab: Thursday 6:00PM)
  4. James Kerr (ID: 2304758) - Student 4 (Lab: Thursday 6:00PM)
  5. Toni-Ann Taylor (ID: 190110) - Student 5 (Lab: Thursday 6:00PM)
 * Role Owner: Student 5 — Financial Accounting & Reporting Engineer
 * Description: Controller for reports.html (read-only reporting platform).
 *              Generates student financial statements, cohort summary
 *              reports, and a profile/grades/financials cross-reference.
 *              No control on this page writes to stored data.
 */
"use strict";

const SCHOOL_NAME = "Mona High School"; 

(function () {

  let dom = {};
  let students = [];

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheDom();

    students = getData("students") || [];

    populateStudentSelect();
    populateYearSelect();
    bindEvents();
    toggleFilterSections();
  }

  function cacheDom() {
    dom.reportType = document.getElementById("reportType");
    dom.studentSelect = document.getElementById("studentSelect");
    dom.gradestudentSelect = document.getElementById("gradestudentSelect");
    dom.yearSelect = document.getElementById("yearSelect");
    dom.cohortStatus = document.getElementById("cohortStatus");
    dom.runReportBtn = document.getElementById("runReportBtn");
    dom.printReportBtn = document.getElementById("printReportBtn");
    dom.reportOutput = document.getElementById("reportOutput");
    dom.financialFilters = document.getElementById("financialFilters");
    dom.cohortFilters = document.getElementById("cohortFilters");
  }

  function bindEvents() {
    dom.reportType.addEventListener("change", toggleFilterSections);
    dom.runReportBtn.addEventListener("click", runReport);
    dom.printReportBtn.addEventListener("click", function () { window.print(); });
  }

  function populateStudentSelect() {
    const selects = [dom.studentSelect, dom.gradestudentSelect];

    selects.forEach(function (select) {
      if (!select) return;

      select.innerHTML = '<option value="">Select a student</option>';

      students.forEach(function (student) {
        if (!student.studentId) return;

        const option = document.createElement("option");
        option.value = student.studentId;
        option.textContent = student.studentId + " — " + student.name;
        select.appendChild(option);
      });
    });
  }

  function populateYearSelect() {
    const years = new Set();
    getAllFinanceRecords().forEach(function (record) { years.add(record.academicYear); });
    Array.from(years).sort().forEach(function (year) {
      const option = document.createElement("option");
      option.value = year;
      option.textContent = year;
      dom.yearSelect.appendChild(option);
    });
  }

  // Shows the filter group relevant to the chosen report type.
  function toggleFilterSections() {
    const type = dom.reportType.value;
    dom.financialFilters.hidden = type === "cohort-summary";
    dom.cohortFilters.hidden = type !== "cohort-summary";
  }

  function runReport() {
    dom.reportOutput.textContent = "";
    const type = dom.reportType.value;

    if (type === "student-statement") {
      renderStudentStatement();
    } else if (type === "cohort-summary") {
      renderCohortSummary();
    } else if (type === "student-cross-reference") {
      renderCrossReference();
    }

    dom.printReportBtn.hidden = dom.reportOutput.childElementCount === 0;
  }

  /* ---------- Grade helpers ---------- */

  // Returns the student's grade records]
  function loadGrades(studentId) {
    const raw = localStorage.getItem("grades");
    const all = raw ? JSON.parse(raw) : [];
    return all.filter(function (g) {
      return g && String(g.studentId) === String(studentId);
    });
  }

  // Average of all grades for a student
  function studentAverage(studentId) {
    const grades = loadGrades(studentId);
    if (grades.length === 0) return null;

    const total = grades.reduce(function (sum, g) {
      return sum + Number(g.score);
    }, 0);
    return Math.round((total / grades.length) * 100) / 100;
  }

  /* Display-only letter mapping.
   * function (e.g. window.computeGradeLetter), delete this and call theirs
   * so the whole portal uses one grading standard. */
  function computeGradeLetter(percent) {
    if (percent >= 90) return "A";
    if (percent >= 80) return "B";
    if (percent >= 70) return "C";
    if (percent >= 60) return "D";
    return "F";
  }

  /* ---------- Shared report building blocks ---------- */

  function buildReportHeader(title) {
    const header = createEl("header", "report-header");
    header.appendChild(createEl("h2", null, SCHOOL_NAME));
    header.appendChild(createEl("h3", null, title));
    header.appendChild(createEl("p", "report-meta", "Generated: " + new Date().toLocaleString("en-JM")));
    return header;
  }

  function buildNotice(message) {
    const notice = createEl("p", "report-notice", message);
    dom.reportOutput.appendChild(notice);
  }

  function buildKeyValueTable(title, rows) {
    const section = createEl("section", "report-section");
    section.appendChild(createEl("h4", null, title));

    const table = createEl("table", "report-table");
    const tbody = document.createElement("tbody");

    rows.forEach(function (pair) {
      const tr = document.createElement("tr");
      const th = createEl("th", null, pair[0]);
      th.setAttribute("scope", "row");
      const td = createEl("td", null, pair[1]);
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    section.appendChild(table);
    return section;
  }

  function buildTransactionsTable(record) {
    const section = createEl("section", "report-section");
    section.appendChild(createEl("h4", null, "Transaction History"));

    if (record.transactions.length === 0) {
      section.appendChild(createEl("p", "report-notice", "No payments recorded for this account."));
      return section;
    }

    const table = createEl("table", "report-table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Date", "Reference", "Method", "Amount"].forEach(function (label) {
      const th = createEl("th", null, label);
      th.setAttribute("scope", "col");
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    record.transactions.forEach(function (txn) {
      const tr = document.createElement("tr");
      [txn.date, txn.reference, txn.method, formatCurrency(txn.amount)].forEach(function (value) {
        tr.appendChild(createEl("td", null, value));
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    section.appendChild(table);
    return section;
  }

  function statusBadge(record) {
    const status = computeStatus(record);
    return createEl("span", "badge badge-" + status.toLowerCase(), status);
  }

  /* ---------- Student financial statement ---------- */

  function renderStudentStatement() {
    const studentId = dom.studentSelect.value;
    if (!studentId) {
      buildNotice("Choose a student to generate a statement.");
      return;
    }

    const record = findRecord(studentId);
    if (!record) {
      buildNotice("No financial record found for that student.");
      return;
    }

    const student = students.find(function (s) {
      return s.studentId === studentId;
    });

    const name = student ? student.name : "(student not found)";
    const avg = studentAverage(studentId);

    dom.reportOutput.appendChild(buildReportHeader("Student Financial Statement"));

    dom.reportOutput.appendChild(buildKeyValueTable("Student Details", [
      ["Student ID", record.studentId],
      ["Full Name", name],
      ["Academic Year", record.academicYear],
      ["Average Score", avg === null ? "-" : avg + "%"]
    ]));

    const summarySection = buildKeyValueTable("Account Summary", [
      ["Tuition Total", formatCurrency(record.tuitionTotal)],
      ["Total Paid", formatCurrency(computeTotalPaid(record))],
      ["Outstanding Balance", formatCurrency(computeBalance(record))],
      ["Due Date", record.dueDate]
    ]);

    // Append the status badge as its own row.
    const badgeRow = document.createElement("tr");
    const badgeLabel = createEl("th", null, "Account Status");
    badgeLabel.setAttribute("scope", "row");
    const badgeCell = document.createElement("td");
    badgeCell.appendChild(statusBadge(record));
    badgeRow.appendChild(badgeLabel);
    badgeRow.appendChild(badgeCell);
    summarySection.querySelector("tbody").appendChild(badgeRow);

    dom.reportOutput.appendChild(summarySection);
    dom.reportOutput.appendChild(buildTransactionsTable(record));
  }

  /* ---------- Report 2: Cohort financial summary ---------- */

  function renderCohortSummary() {
    const studentMap = getStudentMap();
    const filtered = filterRecords(getAllFinanceRecords(), {
      year: dom.yearSelect.value || "all",
      status: dom.cohortStatus.value,
      studentMap: studentMap
    });

    dom.reportOutput.appendChild(buildReportHeader("Cohort Financial Summary"));
    dom.reportOutput.appendChild(createEl("p", "report-meta",
      "Filters — Year: " + (dom.yearSelect.value || "All") +
      " | Status: " + dom.cohortStatus.value));

    const summary = computeSummary(filtered);
    dom.reportOutput.appendChild(buildKeyValueTable("Aggregate Totals", [
      ["Total Tuition Billed", formatCurrency(summary.totalBilled)],
      ["Total Collected", formatCurrency(summary.totalCollected)],
      ["Total Outstanding", formatCurrency(summary.totalOutstanding)],
      ["Collection Rate", summary.collectionRate.toFixed(1) + "%"]
    ]));

    if (filtered.length === 0) {
      buildNotice("No records match the selected filters.");
      return;
    }

    const section = createEl("section", "report-section");
    section.appendChild(createEl("h4", null, "Matching Student Records"));

    const table = createEl("table", "report-table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["Student ID", "Name", "Year", "Tuition", "Paid", "Balance", "Status"].forEach(function (label) {
      const th = createEl("th", null, label);
      th.setAttribute("scope", "col");
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    filtered.forEach(function (record) {
      const tr = document.createElement("tr");
      [record.studentId,
       getStudentName(studentMap, record.studentId),
       record.academicYear,
       formatCurrency(record.tuitionTotal),
       formatCurrency(computeTotalPaid(record)),
       formatCurrency(computeBalance(record))
      ].forEach(function (value) {
        tr.appendChild(createEl("td", null, value));
      });

      const statusCell = document.createElement("td");
      statusCell.appendChild(statusBadge(record));
      tr.appendChild(statusCell);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    section.appendChild(table);
    dom.reportOutput.appendChild(section);
  }

  /* ---------- Report 3: Profile / grades / financials cross-reference ---------- */

  function renderCrossReference() {
    const studentId = dom.studentSelect.value;
    if (!studentId) {
      buildNotice("Choose a student to generate the cross-reference report.");
      return;
    }

    const record = findRecord(studentId);
    if (!record) {
      buildNotice("No financial record found for that student.");
      return;
    }

    const studentMap = getStudentMap();
    const avg = studentAverage(studentId);

    dom.reportOutput.appendChild(buildReportHeader("Student Profile, Grades & Financials"));
    dom.reportOutput.appendChild(buildKeyValueTable("Profile", [
      ["Student ID", studentId],
      ["Full Name", getStudentName(studentMap, studentId)],
      ["Academic Year", record.academicYear],
      ["Average Score", avg === null ? "-" : avg + "%"]
    ]));

    // Financial snapshot
    const financeSection = buildKeyValueTable("Financial Snapshot", [
      ["Tuition Total", formatCurrency(record.tuitionTotal)],
      ["Total Paid", formatCurrency(computeTotalPaid(record))],
      ["Balance", formatCurrency(computeBalance(record))]
    ]);
    const badgeRow = document.createElement("tr");
    const badgeLabel = createEl("th", null, "Status");
    badgeLabel.setAttribute("scope", "row");
    const badgeCell = document.createElement("td");
    badgeCell.appendChild(statusBadge(record));
    badgeRow.appendChild(badgeLabel);
    badgeRow.appendChild(badgeCell);
    financeSection.querySelector("tbody").appendChild(badgeRow);
    dom.reportOutput.appendChild(financeSection);

    // Grades section
    const gradesSection = createEl("section", "report-section");
    gradesSection.appendChild(createEl("h4", null, "Academic Grades"));

    const grades = loadGrades(studentId);

    if (grades.length === 0) {
      gradesSection.appendChild(createEl("p", "report-notice", "No grade records available."));
    } else {
      const table = createEl("table", "report-table");
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      ["Subject", "Score", "Grade"].forEach(function (label) {
        const th = createEl("th", null, label);
        th.setAttribute("scope", "col");
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");
      grades.forEach(function (g) {
        const score = Number(g.score);
        const tr = document.createElement("tr");
        tr.appendChild(createEl("td", null, g.subject || "(untitled subject)"));
        tr.appendChild(createEl("td", null, score + "%"));
        tr.appendChild(createEl("td", null, computeGradeLetter(score)));
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      gradesSection.appendChild(table);

      gradesSection.appendChild(createEl("p", "report-meta",
        "Average: " + avg + "% (" + computeGradeLetter(avg) + ")"));
    }

    dom.reportOutput.appendChild(gradesSection);
  }

})();
