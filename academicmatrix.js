/*
  School: University of Technology Jamaica
  Course: CIT2011 - Web Programming | Group Project
  Module: Student 2 
          (navigation, student registry, academic matrix, portal setup)
  Group Members:
  1. Junior Hutchinson (ID: 2000375) - Student 1 (Lab: Thursday 6:00PM)
  2. Shevonne Dixon (ID: 2304771) - Student 3 (Lab: Thursday 6:00PM)
  3. Candeece Garrick (ID: 2409063) - Student 2 (Lab: Thursday 6:00PM)
  4. James Kerr (ID: 2304758) - Student 4 (Lab: Thursday 6:00PM)
  5. Toni-Ann Taylor (ID: 190110) - Student 5 (Lab: Thursday 6:00PM)

  Reads students and grades from the shared storage keys, using getData / saveData and
  SUBJECTS from js/script.js when they exist. Depends on no other page script.
*/
(function () {
  'use strict';

  /* ===== 1. Shared storage contract ===== */
  const SHARED_KEYS = { roster: 'students', grades: 'grades' };
  const LEGACY_ROSTER_KEY = 'schoolPortal.students'; // earlier registry version saved here
  const PREFS_KEY = 'schoolPortal.settings';
  const FALLBACK_SUBJECTS = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies', 'Information Technology'];

  /* ===== 2. Page elements ===== */
  const ids = [
    'sideDrawer', 'drawerScrim', 'brandName', 'syncStatus', 'toastBox',
    'gradeForm', 'gradestudentSelect', 'subjectSelect', 'gScore', 'gradeNote', 'gradeHead', 'gradeRows'
  ];
  const el = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  ids.filter(id => !el[id]).forEach(id => console.error(`Missing element with id "${id}" in academic-matrix.html`));

  /* ===== 3. Helpers ===== */
  function loadJson(key, fallbackValue) {
    try {
      const rawText = localStorage.getItem(key);
      return rawText === null ? fallbackValue : JSON.parse(rawText);
    } catch (err) {
      return fallbackValue;
    }
  }

  function readShared(key) {
    const stored = typeof getData === 'function' ? getData(key) : loadJson(key, []);
    return Array.isArray(stored) ? stored : [];
  }

  function writeShared(key, value) {
    if (typeof saveData === 'function') saveData(key, value);
    else localStorage.setItem(key, JSON.stringify(value));
    el.syncStatus.textContent = '● All changes saved';
  }

  const subjectList =
    typeof SUBJECTS !== 'undefined' && Array.isArray(SUBJECTS) && SUBJECTS.length ? SUBJECTS : FALLBACK_SUBJECTS;

  const nameOf = s => s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || s.studentId;

  let toastTimerId = null;
  function flashToast(message) {
    el.toastBox.textContent = message;
    el.toastBox.classList.add('show');
    clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => el.toastBox.classList.remove('show'), 2400);
  }

  function listStudents() {
    let people = readShared(SHARED_KEYS.roster);
    if (!people.length) {
      const legacy = loadJson(LEGACY_ROSTER_KEY, []);
      people = Array.isArray(legacy) ? legacy : [];
    }
    return people.filter(s => s && s.studentId);
  }

  const listGrades = () => readShared(SHARED_KEYS.grades);

  /* ===== 4. Drawing the page ===== */
  function fillStudentPicker(people) {
    const keepChoice = el.gradestudentSelect.value;
    el.gradestudentSelect.innerHTML = '<option value="">Select a student</option>';

    people.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.studentId;
      opt.textContent = `${nameOf(s)} (${s.studentId})`;
      el.gradestudentSelect.appendChild(opt);
    });

    el.gradestudentSelect.value = keepChoice;
  }

  function fillSubjectPicker() {
    el.subjectSelect.innerHTML = '<option value="">Select a subject</option>';

    subjectList.forEach(subjectName => {
      const opt = document.createElement('option');
      opt.value = subjectName;
      opt.textContent = subjectName;
      el.subjectSelect.appendChild(opt);
    });
  }

  function findScore(grades, studentCode, subjectName) {
    const match = grades.find(g => g.studentId === studentCode && g.subject === subjectName);
    return match ? match.score : null;
  }

  function paintMatrix(people) {
    const grades = listGrades();

    const headRow = document.createElement('tr');
    ['Student', ...subjectList, 'Average'].forEach(label => {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    el.gradeHead.replaceChildren(headRow);

    if (!people.length) {
      const emptyRow = document.createElement('tr');
      const emptyCell = document.createElement('td');
      emptyCell.colSpan = subjectList.length + 2;
      emptyCell.className = 'empty-state';
      emptyCell.textContent = 'No students yet. Add one in the Student Registry first.';
      emptyRow.appendChild(emptyCell);
      el.gradeRows.replaceChildren(emptyRow);
      return;
    }

    const bodyRows = people.map(person => {
      const row = document.createElement('tr');

      const nameCell = document.createElement('td');
      nameCell.textContent = nameOf(person);
      row.appendChild(nameCell);

      const scoresFound = [];

      subjectList.forEach(subjectName => {
        const cell = document.createElement('td');
        const score = findScore(grades, person.studentId, subjectName);

        if (score === null) {
          cell.textContent = '-';
        } else {
          scoresFound.push(score);
          cell.append(`${score} `);

          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'row-action';
          removeBtn.textContent = '×';
          removeBtn.title = 'Remove grade';
          removeBtn.dataset.student = person.studentId;
          removeBtn.dataset.subject = subjectName;
          cell.appendChild(removeBtn);
        }

        row.appendChild(cell);
      });

      const averageCell = document.createElement('td');
      averageCell.textContent = scoresFound.length
        ? (scoresFound.reduce((sum, n) => sum + n, 0) / scoresFound.length).toFixed(1)
        : '-';
      row.appendChild(averageCell);

      return row;
    });

    el.gradeRows.replaceChildren(...bodyRows);
  }

  function refreshPage() {
    const people = listStudents();
    fillStudentPicker(people);
    paintMatrix(people);
  }

  /* ===== 5. Saving and removing grades ===== */
  function storeScore(studentCode, subjectName, score) {
    const grades = listGrades();
    const existing = grades.find(g => g.studentId === studentCode && g.subject === subjectName);

    if (existing) existing.score = score;
    else grades.push({ studentId: studentCode, subject: subjectName, score });

    writeShared(SHARED_KEYS.grades, grades);
  }

  function clearScore(studentCode, subjectName) {
    const remaining = listGrades().filter(
      g => !(g.studentId === studentCode && g.subject === subjectName)
    );
    writeShared(SHARED_KEYS.grades, remaining);
  }

  /* ===== 6. Event listeners ===== */
  el.gradeForm.addEventListener('submit', evt => {
    evt.preventDefault();
    el.gScore.setCustomValidity('');

    const score = Number(el.gScore.value);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      el.gScore.setCustomValidity('Enter a score between 0 and 100.');
    }

    if (!el.gradeForm.reportValidity()) return;

    storeScore(el.gradestudentSelect.value, el.subjectSelect.value, score);
    el.gScore.value = '';
    el.gradeNote.textContent = 'Grade saved.';
    flashToast('Grade saved.');
    refreshPage();
  });

  el.gScore.addEventListener('input', () => el.gScore.setCustomValidity(''));

  el.gradeRows.addEventListener('click', evt => {
    const removeBtn = evt.target.closest('button[data-student]');
    if (!removeBtn) return;

    clearScore(removeBtn.dataset.student, removeBtn.dataset.subject);
    flashToast('Grade removed.');
    refreshPage();
  });

  // Sidebar drawer on small screens
  function setDrawer(isOpen) {
    el.sideDrawer.classList.toggle('open', isOpen);
    el.drawerScrim.classList.toggle('show', isOpen);
  }
  document.getElementById('drawerOpenBtn')?.addEventListener('click', () => setDrawer(true));
  document.getElementById('drawerCloseBtn')?.addEventListener('click', () => setDrawer(false));
  el.drawerScrim.addEventListener('click', () => setDrawer(false));

  // Refresh when the registry changes students in another tab
  window.addEventListener('storage', refreshPage);

  /* ===== 7. Start-up ===== */
  const savedPrefs = loadJson(PREFS_KEY, {});
  if (savedPrefs && savedPrefs.schoolName) el.brandName.textContent = savedPrefs.schoolName;

  fillSubjectPicker();
  refreshPage();
})();