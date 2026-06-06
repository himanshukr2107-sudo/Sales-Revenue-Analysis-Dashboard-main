# Sales & Revenue Analysis Dashboard

A premium, modern SaaS analytics dashboard built with React 19, TypeScript, Vite, Tailwind CSS, Flask, and PostgreSQL. This project features user registration, secure JWT authentication, reactive session management, database transaction seeding, inline CSV/Excel drag-and-drop upload, dynamic Month/Year aggregations, and dual Recharts data visualization.

---

## REQUIRED SOFTWARE

To run this project locally, ensure you have the following software installed:

* **VS Code** (Latest Version)  
  Official Code Editor. [Download VS Code](https://code.visualstudio.com/)
* **Node.js** (Recommended: v18.x or v20.x LTS)  
  JavaScript Runtime for the frontend application. [Download Node.js](https://nodejs.org/)
* **Python** (Recommended: v3.10 to v3.12)  
  Backend environment. [Download Python](https://www.python.org/downloads/)
* **PostgreSQL** (Recommended: v15 or v16)  
  Relational Database. [Download PostgreSQL](https://www.postgresql.org/download/)
* **Git** (Latest Version)  
  Version control system. [Download Git](https://git-scm.com/)

---

## REQUIRED VS CODE EXTENSIONS

Improve your development experience by installing these extensions in VS Code:

* **Python** (by Microsoft)  
  Enables syntax highlighting, debugging, code formatting, and code completion for Python code.
* **Pylance** (by Microsoft)  
  Fast, feature-rich language support for Python, featuring type checking, auto-imports, and code analysis.
* **ESLint** (by Microsoft)  
  Integrates ESLint statically into your workspace to check your TypeScript and React frontend syntax issues.
* **Prettier - Code formatter** (by Prettier)  
  Enforces consistent code formatting rules across all frontend files.
* **Tailwind CSS IntelliSense** (by Tailwind Labs)  
  Provides autocompletion, class previews, and CSS linting for styling utility classes.
* **Thunder Client** (by Thunder Client)  
  A lightweight REST API client to test HTTP authentication and data endpoints directly within VS Code.
* **GitLens** (by GitKraken)  
  Allows visualizing git blame, history, and branch differences to track codebase revisions.
* **PostgreSQL** (by Chris Kolkman)  
  Inspect tables, schemas, and run raw SQL queries directly inside VS Code.
* **Error Lens** (by Alexander)  
  Displays compile-time errors and warnings inline, ensuring you spot syntax errors instantly.
* **Material Icon Theme** (by Philipp Kief)  
  Adds descriptive file and folder icons, making project directory structure easy to browse.

---

## PROJECT SETUP GUIDE

Follow these steps to set up and run the project locally on your machine.

### Step 1: Install Required Software
Install Node.js, Python, PostgreSQL, Git, and VS Code from the links above.

### Step 2: Clone Repository
Clone the repository using your terminal:
```bash
git clone <repository-url>
cd "Sales & Revenue Analysis Dashboard"
```

### Step 3: Open Project in VS Code
Open the project folder inside your editor:
```bash
code .
```

### Step 4: Install Frontend Dependencies
Run this command in the root folder of the project to install all React/TypeScript packages:
```bash
npm install
```

### Step 5: Install Backend Dependencies
Run the following command in your terminal to install the Flask requirements:
```bash
pip install -r requirements.txt
```
*(Tip: On Windows, if you encounter wheel compilation issues, run `pip install --only-binary=:all: -r requirements.txt`)*

### Step 6: Install PostgreSQL
Run the PostgreSQL installer. Make sure to remember the password you configured for the default `postgres` user.

### Step 7: Create Database
Connect to PostgreSQL using psql (or pgAdmin) and execute the SQL command to create your database:
```sql
CREATE DATABASE sales_dashboard;
```

### Step 8: Configure Environment Variables
Create a file named `.env` in the root directory. Copy the exact environment configuration below and replace the `PASSWORD` section with your actual PostgreSQL password:

```env
VITE_API_URL=http://localhost:5000
SECRET_KEY=your-secret-key
JWT_SECRET=your-jwt-secret
DATABASE_URL=postgresql+psycopg://postgres:PASSWORD@localhost:5432/sales_dashboard
UPLOAD_FOLDER=backend/uploads
FRONTEND_ORIGIN=http://localhost:5173
```

Also, create a file named `.env` inside the `backend/` folder and insert the following values:
```env
FLASK_ENV=development
SECRET_KEY=your-secret-key
JWT_SECRET=your-jwt-secret
DATABASE_URL=postgresql+psycopg://postgres:PASSWORD@localhost:5432/sales_dashboard
UPLOAD_FOLDER=uploads
FRONTEND_ORIGIN=http://localhost:5173
```

### Step 9: Initialize Database
Run the startup script to create the necessary tables (`users`, `sales`, `uploads`) and seed the initial demo data:
```bash
python backend/init_db.py
```
Upon success, you will see logs verifying database connectivity and creating the tables.

### Step 10: Start Backend
Start the backend API server:
```bash
python app.py
```
The Flask backend runs at `http://localhost:5000`.

### Step 11: Start Frontend
Open a new terminal session in VS Code and start the Vite dev server:
```bash
npm run dev
```
The React frontend starts at `http://localhost:5173`.

### Step 12: Verify Application
Open your browser at `http://localhost:5173` and verify the following:
1. **Register**: Go to `/register` and create a new account.
2. **Login**: Go to `/login` and sign in using your credentials or the demo account (set `DEMO_USER_PASSWORD` in `.env`):
   * **Email**: `demo@example.com`
   * **Password**: value of `DEMO_USER_PASSWORD` in your `.env`
3. **CSV Upload**: Drag-and-drop the sample data file `sample_sales_120.csv` directly into the upload area.
4. **Dashboard**: Verify KPIs update immediately and display data on the Revenue Chart, Revenue vs Profit Chart, Category Chart, and Data Table. Select years and months in the dropdowns to test dynamic aggregation.

---

## DATABASE CONNECTION GUIDE

The application uses SQLAlchemy to connect to the database. The database configuration is specified via the `DATABASE_URL` parameter:

```env
DATABASE_URL=postgresql+psycopg://username:password@host:port/database_name
```

### Configuration Breakdown
* **`postgresql+psycopg`**: The PostgreSQL dialect and connector driver.
* **`username`**: The PostgreSQL database user (e.g., `postgres`).
* **`password`**: The password set during installation. Special characters (like `@`, `:`, `/`) MUST be URL-encoded (e.g., replace `@` with `%40`, `:` with `%3A`).
* **`host`**: The host address (use `localhost` or `127.0.0.1` for local setup).
* **`port`**: The port number (default PostgreSQL port is `5432`).
* **`database_name`**: The target SQL database (use `sales_dashboard`).

### Modifying Database Credentials
1. Edit the `DATABASE_URL` line inside the root `.env` and `backend/.env` files.
2. If your password contains `@` or `#`, encode them correctly. Example: If password is `MyPassword@123`, use `MyPassword%40123`.
3. Restart the backend server so the changes take effect.

---

## PROJECT STRUCTURE EXPLANATION

```text
├── backend/                  # Python Flask Application
│   ├── app.py                # Main backend routes and database schemas
│   ├── init_db.py            # Database tables and sample seeder script
│   ├── requirements.txt      # Backend Python dependencies
│   └── uploads/              # Storage directory for server-side uploaded CSV/XLSX logs
├── docs/                     # Project technical specifications and setup guides
├── scripts/                  # Seed scripts and mock data generators
├── src/                      # Frontend React application source code
│   ├── components/           # Reusable UI layouts and skeletons
│   ├── lib/                  # Auth utilities, axios api clients, and hooks
│   ├── pages/                # Views (Dashboard, Login, Register)
│   ├── main.tsx              # App bootstrap file
│   └── styles.css            # Stylesheets with Tailwind integration
├── package.json              # NPM scripts and frontend dependencies
├── tailwind.config.js        # Design framework layout overrides
└── tsconfig.json             # TypeScript rules definition
```

---

## TROUBLESHOOTING GUIDE

### PostgreSQL connection failed
* **Issue**: The backend server fails to start, displaying `OperationalError` or `Database connection failed`.
* **Fix**: Ensure the PostgreSQL service is running. On Windows, open Task Manager, go to the Services tab, search for `postgresql`, and start it. Verify that the credentials in `.env` and `backend/.env` match your database password.

### npm install failed
* **Issue**: Node modules fail to download due to dependency conflicts.
* **Fix**: Run `npm install --legacy-peer-deps` or clear your package lock cache by running `npm cache clean --force` and try again.

### Python dependency failed
* **Issue**: Failure compiling native packages like `psycopg`.
* **Fix**: Use pre-compiled binaries by running:
  ```bash
  pip install --only-binary=:all: -r requirements.txt
  ```

### JWT issues / Login issues
* **Issue**: Unable to sign in, or requests return `401 Unauthorized` immediately after login.
* **Fix**: Check that `JWT_SECRET` is defined identically in both root `.env` and `backend/.env`. If the token is invalid, log out to trigger the state flush, refresh the page, and login again.

### CSV upload issues
* **Issue**: CSV Upload yields an error message or fails processing.
* **Fix**: Verify the CSV columns match the database expectations exactly (must include: `date`, `product`, `category`, `quantity`, `revenue`, `profit` in lowercase). Ensure dates follow the `YYYY-MM-DD` format.

### Port already in use
* **Issue**: Port 5000 (backend) or 5173 (frontend) is already taken.
* **Fix**: Kill the process running on that port. In Windows PowerShell, find the process ID:
  ```powershell
  Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process -Force
  ```

### Database table missing
* **Issue**: SQL errors stating a table does not exist.
* **Fix**: Re-run the database initializer to re-generate the missing tables:
  ```bash
  python backend/init_db.py
  ```

---

## GITHUB DEPLOYMENT & GITIGNORE RULES

To keep the repository clean and secure, do not commit user state, API keys, or large generated binaries.

### Files that should NOT be committed:
* `.env` / `backend/.env` (Contains raw PostgreSQL user credentials and private keys)
* `node_modules/` (Heavy project library folder; run `npm install` instead)
* `dist/` (Frontend build artifacts)
* `__pycache__/` / `*.pyc` (Python compile cache files)
* `.tsbuildinfo` (TypeScript cache logs)
* `backend/uploads/*` (User-specific data uploads)
* `*.log` (Local debug and crash logs)

### Files that MUST be committed:
* `.env.example` (Public guide showing placeholder environment variables)
* `package.json` / `package-lock.json` (Vite, React, and package dependencies)
* `requirements.txt` (Required Flask packages list)
* `README.md` (Setup documentation)

### Standard `.gitignore` Configuration
The project root `.gitignore` excludes secrets, dependencies, build artifacts, uploads, logs, and cache files. Key entries:

```text
node_modules/
dist/
.env
.env.local
backend/.env
uploads/
backend/uploads/
__pycache__/
.venv/
*.pyc
*.log
*.tsbuildinfo
.vite/
```

Safe template files (`.env.example`, `.env.production.example`, `backend/.env.example`) remain committed as placeholders only.

---

## PRODUCTION DEPLOYMENT GUIDE

Deploy the application to cloud hosting platforms following these directions.

### Frontend: Vercel
1. Install the Vercel CLI: `npm install -g vercel`.
2. Run `vercel login` to authenticate.
3. Run `vercel` from the root directory to initiate deployment.
4. During configuration, set the root environment variables matching your production API URLs:
   * `VITE_API_URL` -> URL of your deployed Render backend.
5. Set build settings on the dashboard to build using `npm run build` and publish the `dist/` folder.

### Backend: Render
1. Create a Web Service on Render and hook it to your GitHub Repository.
2. In the Environment settings tab, add the environment variables:
   * `DATABASE_URL` -> Target PostgreSQL Connection String.
   * `JWT_SECRET` -> Private security key.
   * `SECRET_KEY` -> Flask session key.
   * `FRONTEND_ORIGIN` -> Deployed Vercel URL.
3. Configure settings to execute:
   * **Build Command**: `pip install -r requirements.txt`
   * **Start Command**: `gunicorn app:app` (ensure `gunicorn` is installed or run `python app.py`).

### Database: Cloud SQL / Supabase
1. Provision a PostgreSQL instance (e.g. Supabase, Render PostgreSQL, or AWS RDS).
2. Retrieve the database Connection String.
3. Set the `DATABASE_URL` environment variable on Render to point to the remote PostgreSQL database instance. The startup script will configure the tables on start.
