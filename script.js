// Data
const STATUSES = ["todo", "doing", "done"];

let tasks = [
  { id: 1, title: "Design login page",         priority: "high",   dueDate: null, status: "todo" },
  { id: 2, title: "Write project README",      priority: "low",    dueDate: null, status: "todo" },
  { id: 3, title: "Set up database schema",    priority: "medium", dueDate: null, status: "todo" },
  { id: 4, title: "Build Kanban board layout", priority: "high",   dueDate: null,  status: "doing" },
  { id: 5, title: "Create REST API routes",    priority: "medium", dueDate: null, status: "doing" },
  { id: 6, title: "Initialise Git repository", priority: "low",    dueDate: null,  status: "done" },
];

//  DOM references 
const board = document.querySelector(".board");
const form = document.querySelector(".add-task-form");
const titleInput = document.querySelector(".task-input");
const prioritySelect = document.querySelector(".priority-select");

// Rendering 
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
    createButton("delete", task.id, "🗑️", "Delete task", false)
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

function render() {
  STATUSES.forEach((status) => {
    const column = board.querySelector(`.column[data-status="${status}"]`);
    const list = column.querySelector(".task-list");
    const columnTasks = tasks.filter((t) => t.status === status);

    list.replaceChildren(...columnTasks.map(createCard));
    column.querySelector(".task-count").textContent = `(${columnTasks.length})`;
  });
}

//Actions (change data, then render)
function addTask(title, priority) {
  tasks.push({ id: Date.now(), title, priority, dueDate: null, status: "todo" });
  render();
}

function moveTask(id, direction) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newIndex = STATUSES.indexOf(task.status) + direction;
  if (newIndex < 0 || newIndex >= STATUSES.length) return;
  task.status = STATUSES[newIndex];
  render();
}

function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  if (confirm(`Delete "${task.title}"?`)) {
    tasks = tasks.filter((t) => t.id !== id);
    render();
  }
}

// Add-task form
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

// Event delegation: one click listener for the whole board 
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

// double-click a title to edit it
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
    if (save && newTitle) task.title = newTitle;
    render();
  };

  input.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") finish(true);
    if (ev.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
});


render();