const studentForm = document.querySelector("#student-form");
const studentNameInput = document.querySelector("#student-name");
const attendanceDateInput = document.querySelector("#attendance-date");
const rosterList = document.querySelector("#roster-list");
const attendanceList = document.querySelector("#attendance-list");
const reportList = document.querySelector("#report-list");
const installButton = document.querySelector("#install-button");
const STORAGE_KEY = "student-attendance-monitor-v1";
let installPrompt = null;
let data = loadData();

function todayLocal() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      students: Array.isArray(saved.students) ? saved.students : [],
      records: saved.records && typeof saved.records === "object" ? saved.records : {}
    };
  } catch {
    return { students: [], records: {} };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function recordFor(date = attendanceDateInput.value) {
  if (!data.records[date]) data.records[date] = {};
  return data.records[date];
}

function attendanceStats(studentId) {
  let present = 0;
  let marked = 0;
  for (const day of Object.values(data.records)) {
    const value = day[studentId];
    if (value === "present" || value === "absent") {
      marked += 1;
      if (value === "present") present += 1;
    }
  }
  return { present, marked, rate: marked ? Math.round((present / marked) * 100) : null };
}

function renderRoster() {
  rosterList.replaceChildren();
  document.querySelector("#roster-total").textContent = `${data.students.length} ${data.students.length === 1 ? "student" : "students"}`;
  if (data.students.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-roster";
    empty.textContent = "No students yet. Add names to start taking attendance.";
    rosterList.append(empty);
    return;
  }
  data.students.forEach((student) => {
    const row = document.createElement("div");
    row.className = "student-row";
    const name = document.createElement("span");
    name.className = "student-name";
    name.textContent = student.name;
    const remove = document.createElement("button");
    remove.className = "delete-student";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${student.name}`);
    remove.addEventListener("click", () => removeStudent(student.id));
    row.append(name, remove);
    rosterList.append(row);
  });
}

function renderAttendance() {
  attendanceList.replaceChildren();
  const record = recordFor();
  const present = Object.values(record).filter((status) => status === "present").length;
  const absent = Object.values(record).filter((status) => status === "absent").length;
  document.querySelector("#present-count").textContent = String(present);
  document.querySelector("#absent-count").textContent = String(absent);
  const marked = present + absent;
  document.querySelector("#class-rate").textContent = marked ? `${Math.round((present / marked) * 100)}%` : "—";

  if (data.students.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-attendance";
    empty.textContent = "Add students to begin today's roll call.";
    attendanceList.append(empty);
    return;
  }

  data.students.forEach((student) => {
    const row = document.createElement("div");
    row.className = "attendance-row";
    const name = document.createElement("span");
    name.className = "attendance-student";
    name.textContent = student.name;
    const actions = document.createElement("div");
    actions.className = "attendance-actions";
    for (const status of ["present", "absent"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `attendance-choice ${status}${record[student.id] === status ? " selected" : ""}`;
      button.textContent = status === "present" ? "Present" : "Absent";
      button.setAttribute("aria-pressed", String(record[student.id] === status));
      button.addEventListener("click", () => setAttendance(student.id, status));
      actions.append(button);
    }
    row.append(name, actions);
    attendanceList.append(row);
  });
}

function renderReport() {
  reportList.replaceChildren();
  if (data.students.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-report";
    empty.textContent = "Attendance percentages will appear after you add students and record attendance.";
    reportList.append(empty);
    return;
  }
  data.students.forEach((student) => {
    const stats = attendanceStats(student.id);
    const row = document.createElement("div");
    row.className = `report-row${stats.rate !== null && stats.rate < 75 ? " low-rate" : ""}`;
    const name = document.createElement("span");
    name.className = "report-name";
    name.textContent = student.name;
    const present = document.createElement("span");
    present.className = "report-metric";
    present.textContent = `${stats.present} present`;
    const days = document.createElement("span");
    days.className = "report-metric";
    days.textContent = `${stats.marked} days recorded`;
    const rateWrap = document.createElement("div");
    rateWrap.className = "rate-wrap";
    const bar = document.createElement("div");
    bar.className = "rate-bar";
    const fill = document.createElement("span");
    fill.style.width = `${stats.rate || 0}%`;
    bar.append(fill);
    const rate = document.createElement("span");
    rate.className = "rate-number";
    rate.textContent = stats.rate === null ? "—" : `${stats.rate}%`;
    rateWrap.append(bar, rate);
    row.append(name, present, days, rateWrap);
    reportList.append(row);
  });
}

function render() {
  document.querySelector("#student-count").textContent = String(data.students.length);
  renderRoster();
  renderAttendance();
  renderReport();
}

function addStudent(name) {
  const normalized = name.trim();
  if (!normalized) return;
  if (data.students.some((student) => student.name.toLocaleLowerCase() === normalized.toLocaleLowerCase())) {
    alert("That student is already on the roster.");
    return;
  }
  data.students.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name: normalized });
  saveData();
  render();
}

function removeStudent(id) {
  data.students = data.students.filter((student) => student.id !== id);
  for (const day of Object.values(data.records)) delete day[id];
  saveData();
  render();
}

function setAttendance(id, status) {
  recordFor()[id] = status;
  saveData();
  render();
}

studentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addStudent(studentNameInput.value);
  studentForm.reset();
  studentNameInput.focus();
});

attendanceDateInput.value = todayLocal();
attendanceDateInput.addEventListener("change", renderAttendance);
document.querySelector("#mark-all-present").addEventListener("click", () => {
  const record = recordFor();
  data.students.forEach((student) => { record[student.id] = "present"; });
  saveData();
  render();
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) {
    alert("To install, use your browser menu and choose Install app or Add to Home Screen.");
    return;
  }
  await installPrompt.prompt();
  installPrompt = null;
});
window.addEventListener("appinstalled", () => {
  installButton.textContent = "App installed";
  installButton.disabled = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => console.error("Offline support could not start:", error));
  });
}

render();
