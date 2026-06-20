const expressionEl = document.querySelector("#expression");
const resultEl = document.querySelector("#result");
const historyPanel = document.querySelector("#history-panel");
const historyList = document.querySelector("#history-list");
const emptyHistory = document.querySelector("#empty-history");

let expression = "";
let angleMode = "DEG";
let memory = Number(localStorage.getItem("pinkCalcMemory") || "0");
let history = JSON.parse(localStorage.getItem("pinkCalcHistory") || "[]");

const formatExpression = (value) =>
  value
    .replaceAll("*", "\u00d7")
    .replaceAll("/", "\u00f7")
    .replaceAll("pi", "\u03c0")
    .replaceAll("sqrt", "\u221a")
    .replaceAll("ln", "ln")
    .replaceAll("log", "log");

const toRadians = (value) => (angleMode === "DEG" ? (value * Math.PI) / 180 : value);

const sanitize = (value) => {
  const allowed = /^[0-9+\-*/().%^,\sA-Za-z]+$/;
  if (!allowed.test(value)) {
    throw new Error("Expressao invalida");
  }

  return value
    .replaceAll("\u03c0", "pi")
    .replace(/\bpi\b/g, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`)
    .replace(/\^/g, "**")
    .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)")
    .replace(/\bsqrt\(/g, "Math.sqrt(")
    .replace(/\blog\(/g, "Math.log10(")
    .replace(/\bln\(/g, "Math.log(")
    .replace(/\bsin\(/g, "sin(")
    .replace(/\bcos\(/g, "cos(")
    .replace(/\btan\(/g, "tan(");
};

const calculate = (value) => {
  const prepared = sanitize(value);
  const sin = (number) => Math.sin(toRadians(number));
  const cos = (number) => Math.cos(toRadians(number));
  const tan = (number) => Math.tan(toRadians(number));
  const answer = Function("sin", "cos", "tan", `"use strict"; return (${prepared})`)(sin, cos, tan);

  if (!Number.isFinite(answer)) {
    throw new Error("Resultado indefinido");
  }

  return Number.parseFloat(answer.toPrecision(12)).toString();
};

const updateDisplay = () => {
  expressionEl.textContent = expression ? formatExpression(expression) : "0";

  if (!expression) {
    resultEl.textContent = "0";
    return;
  }

  try {
    resultEl.textContent = calculate(expression);
  } catch {
    resultEl.textContent = "...";
  }
};

const renderHistory = () => {
  historyList.innerHTML = "";
  emptyHistory.hidden = history.length > 0;

  history.slice(0, 12).forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.innerHTML = `
      <div class="history-expression">${formatExpression(item.expression)}</div>
      <div class="history-result">${item.result}</div>
    `;
    li.addEventListener("click", () => {
      expression = item.result;
      updateDisplay();
    });
    historyList.append(li);
  });
};

const saveHistory = (item) => {
  history = [item, ...history].slice(0, 30);
  localStorage.setItem("pinkCalcHistory", JSON.stringify(history));
  renderHistory();
};

const appendToken = (token) => {
  expression += token;
  updateDisplay();
};

const solve = () => {
  if (!expression) return;

  try {
    const result = calculate(expression);
    saveHistory({ expression, result });
    expression = result;
    updateDisplay();
  } catch (error) {
    resultEl.textContent = error.message;
  }
};

document.querySelectorAll("[data-token]").forEach((button) => {
  button.addEventListener("click", () => appendToken(button.dataset.token));
});

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "clear") {
      expression = "";
      updateDisplay();
    }

    if (action === "delete") {
      expression = expression.slice(0, -1);
      updateDisplay();
    }

    if (action === "equals") {
      solve();
    }
  });
});

document.querySelectorAll("[data-angle]").forEach((button) => {
  button.addEventListener("click", () => {
    angleMode = button.dataset.angle;
    document.querySelectorAll("[data-angle]").forEach((mode) => mode.classList.remove("is-active"));
    button.classList.add("is-active");
    updateDisplay();
  });
});

document.querySelector("#memory-add").addEventListener("click", () => {
  memory += Number(resultEl.textContent) || 0;
  localStorage.setItem("pinkCalcMemory", memory.toString());
});

document.querySelector("#memory-subtract").addEventListener("click", () => {
  memory -= Number(resultEl.textContent) || 0;
  localStorage.setItem("pinkCalcMemory", memory.toString());
});

document.querySelector("#memory-recall").addEventListener("click", () => appendToken(memory.toString()));

document.querySelector("#memory-clear").addEventListener("click", () => {
  memory = 0;
  localStorage.setItem("pinkCalcMemory", "0");
});

document.querySelector("#clear-history").addEventListener("click", () => {
  history = [];
  localStorage.removeItem("pinkCalcHistory");
  renderHistory();
});

document.querySelector("#toggle-history").addEventListener("click", () => {
  historyPanel.classList.toggle("is-visible");
});

document.addEventListener("keydown", (event) => {
  const key = event.key;

  if (/^[0-9+\-*/().%^]$/.test(key)) {
    appendToken(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    solve();
  } else if (key === "Backspace") {
    expression = expression.slice(0, -1);
    updateDisplay();
  } else if (key === "Escape") {
    expression = "";
    updateDisplay();
  }
});

renderHistory();
updateDisplay();
