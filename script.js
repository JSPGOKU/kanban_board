//Constants
const STATUSES = ["todo", "doing", "done"];
const PRIORITIES = ["high", "medium", "low"];
const STORAGE_KEY = "taskflow.tasks";
const IMPORT_URL = "https://jsonplaceholder.typicode.com/todos?_limit=5";

//Storage
function isValidTask(t) {
  return (
    t &&
    typeof t === "object" &&
    typeof t.title === "string" &&
    STATUSES.includes(t.status) &&
    PRIORITIES.includes(t.priority)
  );
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];                                  
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidTask) : [];
  } catch (err) {
    console.warn("Could not read saved tasks:", err);     
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (err) {
    console.warn("Could not save tasks:", err);
  }
}

//Data
let tasks = loadTasks();
let searchQuery = "";        // view-only search string
let priorityFilter = "all";

//DOM references
const board = document.querySelector(".board");
const form = document.querySelector(".add-task-form");
const titleInput = form.querySelector(".task-input");
const prioritySelect = form.querySelector(".priority-select");
const searchInput = document.getElementById("search-input");
const filterSelect = document.getElementById("priority-filter");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const statusMsg = document.getElementById("status-msg");

//Status message
let statusTimer;
function showStatus(message, isError = false, autoHide = true) {
  clearTimeout(statusTimer);
  statusMsg.textContent = message;
  statusMsg.classList.toggle("status-error", isError);
  if (message && autoHide) {
    statusTimer = setTimeout(() => (statusMsg.textContent = ""), 5000);
  }
}

//Rendering
function createCard(task) {
  const card = document.createElement("article");
  card.className = "task-card glass";
  card.dataset.id = task.id;

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;            
  title.title = "Double-click to edit";

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priority = document.createElement("span");
  priority.className = `priority priority-${task.priority}`;
  priority.textContent = task.priority[0].toUpperCase() + task.priority.slice(1);

  const due = document.createElement("span");
  due.className = "due-date";
  due.textContent = task.dueDate ? `Due: ${task.dueDate}` : "No due date";

  meta.append(priority, due);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const index = STATUSES.indexOf(task.status);
  actions.append(
    createButton("left", task.id, "◀", "Move left", index === 0),
    createButton("right", task.id, "▶", "Move right", index === STATUSES.length - 1),
    createButton("delete", task.id, "🗑", "Delete task", false)
  );

  card.append(title, meta, actions);
  return card;
}

function createButton(action, id, label, ariaLabel, disabled) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `action-btn action-${action}`;
  btn.dataset.action = action;
  btn.dataset.id = id;
  btn.textContent = label;
  btn.setAttribute("aria-label", ariaLabel);
  btn.disabled = disabled;
  return btn;
}

function getVisibleTasks() {
  return tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery);
    const matchesPriority = priorityFilter === "all" || t.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });
}

function render() {
  const visible = getVisibleTasks();
  const filtering = searchQuery !== "" || priorityFilter !== "all";

  STATUSES.forEach((status) => {
    const column = board.querySelector(`.column[data-status="${status}"]`);
    const list = column.querySelector(".task-list");
    const columnTasks = visible.filter((t) => t.status === status);

    if (columnTasks.length) {
      list.replaceChildren(...columnTasks.map(createCard));
    } else {
      const empty = document.createElement("p");
      empty.className = "empty-msg";
      empty.textContent = filtering ? "No matching tasks" : "Nothing here yet";
      list.replaceChildren(empty);
    }
    // counts match the cards you can see
    column.querySelector(".task-count").textContent = `(${columnTasks.length})`;
  });
}

// save function: saves tasks to localStorage
function commit() {
  saveTasks();
  render();
}

//Actions
function addTask(title, priority) {
  tasks.push({ id: Date.now(), title, priority, dueDate: null, status: "todo" });
  commit();
}

function moveTask(id, direction) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newIndex = STATUSES.indexOf(task.status) + direction;
  if (newIndex < 0 || newIndex >= STATUSES.length) return;
  task.status = STATUSES[newIndex];
  commit();
}

function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  if (confirm(`Delete "${task.title}"?`)) {
    tasks = tasks.filter((t) => t.id !== id);
    commit();
  }
}

function clearBoard() {
  if (!tasks.length) {
    showStatus("The board is already empty.");
    return;
  }
  if (confirm("Remove ALL tasks from the board? This cannot be undone.")) {
    tasks = [];
    commit();
    showStatus("Board cleared.");
  }
}

//Import sample tasks
async function importSampleTasks() {
  const originalLabel = importBtn.textContent;
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showStatus("Importing...", false, false);

  try {
    const response = await fetch(IMPORT_URL);
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected response format");

    const imported = data.map((item, i) => ({
      id: Date.now() + i,                         
      title: String(item.title),
      priority: PRIORITIES[i % PRIORITIES.length],
      dueDate: null,
      status: item.completed ? "done" : "todo",
    }));

    tasks.push(...imported);
    commit();
    showStatus(`Imported ${imported.length} sample tasks.`);
  } catch (err) {
    console.error("Import failed:", err);
    showStatus("Couldn't import sample tasks. Check your internet connection and try again.", true);
  } finally {
    importBtn.disabled = false;
    importBtn.textContent = originalLabel;
  }
}

//Add-task form
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {                               
    titleInput.setCustomValidity("Please enter a task title.");
    titleInput.reportValidity();
    return;
  }

  addTask(title, prioritySelect.value);
  form.reset();
  prioritySelect.value = "medium";
  titleInput.focus();
});

titleInput.addEventListener("input", () => titleInput.setCustomValidity(""));

//Search, filter, import, clear
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value.trim().toLowerCase();
  render();
});

filterSelect.addEventListener("change", () => {
  priorityFilter = filterSelect.value;
  render();
});

importBtn.addEventListener("click", importSampleTasks);
clearBtn.addEventListener("click", clearBoard);


board.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const id = Number(btn.dataset.id);
  switch (btn.dataset.action) {
    case "left":   moveTask(id, -1); break;
    case "right":  moveTask(id, 1);  break;
    case "delete": deleteTask(id);   break;
  }
});

//Double-click a title to edit it
board.addEventListener("dblclick", (e) => {
  const titleEl = e.target.closest(".task-title");
  if (!titleEl) return;

  const id = Number(titleEl.closest(".task-card").dataset.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "edit-input";
  input.value = task.title;
  input.setAttribute("aria-label", "Edit task title");
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    const newTitle = input.value.trim();
    if (save && newTitle && newTitle !== task.title) {
      task.title = newTitle;
      commit();
    } else {
      render();
    }
  };

  input.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") finish(true);
    if (ev.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
});

//run
render();
