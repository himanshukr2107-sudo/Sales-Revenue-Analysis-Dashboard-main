# Environment Variables

Create `.env` in the project root. Beginners can copy `.env.example`.

```env
VITE_API_URL=http://localhost:5000
SECRET_KEY=your-secret-key
JWT_SECRET=your-jwt-secret
DATABASE_URL=postgresql+psycopg://postgres:PASSWORD@localhost:5432/sales_dashboard
UPLOAD_FOLDER=backend/uploads
FRONTEND_ORIGIN=http://localhost:5173
DEMO_USER_PASSWORD=your-demo-password
```

Only `DATABASE_URL` normally needs editing on Windows.

- `VITE_API_URL`: frontend API URL.
- `SECRET_KEY`: Flask secret for sessions/config signing.
- `JWT_SECRET`: JWT signing secret.
- `DATABASE_URL`: PostgreSQL connection URL.
- `UPLOAD_FOLDER`: local folder for uploaded CSV/XLSX files.
- `FRONTEND_ORIGIN`: allowed browser origin for CORS.
- `DEMO_USER_PASSWORD`: optional password for the seeded `demo@example.com` account.
