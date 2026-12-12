# LabKit — Student Lab Equipment Borrowing

LabKit is a responsive, zero-dependency web application for browsing electronics/IoT lab equipment, submitting borrow requests, tracking request statuses, managing lab desk approvals and returns, and calculating overdue fines.

## Completed Features

- **Equipment Catalog (`Equipment`)**:
  - 13 pre-populated lab equipment items across 7 categories with total and available unit counts.
  - Real-time search by item name, category filter, and "Available only" toggle.
  - Items with 0 available units are marked **Out of Stock** and blocked from new requests.
- **Borrow Request (`Request`)**:
  - Validates student name, roll number, equipment item, quantity, borrow date, and return date.
  - Rejects empty/invalid entries and blocks Out of Stock items.
  - Enforces max **2 units** per item per request and never more than available stock.
  - Enforces borrow date not in the past and return date **0 to 7 days** after borrow date.
  - Enforces max **3 active requests** (`Pending` or `Approved`) per student and blocks duplicate active requests for the same item by the same student.
- **My Requests (`My Requests`)**:
  - Lists requests with Request ID, student details, item, quantity, dates, status (`Pending`, `Approved`, `Rejected`, `Returned`, `Cancelled`, plus `Overdue` indicator), and fine.
  - Roll number and status filters with quick student filter chips.
  - Allows cancellation **only** while status is `Pending`.
- **Lab Desk (`Lab Desk` — Staff View)**:
  - Open staff view (no login required) with status tabs (`All`, `Pending`, `Approved`, `Overdue`, `History`) and search.
  - Approve or reject `Pending` requests; approval reduces available stock and blocks approval if enough units are no longer available.
  - Mark `Approved` (including `Overdue`) requests as `Returned`, restoring available stock.
- **Overdue, Fines & Persistence**:
  - Marks `Approved` requests as **Overdue** when the current lab date is after the return date.
  - Calculates **Rs. 10/day** late fine and preserves the final fine on `Returned` records.
  - Includes a **Today's Date** simulator control in the header so evaluators can test overdue cases.
  - Persists all state in browser `localStorage` across page refreshes, with a **Reset Demo** action.
- **Optional Enhancements**:
  - **Dashboard** showing items issued, overdue requests watchlist, and most borrowed item.
  - **Export CSV** for full request history.
  - **Dark Mode** toggle persisted in `localStorage`.

## Project Structure

- `index.html` — Application shell and view templates
- `styles.css` — Responsive light/dark UI styling
- `logic.js` — Pure state, validation, stock, overdue, and CSV logic
- `app.js` — DOM rendering, events, and `localStorage` persistence
- `tests/logic.test.js` — Node.js unit test suite covering business rules

## Running Locally & Testing

Run the automated unit tests:

```bash
node --test tests/logic.test.js
```

Serve the app locally with any static server:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173`.

## Deployment

Because LabKit is pure static HTML/CSS/JS with no build step or backend, you can deploy the directory directly to **Vercel**, **Netlify** (or Netlify Drop), or **GitHub Pages**.

## Tools Used

- Built with Gemini in Antigravity IDE using vanilla HTML, CSS, and JavaScript.
