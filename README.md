# Ledger — Personal Expense Tracker

A full-stack personal finance tracker built with React, Node.js, Express, MongoDB, Recharts, and Tailwind CSS.

---

## Features
- Sign in with Google, or with email and password; each account sees only its own expenses
- Log, edit, and delete expenses
- Categorize expenses (Food, Travel, Housing, etc.)
- Filter by category and date range
- Interactive pie and bar charts (Recharts)
- MongoDB persistence
- Global state with React Context API

---

## Tech Stack

| Layer     | Technology                    |
|-----------|-------------------------------|
| Frontend  | React 18, Tailwind CSS, Recharts, Axios |
| Backend   | Node.js, Express.js           |
| Database  | MongoDB (Mongoose ODM)        |

---

## Prerequisites — Install These First

1. **Node.js** (v18 or newer)
   - Download from: https://nodejs.org → choose "LTS" version
   - Verify: open Terminal/Command Prompt and type `node -v`

2. **MongoDB Community Edition**
   - Download from: https://www.mongodb.com/try/download/community
   - Follow the installer for your OS
   - Verify: type `mongod --version` in terminal

---

## Project Structure

```
expense-tracker/
├── backend/
│   ├── middleware/
│   │   └── auth.js           ← Checks the login token
│   ├── models/
│   │   ├── Expense.js        ← Expense schema
│   │   └── User.js           ← User schema
│   ├── routes/
│   │   ├── auth.js           ← Register, login, current user
│   │   └── expenses.js       ← API routes (GET, POST, PUT, DELETE)
│   ├── scripts/
│   │   └── claimExpenses.js  ← Assigns old expenses to an account
│   ├── utils/
│   │   └── errors.js         ← Error responses
│   ├── .env.example          ← Template for .env
│   ├── .env                  ← Environment variables (DB connection)
│   ├── server.js             ← Express app entry point
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Charts.js         ← Pie + bar charts
    │   │   ├── ExpenseForm.js    ← Add/edit form
    │   │   ├── ExpenseList.js    ← List with edit/delete
    │   │   ├── Modal.js          ← Dialog window
    │   │   ├── GoogleButton.js   ← Sign in with Google
    │   │   ├── ErrorBanner.js    ← Error message with retry
    │   │   ├── FilterBar.js      ← Category + date filters
    │   │   └── Navbar.js         ← Top navigation
    │   ├── context/
    │   │   ├── AuthContext.js    ← Login state
    │   │   └── ExpenseContext.js ← React Context + useReducer
    │   ├── pages/
    │   │   ├── AuthPage.js       ← Log in / sign up
    │   │   ├── Dashboard.js      ← Stats + charts page
    │   │   ├── ExpensesPage.js   ← All expenses page
    │   │   └── AddExpensePage.js ← Add expense page
    │   ├── utils/
    │   │   ├── api.js            ← API client
    │   │   └── constants.js      ← Categories, colors, formatters
    │   ├── App.js
    │   ├── index.js
    │   └── index.css
    └── package.json
```

---

## Setup Instructions (Step by Step)

### Step 1 — Start MongoDB

**Mac:**
```bash
brew services start mongodb-community
```

**Windows:**
- Open "Services" (search in Start menu)
- Find "MongoDB" → right-click → Start
- OR open Command Prompt as Admin and run: `net start MongoDB`

**Linux:**
```bash
sudo systemctl start mongod
```

---

### Step 2 — Set Up the Backend

Open a terminal and run:

```bash
cd expense-tracker/backend
npm install
cp .env.example .env   # skip if you already have a .env
```

Edit `backend/.env`:

| Variable       | Required   | Description |
|----------------|------------|-------------|
| `MONGO_URI`    | Yes        | MongoDB connection string |
| `JWT_SECRET`   | Yes        | Signs login tokens; at least 32 characters |
| `PORT`         | No         | Defaults to 5001 |
| `FRONTEND_URL` | Production | Address of the deployed frontend, allowed by CORS |
| `GOOGLE_CLIENT_ID` | For Google sign-in | OAuth client ID (see below) |
| `TRUST_PROXY`  | Production | Set to `1` behind a single hosting proxy such as Render |

To generate a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then start the server:

```bash
npm run dev
```

You should see:
```
✅ Connected to MongoDB
✅ Server running on http://localhost:5001
```

> **Keep this terminal open.** The backend must stay running.

---

### Step 3 — Set Up the Frontend

Open a **second terminal** and run:

```bash
cd expense-tracker/frontend
npm install
npm start
```

Your browser will automatically open at:
```
http://localhost:3000
```

---

## Google Sign-In Setup

Google sign-in is optional. The button is hidden until you set it up.

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Go to **Google Auth Platform**. If asked, fill in the app name and contact email, and choose **External** as the audience.
3. Under **Clients**, create a client of type **Web application**.
4. Under **Authorized JavaScript origins**, add `http://localhost` and `http://localhost:3000`. Add your deployed frontend's address too. No redirect URI is needed.
5. Copy the client ID into both files:

```bash
# backend/.env
GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com

# frontend/.env.local
REACT_APP_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com
```

6. Restart both servers. The frontend reads its settings only when it starts (or builds).

The client secret isn't used.

If an account with the same Gmail or Google Workspace address already exists,
signing in with Google connects to it and keeps its expenses. Its password is
removed and earlier sessions end, because sign-up doesn't verify email addresses.
For other addresses, Google can't connect to an existing password account.

---

## Upgrading From the Version Without Login

Expenses created before login existed have no owner, so no account can see them.
To give them to your account:

1. Back up your database.
2. Start the app and create your account.
3. Run:

```bash
cd backend
npm run claim-expenses -- you@example.com
```

When deploying, set `JWT_SECRET` on the backend first, or it won't start.
You can delete `API_SECRET` and `REACT_APP_API_SECRET`; they're no longer used.

---

## API Endpoints

All `/api/expenses` routes need an `Authorization: Bearer <token>` header.
Tokens are returned by register, login and Google sign-in, and expire after 7 days.

| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| POST   | /api/auth/register              | Create an account        |
| POST   | /api/auth/login                 | Log in                   |
| POST   | /api/auth/google                | Sign in with Google      |
| GET    | /api/auth/me                    | Get the logged-in user   |
| GET    | /api/expenses                   | Get all expenses (with filters) |
| GET    | /api/expenses/:id               | Get single expense       |
| POST   | /api/expenses                   | Create new expense       |
| PUT    | /api/expenses/:id               | Update expense           |
| DELETE | /api/expenses/:id               | Delete expense           |
| GET    | /api/expenses/stats/summary     | Get totals by category (with filters) |

---

## How to Use

1. Create an account, or log in
2. Click **"Add Expense"** in the nav to log a new expense
3. View all entries on the **"Expenses"** tab — edit or delete them there (hover with a mouse)
4. Use the **filter bar** to narrow by category or date range
5. See charts and totals on the **"Dashboard"** tab

