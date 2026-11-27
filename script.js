/*
  School: University of Technology Jamaica
  Course: CIT2011 - Web Programming | Group Project (Student 1: UI/UX & Core Master Layout Architect)
  Group Members:
    1. Junior Hutchinson (ID: 2000375) - Student 1 (Lab: Thursday 6:00PM)
    2. Shevonne Dixon (ID: 2304771) - Student 2 (Lab: Thursday 6:00PM)
    3. Candeece Garrick (ID: 2409063) - Student 3 (Lab: Thursday 6:00PM)
    4. James Kerr (ID: 2304758) - Student 4 (Lab: Thursday 6:00PM)
    5. Toni-Ann Taylor (ID: 190110) - Student 5 (Lab: Thursday 6:00PM)
*/
const SCHOOL = "Mona High School";

const SUBJECTS = [
  "Information Technology", "EDPM",
  "CSEC Mathematics", "Additional Mathematics",
  "English Language", "English Literature",
  "Chemistry", "Integrated Science", "Biology",
  "Social Studies", "Principles of Business", "Caribbean History"
];

const SEMESTERS = ["Semester 1 2026/27", "Semester 2 2026/27", "Semester Summer"];
const TUITION = 45000;

const byId = id => document.getElementById(id);
const value = id => byId(id).value.trim();

const getData = key => {
  const raw = localStorage.getItem(key);
  return raw === null ? [] : JSON.parse(raw);
};

const saveData = (key, data) => localStorage.setItem(key, JSON.stringify(data));

function guard(allowedRoles) {
  const role = sessionStorage.getItem("role");
  if (!allowedRoles.includes(role)) {
    window.location.href = "index.html"; // change to your login page
  }
}

const money = n => "J$" + n.toLocaleString();
const role = sessionStorage.getItem("role");

if (!localStorage.getItem("users")) {
  saveData("users", [
    { username: "admin1", password: "Password123", role: "Administrator", name: "System Admin" },
    { username: "teacher1", password: "Password123", role: "Teacher", name: "Ms. Marcia Campbell" },
    { username: "user1", password: "Password123", role: "General User", name: "John Doe" }
  ]);

  saveData("teachers", [
    { name: "Ms. Marcia Campbell", department: "Computing & Business", subject: "Information Technology, EDPM" },
    { name: "Mr. Devon Reid", department: "Mathematics", subject: "CSEC Mathematics, Additional Mathematics" },
    { name: "Mrs. Camille Brown-Clarke", department: "Languages", subject: "English Language, English Literature" },
    { name: "Mr. Andre Thompson", department: "Natural Sciences", subject: "Chemistry, Integrated Science, Biology" },
    { name: "Ms. Shanice Gordon", department: "Humanities", subject: "Social Studies, Principles of Business, Caribbean History" }
  ]);

  saveData("students", []);
}

const loginForm = byId("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const users = getData("users");
    const username = value("user");
    const password = byId("pass").value;
    let found = null;

    for (let i = 0; i < users.length; i++) {
      if (users[i].username === username && users[i].password === password) {
        found = users[i];
      }
    }

    const msg = byId("loginMsg");

    if (!found) {
      msg.style.color = "#b91c1c";
      msg.textContent = "Invalid username or password.";
      return;
    }

    sessionStorage.setItem("activeUser", JSON.stringify(found));
    sessionStorage.setItem("role", found.role);
    sessionStorage.setItem("user", found.username);

    const pages = {
      Administrator: "admin.html",
      Teacher: "teacher.html"
    };
    window.location.href = pages[found.role] || "financialreport.html";
  });
}

const contactForm = byId("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const out = byId("contactMsg");
    out.style.color = "#1b7a3d";
    out.textContent = "Thank you, " + value("senderName") + ". Your message has been sent.";
    contactForm.reset();
  });
}