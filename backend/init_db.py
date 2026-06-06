from sqlalchemy import inspect, text

from app import app, db, seed_database

with app.app_context():
    print("Validating PostgreSQL connection...")
    db.session.execute(text("SELECT 1"))
    print("PostgreSQL connected.")
    print("Creating tables...")
    db.create_all()
    tables = inspect(db.engine).get_table_names()
    print(f"Tables created/verified: {', '.join(sorted(tables))}")
    if "users" not in tables:
        raise RuntimeError("users table was not created")
    seed_database()
    print("users table exists.")
    print("Demo user ready: demo@example.com (password from DEMO_USER_PASSWORD in .env)")
    print("Database initialization complete.")
