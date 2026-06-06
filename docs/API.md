# API Documentation

Base URL: `http://localhost:5000`

Authentication uses `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Backend health check |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login and receive JWT |
| POST | `/upload` | Upload CSV/XLSX sales file |
| GET | `/dashboard/summary` | KPIs, charts, table data, insights |
| GET | `/dashboard/kpis` | Dashboard summary alias |
| GET | `/dashboard/revenue` | Dashboard summary alias |
| GET | `/dashboard/categories` | Dashboard summary alias |
| GET | `/dashboard/top-products` | Dashboard summary alias |
| GET | `/reports/pdf` | Download PDF report |

Upload columns:

```text
date, product, category, quantity, revenue, profit
```

Optional dashboard query filters:

```text
start=2025-01-01
end=2025-12-31
product=MacBook
category=Electronics
minRevenue=1000
maxRevenue=50000
```
