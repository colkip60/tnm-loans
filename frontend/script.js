const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}
const pages = [...document.querySelectorAll(".page")];
const menu = document.getElementById("mobileMenu");
const toast = document.getElementById("toast");
const state = {
  type: "Personal Loan",
  amount: 1350000,
  duration: "12 Months",
  purpose: "",
  firstName: "",
  lastName: "",
  email: "",
  employment: "Employed",
  income: 0
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}
function showPage(id) {
  pages.forEach(p => p.classList.toggle("active", p.id === id));
  menu.classList.remove("open");
  window.scrollTo({top: 0, behavior: "smooth"});
}
document.addEventListener("click", e => {
  const pageButton = e.target.closest("[data-page]");
  if (pageButton) { e.preventDefault(); showPage(pageButton.dataset.page); }
  const actionButton = e.target.closest("[data-action]");
  if (actionButton) showToast("Demo only: " + actionButton.dataset.action + " is not connected to a financial account.");
});
document.getElementById("menuButton").addEventListener("click", () => menu.classList.toggle("open"));
document.getElementById("backButton").addEventListener("click", () => {
  const active = document.querySelector(".page.active")?.id;
  const previous = {apply2:"apply1", apply3:"apply2", submitted:"apply3", login:"submitted", verify:"processing", result:"confirmed"};
  showPage(previous[active] || "home");
});

const amountRange = document.getElementById("loanAmount");
const tenureRange = document.getElementById("loanTenure");
const money = value => "MWK " + Number(value).toLocaleString("en-US");
function updateCalculator() {
  const amount = Number(amountRange.value), months = Number(tenureRange.value);
  const monthly = Math.round((amount * (1 + 0.05 * months / 12)) / months);
  document.getElementById("amountLabel").textContent = money(amount);
  document.getElementById("tenureLabel").textContent = months + " months";
  document.getElementById("monthlyLabel").textContent = money(monthly);
}
amountRange.addEventListener("input", updateCalculator);
tenureRange.addEventListener("input", updateCalculator);
updateCalculator();

document.getElementById("stepOne").addEventListener("submit", e => {
  e.preventDefault();
  state.type = document.getElementById("loanType").value;
  state.amount = Number(document.getElementById("requestedAmount").value);
  state.duration = document.getElementById("duration").value;
  state.purpose = document.getElementById("purpose").value.trim();
  document.getElementById("sumAmount").textContent = money(state.amount);
  document.getElementById("sumDuration").textContent = state.duration;
  document.getElementById("sumPurpose").textContent = state.purpose;
  showPage("apply2");
});
document.getElementById("stepTwo").addEventListener("submit", e => {
  e.preventDefault();
  state.firstName = document.getElementById("firstName").value.trim();
  state.lastName = document.getElementById("lastName").value.trim();
  state.email = document.getElementById("email").value.trim();
  document.getElementById("sumApplicant").textContent = state.firstName + " " + state.lastName;
  showPage("apply3");
});
document.getElementById("stepThree").addEventListener("submit", e => {
  e.preventDefault();
  state.employment = document.getElementById("employment").value;
  // Income and email are deliberately not transmitted. Use fictional names/details only.
  document.getElementById("sumEmployment").textContent = state.employment;

  const demoApplication = {
    kind: "tnm_loan_ui_demo",
    loanType: state.type,
    amount: state.amount,
    duration: state.duration,
    purpose: state.purpose,
    firstName: state.firstName,
    lastName: state.lastName,
    employment: state.employment
  };

  if (tg && typeof tg.sendData === "function") {
    tg.sendData(JSON.stringify(demoApplication));
    showToast("Demo application sent to the Telegram bot.");
  } else {
    showToast("Local demo only. Open this page from your Telegram bot to send the sample application.");
  }
  showPage("submitted");
});
document.getElementById("continueLogin").addEventListener("click", () => {
  showPage("processing");
  window.setTimeout(() => showPage("verify"), 1500);
});
document.getElementById("confirmDemo").addEventListener("click", () => {
  showPage("confirmed");
  window.setTimeout(() => {
    const months = parseInt(state.duration, 10) || 12;
    const monthly = Math.round((state.amount * (1 + .05 * months / 12)) / months);
    document.getElementById("finalAmount").textContent = money(state.amount);
    document.getElementById("finalApplicant").textContent = (state.firstName + " " + state.lastName).trim() || "Sample User";
    document.getElementById("finalMonthly").textContent = money(monthly);
    document.getElementById("finalDuration").textContent = state.duration;
    showPage("result");
  }, 1500);
});
