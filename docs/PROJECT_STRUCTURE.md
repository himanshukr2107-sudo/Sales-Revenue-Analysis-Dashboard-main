# Project Structure

```text
.
├── app.py                         # Root Flask entry point: python app.py
├── backend/
│   ├── app.py                     # Flask API, models, auth, analytics
│   ├── init_db.py                 # Creates tables and seeds demo data
│   ├── requirements.txt           # Backend dependencies
│   └── schema.sql                 # PostgreSQL schema
├── docs/                          # Beginner setup and API documentation
├── scripts/
│   ├── create_database.ps1        # Windows PostgreSQL database helper
│   └── generate_sample_data.py    # Generates sample CSV/XLSX files
├── src/
│   ├── components/                # Layout, UI primitives, states
│   ├── lib/                       # Axios API, auth, utilities
│   └── pages/                     # Login, register, dashboard, upload, settings
├── sample_sales_120.csv           # Upload test file
├── sample_sales_120.xlsx          # Upload test file
├── package.json                   # Frontend automation
└── README.md                      # Windows setup guide
```
