/*
  School: University of Technology Jamaica
  Course: CIT2011 - Web Programming | Group Project
  Module: Student 3 - Administrative Interface Developer
          (navigation, student registry, academic matrix, portal setup)
  Group Members:
1. Junior Hutchinson (ID: 2000375) - Student 1 (Lab: Thursday 6:00PM)
2. Shevonne Dixon (ID: 2304771) - Student 3 (Lab: Thursday 6:00PM)
3. Candeece Garrick (ID: 2409063) - Student 2 (Lab: Thursday 6:00PM)
4. James Kerr (ID: 2304758) - Student 4 (Lab: Thursday 6:00PM)
5. Toni-Ann Taylor (ID: 190110) - Student 5 (Lab: Thursday 6:00PM)
  Role Owner: Student 3 : Administrative Interface Developer (navigation, student registry portal setup)
  Uses getData / saveData / SUBJECTS from js/script.js when they exist.
  Everything is wrapped in a function so no name can clash with the other scripts.
*/
(function () {
  'use strict';

  /* ===== 1. Reference data ===== */
  const SHARED_KEYS = { roster: 'students', grades: 'grades' }; // shared with the other modules
  const STORE_KEYS = {
    prefs: 'schoolPortal.settings',
    audit: 'schoolPortal.events',
    legacyRoster: 'schoolPortal.students', // earlier version of this page saved here
    demoSeeded: 'schoolPortal.demoSeeded'
  };

  const COHORT_CHOICES = ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Sixth Form'];
  const COHORT_AGE_RANGES = {
    'Grade 7': { min: 11, max: 13 },
    'Grade 8': { min: 12, max: 14 },
    'Grade 9': { min: 13, max: 15 },
    'Grade 10': { min: 14, max: 16 },
    'Grade 11': { min: 15, max: 17 },
    'Sixth Form': { min: 16, max: 19 }
  };
  const TERM_CHOICES = ['Semester 1 · 2026/27', 'Semester 2 · 2026/27', 'Summer Term · 2027'];
  const FALLBACK_SUBJECTS = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies', 'Information Technology'];

  const DEMO_ROSTER = [
    { id: 'st-001', firstName: 'Aaliyah', lastName: 'Campbell', studentId: 'MHS-1001', email: 'aaliyah.campbell@example.com', phone: '876 555 1001', birthDate: '2011-04-18', cohort: 'Grade 9', semester: TERM_CHOICES[0], status: 'Active', updatedAt: '2026-11-17T14:20:00' },
    { id: 'st-002', firstName: 'Dwayne', lastName: 'Morrison', studentId: 'MHS-1002', email: 'dwayne.morrison@example.com', phone: '876 555 1002', birthDate: '2010-09-02', cohort: 'Grade 10', semester: TERM_CHOICES[0], status: 'Active', updatedAt: '2026-11-16T10:05:00' },
    { id: 'st-003', firstName: 'Kayla', lastName: 'Thompson', studentId: 'MHS-1003', email: 'kayla.thompson@example.com', phone: '876 555 1003', birthDate: '2012-01-26', cohort: 'Grade 8', semester: TERM_CHOICES[0], status: 'Active', updatedAt: '2026-11-14T16:45:00' },
    { id: 'st-004', firstName: 'Malachi', lastName: 'Brown', studentId: 'MHS-1004', email: 'malachi.brown@example.com', phone: '876 555 1004', birthDate: '2009-07-11', cohort: 'Grade 11', semester: TERM_CHOICES[0], status: 'Inactive', updatedAt: '2026-11-10T09:15:00' },
    { id: 'st-005', firstName: 'Naomi', lastName: 'Reid', studentId: 'MHS-1005', email: 'naomi.reid@example.com', phone: '876 555 1005', birthDate: '2013-02-07', cohort: 'Grade 7', semester: TERM_CHOICES[0], status: 'Active', updatedAt: '2026-11-08T11:30:00' }
  ];

  const FACTORY_PREFS = {
    schoolName: 'Mona High School',
    portalName: 'School Portal',
    currentSemester: TERM_CHOICES[0],
    adminEmail: 'admin@monahigh.example.com'
  };

  // [dialog input id, key on the stored student record]
  const FORM_FIELD_MAP = [
    ['learnerFirstName', 'firstName'],
    ['learnerLastName', 'lastName'],
    ['learnerCode', 'studentId'],
    ['learnerEmail', 'email'],
    ['learnerPhone', 'phone'],
    ['learnerBirthDate', 'birthDate'],
    ['learnerCohort', 'cohort'],
    ['learnerSemester', 'semester'],
    ['learnerStatus', 'status']
  ];

  const COMPLETENESS_FIELDS = ['firstName', 'lastName', 'studentId', 'email', 'phone', 'birthDate', 'cohort', 'semester'];

  const PANEL_TITLES = {
    overview: 'Overview',
    registry: 'Student Registry',
    grades: 'Academic Matrix',
    ledger: 'Financial Ledger',
    onboarding: 'Portal Setup',
    report: 'Reports'
  };

  const UI_IDS = [
    'sideDrawer', 'drawerScrim', 'brandName', 'crumbCurrent', 'syncStatus',
    'statTotal', 'statActive', 'statCohorts', 'statComplete', 'statActiveNote',
    'latestList', 'cohortChart',
    'registrySearch', 'cohortSelect', 'termSelect', 'statusSelect', 'rowTally', 'registryBody',
    'prefsForm', 'prefSchoolName', 'prefPortalName', 'prefSemester', 'prefAdminEmail', 'prefsNote',
    'learnerDialog', 'learnerForm', 'learnerRecordId', 'dialogEyebrow', 'dialogHeading', 'dialogSaveBtn',
    'toastBox', 'gradeForm', 'gradestudentSelect', 'subjectSelect', 'gScore', 'gradeHead', 'gradeRows',
    ...FORM_FIELD_MAP.map(([fieldId]) => fieldId)
  ];

  const ui = Object.fromEntries(UI_IDS.map(id => [id, document.getElementById(id)]));
  UI_IDS.filter(id => !ui[id]).forEach(id => console.error(`Missing element with id "${id}" in admin.html`));

  /* ===== 2. Navigation  ===== */
  const pickAll = selector => [...document.querySelectorAll(selector)];

  function setDrawer(isOpen) {
    if (ui.sideDrawer) ui.sideDrawer.classList.toggle('open', isOpen);
    if (ui.drawerScrim) ui.drawerScrim.classList.toggle('show', isOpen);
  }

  function switchPanel(panelId) {
    const safeId = PANEL_TITLES[panelId] && document.getElementById(panelId) ? panelId : 'overview';

    Object.keys(PANEL_TITLES).forEach(id => {
      const panel = document.getElementById(id);
      if (!panel) return;
      const isTarget = id === safeId;
      panel.hidden = !isTarget;
      panel.classList.toggle('active', isTarget);
      panel.style.display = isTarget ? 'block' : 'none'; 
    });

    pickAll('.nav-link').forEach(link => link.classList.toggle('active', link.dataset.section === safeId));
    if (ui.crumbCurrent) ui.crumbCurrent.textContent = PANEL_TITLES[safeId];
    history.replaceState(null, '', `#${safeId}`);
    setDrawer(false);

    if (safeId === 'grades') {
      try { refreshMatrix(); } catch (err) { console.error('Academic matrix failed to draw:', err); }
    }
    document.dispatchEvent(new CustomEvent('panel:shown', { detail: safeId }));
  }

  window.show = switchPanel; 

  // One delegated listener in the capture phase: it runs even if other scripts misbehave
  document.addEventListener('click', evt => {
    const navLink = evt.target.closest('.nav-link[data-section]');
    if (navLink) {
      evt.preventDefault();
      switchPanel(navLink.dataset.section);
      return;
    }

    const goButton = evt.target.closest('[data-go]');
    if (goButton) {
      switchPanel(goButton.dataset.go);
      return;
    }

    if (evt.target.closest('#drawerOpenBtn')) setDrawer(true);
    else if (evt.target.closest('#drawerCloseBtn') || evt.target.closest('#drawerScrim')) setDrawer(false);
  }, true);

  /* ===== 3. Small helpers ===== */
  function loadJson(key, fallbackValue) {
    try {
      const rawText = localStorage.getItem(key);
      return rawText === null ? fallbackValue : JSON.parse(rawText);
    } catch (err) {
      return fallbackValue;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    if (ui.syncStatus) ui.syncStatus.textContent = '● All changes saved';
  }

  // Shared data goes through script.js helpers when they exist
  function sharedRead(key) {
    const stored = typeof getData === 'function' ? getData(key) : loadJson(key, []);
    return Array.isArray(stored) ? stored : [];
  }

  function sharedWrite(key, value) {
    if (typeof saveData === 'function') saveData(key, value);
    else localStorage.setItem(key, JSON.stringify(value));
    if (ui.syncStatus) ui.syncStatus.textContent = '● All changes saved';
  }

  const tidy = text => String(text ?? '').replace(/\s+/g, ' ').trim(); 
  const orDash = text => (text ? text : '—');

  const monogram = learner =>
    `${(learner.firstName || '?')[0]}${(learner.lastName || '?')[0]}`.toUpperCase();

  const sanitizeText = value =>
    String(value ?? '').replace(/[&<>'"]/g, ch => ({
      '&': '&',
      '<': '<',
      '>': '>',
      "'": "'",
      '"': '"'
    }[ch]));

  function formatLocalIso(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Today as YYYY-MM-DD in local time (latest allowed birth date)
  function todayLocalIso() {
    return formatLocalIso(new Date());
  }

  // Whole-year age calculated in local time from YYYY-MM-DD
  function calculateAge(isoDate) {
    const parts = String(isoDate || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

    const [year, month, day] = parts;
    const today = new Date();
    let age = today.getFullYear() - year;
    const monthDiff = (today.getMonth() + 1) - month;

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
      age--;
    }
    return age;
  }

  // Narrow the date picker min/max to match the chosen cohort's age window
  function syncBirthDateBounds(cohortName) {
    const range = COHORT_AGE_RANGES[cohortName];
    if (!range) {
      ui.learnerBirthDate.min = '2000-01-01';
      ui.learnerBirthDate.max = todayLocalIso();
      return;
    }

    const today = new Date();
    // Oldest allowed: turns (max + 1) tomorrow, so still <= max today
    const minDate = new Date(today.getFullYear() - (range.max + 1), today.getMonth(), today.getDate() + 1);
    // Youngest allowed: turns min today, so >= min today
    const maxDate = new Date(today.getFullYear() - range.min, today.getMonth(), today.getDate());

    ui.learnerBirthDate.min = formatLocalIso(minDate);
    ui.learnerBirthDate.max = formatLocalIso(maxDate);
  }

  function cohortRank(cohortName) {
    const position = COHORT_CHOICES.indexOf(cohortName);
    return position === -1 ? COHORT_CHOICES.length : position;
  }

  function fillSelect(selectEl, choices, leadingOptionHtml = '') {
    if (!selectEl) return;
    selectEl.innerHTML =
      leadingOptionHtml +
      choices.map(c => `<option value="${sanitizeText(c)}">${sanitizeText(c)}</option>`).join('');
  }

  const subjectList =
    typeof SUBJECTS !== 'undefined' && Array.isArray(SUBJECTS) && SUBJECTS.length ? SUBJECTS : FALLBACK_SUBJECTS;

  /* ===== 4. State and storage ===== */
  let prefs = { ...FACTORY_PREFS, ...loadJson(STORE_KEYS.prefs, {}) };
  saveJson(STORE_KEYS.prefs, prefs);

  // Accepts the older registry shape (name / contact) as well as this one
  function normalizeRecord(raw) {
    const nameParts = tidy(raw.name).split(' ');
    const firstName = tidy(raw.firstName || nameParts[0]);
    const lastName = tidy(raw.lastName || nameParts.slice(1).join(' '));
    const phone = tidy(raw.phone || raw.contact);

    return {
      ...raw,
      id: raw.id || `st-${raw.studentId}`,
      studentId: tidy(raw.studentId).toUpperCase(),
      firstName,
      lastName,
      name: `${firstName} ${lastName}`.trim(), // other modules display this field
      phone,
      contact: phone,                          // other modules display this field
      email: tidy(raw.email),
      birthDate: raw.birthDate || '',
      cohort: raw.cohort || '',
      semester: raw.semester || prefs.currentSemester,
      status: raw.status === 'Inactive' ? 'Inactive' : 'Active',
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  let roster = sharedRead(SHARED_KEYS.roster);
  if (!roster.length) {
    const legacy = loadJson(STORE_KEYS.legacyRoster, []);
    roster = Array.isArray(legacy) ? legacy : [];
  }
  roster = roster.filter(entry => entry && entry.studentId).map(normalizeRecord);

  if (!roster.length && !localStorage.getItem(STORE_KEYS.demoSeeded)) {
    roster = DEMO_ROSTER.map(entry => normalizeRecord({ ...entry }));
    localStorage.setItem(STORE_KEYS.demoSeeded, '1');
  }
  sharedWrite(SHARED_KEYS.roster, roster);

  let viewFilters = { search: '', cohort: 'all', term: 'all', status: 'all' };
  let toastTimerId = null;

  // Keep grades attached to the right student when an ID changes or a student is removed
  function reassignGrades(oldCode, newCode) {
    const moved = sharedRead(SHARED_KEYS.grades).map(g => (g.studentId === oldCode ? { ...g, studentId: newCode } : g));
    sharedWrite(SHARED_KEYS.grades, moved);
  }

  function dropGrades(studentCode) {
    sharedWrite(SHARED_KEYS.grades, sharedRead(SHARED_KEYS.grades).filter(g => g.studentId !== studentCode));
  }

  function recordAudit(action, learner) {
    const trail = loadJson(STORE_KEYS.audit, []);
    trail.unshift({ type: action, recordId: learner.id, at: new Date().toISOString() });
    saveJson(STORE_KEYS.audit, trail.slice(0, 50));
  }

  function commitRoster() {
    sharedWrite(SHARED_KEYS.roster, roster);
    paintEverything();
    refreshMatrix();
  }

  function applyViewFilters() {
    const needle = viewFilters.search.trim().toLowerCase();

    return roster.filter(learner => {
      const haystack = [learner.firstName, learner.lastName, learner.studentId, learner.email]
        .join(' ')
        .toLowerCase();

      return (
        (!needle || haystack.includes(needle)) &&
        (viewFilters.cohort === 'all' || learner.cohort === viewFilters.cohort) &&
        (viewFilters.term === 'all' || learner.semester === viewFilters.term) &&
        (viewFilters.status === 'all' || learner.status === viewFilters.status)
      );
    });
  }

  /* ===== 5. Painting the registry and overview ===== */
  function paintSummaryCards() {
    const activeCount = roster.filter(learner => learner.status === 'Active').length;
    const cohortTotal = new Set(roster.map(learner => learner.cohort).filter(Boolean)).size;

    const completeness = roster.length
      ? Math.round(
          (roster.reduce(
            (running, learner) =>
              running + COMPLETENESS_FIELDS.filter(key => learner[key]).length / COMPLETENESS_FIELDS.length,
            0
          ) / roster.length) * 100
        )
      : 0;

    ui.statTotal.textContent = roster.length;
    ui.statActive.textContent = activeCount;
    ui.statCohorts.textContent = cohortTotal;
    ui.statComplete.textContent = `${completeness}%`;
    ui.statActiveNote.textContent = prefs.currentSemester.replace(' · ', ' / ');
  }

  function paintLatestEntries() {
    const newest = [...roster]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 4);

    ui.latestList.innerHTML = newest.length
      ? newest.map(learner => `
          <div class="mini-row">
            <div class="person">
              <span class="person-avatar">${sanitizeText(monogram(learner))}</span>
              <div>
                <strong>${sanitizeText(learner.firstName)} ${sanitizeText(learner.lastName)}</strong>
                <small>${sanitizeText(learner.studentId)} · ${sanitizeText(orDash(learner.cohort))}</small>
              </div>
            </div>
            <span class="status-pill ${sanitizeText(learner.status.toLowerCase())}">${sanitizeText(learner.status)}</span>
          </div>`).join('')
      : '<div class="empty-state">No student records yet.</div>';
  }

  function paintCohortChart() {
    const tally = {};
    roster.filter(learner => learner.cohort).forEach(learner => {
      tally[learner.cohort] = (tally[learner.cohort] || 0) + 1;
    });

    const biggest = Math.max(...Object.values(tally), 1);

    ui.cohortChart.innerHTML =
      Object.entries(tally)
        .sort(([nameA], [nameB]) => cohortRank(nameA) - cohortRank(nameB))
        .map(([cohortName, headcount]) => `
          <div class="bar-row">
            <span>${sanitizeText(cohortName.replace('Grade ', 'Yr '))}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${(headcount / biggest) * 100}%"></div></div>
            <strong>${headcount}</strong>
          </div>`).join('') ||
      '<div class="empty-state">No cohorts to display.</div>';
  }

  function paintRegistryRows() {
    const visibleRows = applyViewFilters();
    ui.rowTally.textContent = `${visibleRows.length} record${visibleRows.length === 1 ? '' : 's'}`;

    ui.registryBody.innerHTML = visibleRows.length
      ? visibleRows.map(learner => `
          <tr>
            <td>
              <div class="table-person">
                <span class="person-avatar">${sanitizeText(monogram(learner))}</span>
                <div>
                  <strong>${sanitizeText(learner.firstName)} ${sanitizeText(learner.lastName)}</strong>
                  <small>${sanitizeText(learner.email)}</small>
                </div>
              </div>
            </td>
            <td><strong>${sanitizeText(learner.studentId)}</strong></td>
            <td>${sanitizeText(orDash(learner.cohort))}</td>
            <td>${sanitizeText(learner.semester)}</td>
            <td class="contact">${sanitizeText(learner.phone)}</td>
            <td><span class="status-pill ${sanitizeText(learner.status.toLowerCase())}">${sanitizeText(learner.status)}</span></td>
            <td>
              <div class="row-actions">
                <button type="button" class="row-action" data-action="view" data-id="${sanitizeText(learner.id)}" title="View">◉</button>
                <button type="button" class="row-action" data-action="edit" data-id="${sanitizeText(learner.id)}" title="Edit">✎</button>
                <button type="button" class="row-action" data-action="delete" data-id="${sanitizeText(learner.id)}" title="Delete">⌫</button>
              </div>
            </td>
          </tr>`).join('')
      : `<tr><td colspan="7">
           <div class="empty-state">No students match these filters.<br>
             <button type="button" class="text-button" id="emptyAddBtn">＋ Add the first record</button>
           </div>
         </td></tr>`;
  }

  function paintEverything() {
    paintSummaryCards();
    paintLatestEntries();
    paintCohortChart();
    paintRegistryRows();

    ui.brandName.textContent = prefs.schoolName;
    ui.prefSchoolName.value = prefs.schoolName;
    ui.prefPortalName.value = prefs.portalName;
    ui.prefSemester.value = prefs.currentSemester;
    ui.prefAdminEmail.value = prefs.adminEmail;
  }

  /* ===== 6. Student dialog and CRUD ===== */
  function clearFieldErrors() {
    FORM_FIELD_MAP.forEach(([fieldId]) => ui[fieldId].setCustomValidity(''));
  }

  function flashToast(message) {
    ui.toastBox.textContent = message;
    ui.toastBox.classList.add('show');
    clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => ui.toastBox.classList.remove('show'), 2600);
  }

  function openLearnerDialog(learner = null, viewOnly = false) {
    ui.learnerForm.reset();
    clearFieldErrors();

    // New records start with the current semester and an Active status
    const preset = learner || { semester: prefs.currentSemester, status: 'Active' };

    ui.learnerRecordId.value = learner ? learner.id : '';
    ui.dialogEyebrow.textContent = viewOnly ? 'READ ONLY VIEW' : learner ? 'EDIT RECORD' : 'NEW RECORD';
    ui.dialogHeading.textContent = viewOnly ? 'Student profile' : learner ? 'Edit student' : 'Add student';

    FORM_FIELD_MAP.forEach(([fieldId, recordKey]) => {
      ui[fieldId].value = preset[recordKey] ?? '';
      ui[fieldId].disabled = viewOnly;
    });

    syncBirthDateBounds(ui.learnerCohort.value);
    ui.dialogSaveBtn.hidden = viewOnly;
    ui.learnerDialog.showModal();
  }

  function collectFormValues() {
    const values = Object.fromEntries(
      FORM_FIELD_MAP.map(([fieldId, recordKey]) => [recordKey, tidy(ui[fieldId].value)])
    );
    values.studentId = values.studentId.toUpperCase();
    values.email = values.email.toLowerCase();
    values.name = `${values.firstName} ${values.lastName}`; // kept for the other modules
    values.contact = values.phone;                          // kept for the other modules
    return values;
  }

  function submitLearnerForm() {
    clearFieldErrors();

    const editingId = ui.learnerRecordId.value;
    const values = collectFormValues();

    // Extra guards that HTML attributes cannot express
    if (roster.some(r => r.studentId === values.studentId && r.id !== editingId)) {
      ui.learnerCode.setCustomValidity('That student ID is already registered.');
    }
    if (roster.some(r => r.email.toLowerCase() === values.email && r.id !== editingId)) {
      ui.learnerEmail.setCustomValidity('That email address is already registered.');
    }
    if (values.phone.replace(/\D/g, '').length < 7) {
      ui.learnerPhone.setCustomValidity('Enter at least 7 digits.');
    }

    const ageRange = COHORT_AGE_RANGES[values.cohort];
    if (ageRange && values.birthDate) {
      const age = calculateAge(values.birthDate);
      if (age === null || age < ageRange.min || age > ageRange.max) {
        ui.learnerBirthDate.setCustomValidity(
          `${values.cohort} students must be between ${ageRange.min} and ${ageRange.max} years old.`
        );
      }
    }

    if (!ui.learnerForm.reportValidity()) return;

    const entry = {
      id: editingId || `st-${Date.now()}`,
      ...values,
      updatedAt: new Date().toISOString()
    };

    if (editingId) {
      const previous = roster.find(r => r.id === editingId);
      if (previous && previous.studentId !== entry.studentId) reassignGrades(previous.studentId, entry.studentId);
      roster = roster.map(r => (r.id === editingId ? { ...r, ...entry } : r));
      recordAudit('updated', entry);
      flashToast('Student profile updated.');
    } else {
      roster.unshift(entry);
      recordAudit('created', entry);
      flashToast('Student added to registry.');
    }

    commitRoster();
    ui.learnerDialog.close();
  }

  function removeLearner(learnerId) {
    const target = roster.find(r => r.id === learnerId);
    if (!target) return;

    if (confirm(`Delete ${target.firstName} ${target.lastName} and their grades from the system?`)) {
      roster = roster.filter(r => r.id !== learnerId);
      dropGrades(target.studentId);
      recordAudit('deleted', target);
      commitRoster();
      flashToast('Student record deleted.');
    }
  }

  /* ===== 7. Academic matrix ===== */
  const displayName = s => s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || s.studentId;

  function fillStudentPicker() {
    if (!ui.gradestudentSelect) return;
    const keepChoice = ui.gradestudentSelect.value;
    ui.gradestudentSelect.innerHTML = '<option value="">Select a student</option>';

    roster.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.studentId;
      opt.textContent = `${displayName(s)} (${s.studentId})`;
      ui.gradestudentSelect.appendChild(opt);
    });

    ui.gradestudentSelect.value = keepChoice;
  }

  function fillSubjectPicker() {
    if (!ui.subjectSelect) return;
    ui.subjectSelect.innerHTML = '<option value="">Select a subject</option>';

    subjectList.forEach(subjectName => {
      const opt = document.createElement('option');
      opt.value = subjectName;
      opt.textContent = subjectName;
      ui.subjectSelect.appendChild(opt);
    });
  }

  function findScore(grades, studentCode, subjectName) {
    const match = grades.find(g => g.studentId === studentCode && g.subject === subjectName);
    return match ? match.score : null;
  }

  function storeScore(studentCode, subjectName, score) {
    const grades = sharedRead(SHARED_KEYS.grades);
    const existing = grades.find(g => g.studentId === studentCode && g.subject === subjectName);

    if (existing) existing.score = score;
    else grades.push({ studentId: studentCode, subject: subjectName, score });

    sharedWrite(SHARED_KEYS.grades, grades);
  }

  function clearScore(studentCode, subjectName) {
    sharedWrite(
      SHARED_KEYS.grades,
      sharedRead(SHARED_KEYS.grades).filter(g => !(g.studentId === studentCode && g.subject === subjectName))
    );
  }

  function paintMatrix() {
    if (!ui.gradeHead || !ui.gradeRows) return;
    const grades = sharedRead(SHARED_KEYS.grades);

    const headRow = document.createElement('tr');
    ['Student', ...subjectList].forEach(label => {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    ui.gradeHead.replaceChildren(headRow);

    if (!roster.length) {
      const emptyRow = document.createElement('tr');
      const emptyCell = document.createElement('td');
      emptyCell.colSpan = subjectList.length + 1;
      emptyCell.className = 'empty-state';
      emptyCell.textContent = 'No students yet. Add one in the Student Registry first.';
      emptyRow.appendChild(emptyCell);
      ui.gradeRows.replaceChildren(emptyRow);
      return;
    }

    const bodyRows = roster.map(person => {
      const row = document.createElement('tr');

      const nameCell = document.createElement('td');
      nameCell.textContent = displayName(person);
      row.appendChild(nameCell);

      subjectList.forEach(subjectName => {
        const cell = document.createElement('td');
        const score = findScore(grades, person.studentId, subjectName);

        if (score === null) {
          cell.textContent = '-';
        } else {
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

      return row;
    });

    ui.gradeRows.replaceChildren(...bodyRows);
  }

  function refreshMatrix() {
    fillStudentPicker();
    paintMatrix();
  }

  /* ===== 8. Event listeners ===== */
  document.getElementById('quickAddBtn')?.addEventListener('click', () => {
    switchPanel('registry');
    openLearnerDialog();
  });
  document.getElementById('registryAddBtn')?.addEventListener('click', () => openLearnerDialog());

  // Student dialog
  ui.dialogSaveBtn.addEventListener('click', submitLearnerForm);
  ui.learnerForm.addEventListener('submit', evt => {
    evt.preventDefault(); // Enter inside a field saves instead of closing the dialog
    submitLearnerForm();
  });
  ui.learnerForm.addEventListener('input', evt => evt.target.setCustomValidity(''));
  ui.learnerCohort.addEventListener('change', () => {
    ui.learnerBirthDate.setCustomValidity('');
    syncBirthDateBounds(ui.learnerCohort.value);
  });
  document.getElementById('dialogCloseBtn')?.addEventListener('click', () => ui.learnerDialog.close());
  document.getElementById('dialogCancelBtn')?.addEventListener('click', () => ui.learnerDialog.close());
  ui.learnerDialog.addEventListener('close', () =>
    FORM_FIELD_MAP.forEach(([fieldId]) => (ui[fieldId].disabled = false))
  );

  // Registry table: view / edit / delete / empty-state add
  ui.registryBody.addEventListener('click', evt => {
    if (evt.target.id === 'emptyAddBtn') {
      openLearnerDialog();
      return;
    }

    const actionBtn = evt.target.closest('[data-action]');
    if (!actionBtn) return;

    const learner = roster.find(r => r.id === actionBtn.dataset.id);
    if (!learner) return;

    if (actionBtn.dataset.action === 'delete') removeLearner(learner.id);
    else openLearnerDialog(learner, actionBtn.dataset.action === 'view');
  });

  // Registry filters
  ui.registrySearch.addEventListener('input', evt => {
    viewFilters.search = evt.target.value;
    paintRegistryRows();
  });
  ui.cohortSelect.addEventListener('change', evt => {
    viewFilters.cohort = evt.target.value;
    paintRegistryRows();
  });
  ui.termSelect.addEventListener('change', evt => {
    viewFilters.term = evt.target.value;
    paintRegistryRows();
  });
  ui.statusSelect.addEventListener('change', evt => {
    viewFilters.status = evt.target.value;
    paintRegistryRows();
  });
  document.getElementById('filtersResetBtn')?.addEventListener('click', () => {
    viewFilters = { search: '', cohort: 'all', term: 'all', status: 'all' };
    ui.registrySearch.value = '';
    ui.cohortSelect.value = 'all';
    ui.termSelect.value = 'all';
    ui.statusSelect.value = 'all';
    paintRegistryRows();
  });

  // Academic matrix
  if (ui.gradeForm) {
    ui.gradeForm.addEventListener('submit', evt => {
      evt.preventDefault();

      const score = Number(ui.gScore.value);
      if (!ui.gradestudentSelect.value || !ui.subjectSelect.value || !Number.isFinite(score)) return;

      storeScore(ui.gradestudentSelect.value, ui.subjectSelect.value, score);
      ui.gScore.value = '';
      paintMatrix();
    });

    ui.gradeRows.addEventListener('click', evt => {
      const removeBtn = evt.target.closest('button[data-student]');
      if (!removeBtn) return;

      clearScore(removeBtn.dataset.student, removeBtn.dataset.subject);
      paintMatrix();
    });
  }

  // Portal setup
  ui.prefsForm.addEventListener('submit', evt => {
    evt.preventDefault();
    if (!ui.prefsForm.reportValidity()) return;

    prefs = {
      schoolName: tidy(ui.prefSchoolName.value),
      portalName: tidy(ui.prefPortalName.value),
      currentSemester: ui.prefSemester.value,
      adminEmail: tidy(ui.prefAdminEmail.value)
    };

    saveJson(STORE_KEYS.prefs, prefs);
    paintEverything();
    ui.prefsNote.textContent = 'Master data saved locally.';
    flashToast('Portal master data saved.');
  });

  // Restore demo data
  document.getElementById('demoResetBtn')?.addEventListener('click', () => {
    if (confirm('Replace ALL student records with the five demo records?')) {
      roster = DEMO_ROSTER.map(entry => normalizeRecord({ ...entry }));
      prefs = { ...FACTORY_PREFS };
      saveJson(STORE_KEYS.prefs, prefs);
      commitRoster();
      flashToast('Demo data restored.');
    }
  });

  /* ===== 9. Start-up ===== */
  try {
    fillSelect(ui.cohortSelect, COHORT_CHOICES, '<option value="all">All cohorts</option>');
    fillSelect(ui.termSelect, TERM_CHOICES, '<option value="all">All semesters</option>');
    fillSelect(ui.learnerCohort, COHORT_CHOICES, '<option value="" disabled selected>Select a cohort</option>');
    fillSelect(ui.learnerSemester, TERM_CHOICES);
    fillSelect(ui.prefSemester, TERM_CHOICES);
    fillSubjectPicker();

    paintEverything();
    refreshMatrix();
  } catch (err) {
    console.error('Start-up painting failed:', err);
  }

  switchPanel(location.hash.slice(1) || 'overview');
})();