# Kanban Offline

A private Kanban board that runs in your browser. Make lists, add cards, drag them from To do to Done, and keep several boards for work and home. Everything is saved on your device and works without internet.

**Live demo:** https://itsmefaijas.github.io/kanban-offline/

## Features

- Lists and cards with notes, five colour labels and a due date (overdue and due-today cards stand out)
- Drag and drop, or move cards with the keyboard: Alt + ← → between lists, Alt + ↑ ↓ to reorder
- Add, rename, reorder and delete lists (cards from a deleted list are kept)
- Quick add with shortcuts: `Call supplier #red @fri` sets the label and due date
- Checklists inside cards, with progress shown on the card
- Card limits per list (work-in-progress limits) with a warning, and fold lists you do not need
- Move a card to any list from its editor, or duplicate it
- Archive all finished cards and restore any of them later
- Undo (button or Ctrl+Z) for the last 30 changes
- Board templates: personal week, software sprint, content/reels, shop orders, hiring
- Filters: overdue, due today, due in 7 days, no date, or one label
- Copy a board as Markdown, download CSV, or print it
- Search across titles, notes and labels
- Several boards, each with its own lists
- Download a board as JSON and import it on another device (imports are checked and cleaned)

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
