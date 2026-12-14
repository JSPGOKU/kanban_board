# TaskFlow – Kanban Board

A browser-based Kanban board with a liquid-glass UI, built with HTML, CSS and JavaScript.

## Features
- Three columns: To Do, In Progress, Done, with live task counts
- Add tasks with a title and priority (empty titles are rejected)
- Move tasks left or right between columns
- Delete tasks (with a confirmation)
- Double-click a task title to edit it
- Tasks are saved in `localStorage`, so they survive a page refresh
- "Import sample tasks" fetches 5 todos from JSONPlaceholder (with loading and error messages)
- Live search box and priority filter (view-only, saved data is never changed)
- "Clear board" button with confirmation
- Colour-coded priority labels (Low / Medium / High)
- Glass-style UI with the Edu NSW ACT Cursive font
- Responsive: columns stack below 700px

## How it works
All data lives in a `tasks` array in `script.js`. Every action changes the array, saves it to
`localStorage` and calls `render()`, which rebuilds the board. One click listener on the board (event delegation)
handles the move and delete buttons through `data-action` and `data-id` attributes.

## Run it
Open `index.html` in your browser. No build step needed.

