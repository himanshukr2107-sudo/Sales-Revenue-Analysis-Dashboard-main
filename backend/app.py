from __future__ import annotations

import os
import logging
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from io import BytesIO
from pathlib import Path

import jwt
import pandas as pd
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
# Removed reportlab dependencies
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
load_dotenv(ROOT_DIR / ".env")
load_dotenv(BASE_DIR / ".env", override=False)
db = SQLAlchemy()
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("sales_dashboard")


def get_required_env(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise SystemExit(
            f"\nMissing required environment variable: {name}.\n"
            "Copy .env.example to .env (and backend/.env.example to backend/.env) and set your values.\n"
        )
    return value


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False)
    password_hash = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class Upload(db.Model):
    __tablename__ = "uploads"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    file_name = db.Column(db.String(255), nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class Sale(db.Model):
    __tablename__ = "sales"
    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.Date, nullable=False)
    product = db.Column(db.String(180), nullable=False)
    category = db.Column(db.String(180), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    revenue = db.Column(db.Numeric(14, 2), nullable=False)
    profit = db.Column(db.Numeric(14, 2), nullable=False)
    upload_id = db.Column(db.Integer, db.ForeignKey("uploads.id", ondelete="CASCADE"), nullable=False)


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["SECRET_KEY"] = get_required_env("SECRET_KEY")
    jwt_secret = get_required_env("JWT_SECRET")
    database_url = get_required_env("DATABASE_URL")
    if database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
    app.config["SQLALCHEMY_DATABASE_URI"] = database_url
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"connect_args": {"connect_timeout": 5}}
    app.config["UPLOAD_FOLDER"] = os.getenv("UPLOAD_FOLDER", "uploads")
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    cors_origins = {
        os.getenv("FRONTEND_ORIGIN", "http://localhost:5173"),
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    }
    CORS(app, origins=list(cors_origins), supports_credentials=True)
    db.init_app(app)

    with app.app_context():
        import time
        max_retries = 5
        connected = False
        for attempt in range(1, max_retries + 1):
            try:
                logger.info("Connecting to PostgreSQL database (attempt %d/%d)", attempt, max_retries)
                db.session.execute(text("SELECT 1"))
                logger.info("PostgreSQL connected successfully")
                connected = True
                break
            except OperationalError as exc:
                if attempt == max_retries:
                    logger.exception("Database connection failed after %d attempts", max_retries)
                    raise SystemExit(
                        "\nDatabase connection failed. Edit DATABASE_URL in the root .env file with your real PostgreSQL "
                        "username, password, host, port, and database name. Example: "
                        "postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/sales_dashboard\n"
                    ) from exc
                logger.warning("PostgreSQL connection failed, retrying in 2 seconds...")
                time.sleep(2)
        
        try:
            logger.info("Creating database tables if missing")
            db.create_all()
            tables = inspect(db.engine).get_table_names()
            logger.info("Tables available in database: %s", ", ".join(sorted(tables)))
            for required_table in ["users", "sales", "uploads"]:
                if required_table not in tables:
                    raise RuntimeError(f"Required table '{required_table}' was not created")
            seed_database()
            logger.info("Startup validation complete: PostgreSQL connected, tables verified/created, authentication routes loaded")
        except SQLAlchemyError as exc:
            logger.exception("SQLAlchemy startup error")
            raise SystemExit(f"\nDatabase startup failed: {exc}\n") from exc

    @app.get("/health")
    def health():
        return jsonify({"status": "ok"})

    def token_for(user: User) -> str:
        payload = {"sub": str(user.id), "email": user.email, "exp": datetime.now(timezone.utc) + timedelta(days=7)}
        return jwt.encode(payload, jwt_secret, algorithm="HS256")

    def require_auth(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            header = request.headers.get("Authorization", "")
            if not header.startswith("Bearer "):
                return jsonify({"error": "Missing token"}), 401
            try:
                payload = jwt.decode(header.removeprefix("Bearer "), jwt_secret, algorithms=["HS256"])
                user = db.session.get(User, int(payload["sub"]))
            except Exception:
                return jsonify({"error": "Invalid token"}), 401
            if not user:
                return jsonify({"error": "User not found"}), 401
            return fn(user, *args, **kwargs)
        return wrapper

    @app.post("/auth/register")
    def register():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email", "")).strip().lower()
        name = str(data.get("name", "")).strip()
        password = str(data.get("password", ""))
        logger.info("Registration attempt for email=%s", email or "<missing>")
        if not email or not password or not name:
            logger.warning("Registration rejected because required fields are missing")
            return jsonify({"error": "Name, email and password are required"}), 400
        if len(password) < 8:
            logger.warning("Registration rejected for email=%s because password is too short", email)
            return jsonify({"error": "Password must be at least 8 characters"}), 400
        if User.query.filter_by(email=email).first():
            logger.warning("Registration rejected because email already exists: %s", email)
            return jsonify({"error": "Email already registered"}), 409
        try:
            user = User(name=name, email=email, password_hash=generate_password_hash(password))
            db.session.add(user)
            db.session.commit()
            logger.info("Registration successful for user_id=%s email=%s", user.id, email)
            return jsonify({"token": token_for(user), "user": serialize_user(user)}), 201
        except IntegrityError:
            db.session.rollback()
            logger.exception("Duplicate email race during registration for email=%s", email)
            return jsonify({"error": "Email already registered"}), 409
        except SQLAlchemyError:
            db.session.rollback()
            logger.exception("SQL error during registration for email=%s", email)
            return jsonify({"error": "Could not create account. Please try again."}), 500

    @app.post("/auth/login")
    def login():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        logger.info("Login attempt for email=%s", email or "<missing>")
        try:
            user = User.query.filter_by(email=email).first()
        except SQLAlchemyError:
            logger.exception("SQL error while reading user during login for email=%s", email)
            return jsonify({"error": "Could not login. Please try again."}), 500
        if not user or not check_password_hash(user.password_hash, password):
            logger.warning("Login failed for email=%s", email)
            return jsonify({"error": "Invalid credentials"}), 401
        logger.info("Login successful for user_id=%s email=%s", user.id, email)
        return jsonify({"token": token_for(user), "user": serialize_user(user)})

    @app.get("/auth/me")
    @require_auth
    def me(user: User):
        return jsonify({"user": serialize_user(user)})

    @app.post("/upload")
    @require_auth
    def upload(user: User):
        file = request.files.get("file")
        if not file:
            return jsonify({"error": "No file supplied"}), 400
        ext = file.filename.rsplit(".", 1)[-1].lower()
        if ext not in {"csv", "xlsx"}:
            return jsonify({"error": "Only CSV and XLSX files are supported"}), 400
        filename = secure_filename(file.filename)
        path = os.path.join(app.config["UPLOAD_FOLDER"], f"{int(datetime.utcnow().timestamp())}_{filename}")
        file.save(path)
        
        try:
            df = pd.read_csv(path) if ext == "csv" else pd.read_excel(path)
        except Exception as exc:
            logger.exception("Failed to read file %s", filename)
            return jsonify({"error": f"Failed to read file: {str(exc)}"}), 400
            
        if df.empty:
            return jsonify({"error": "The uploaded file has no records"}), 400
            
        df.columns = [str(c).strip().lower() for c in df.columns]
        required = {"date", "product", "category", "quantity", "revenue", "profit"}
        if not required.issubset(df.columns):
            return jsonify({"error": f"Missing required columns: {sorted(required - set(df.columns))}"}), 400
            
        try:
            df = df[list(required)].dropna()
            df["date"] = pd.to_datetime(df["date"]).dt.date
            for col in ["quantity", "revenue", "profit"]:
                df[col] = pd.to_numeric(df[col], errors="coerce")
            df = df.dropna()
        except Exception as exc:
            logger.exception("Validation parsing failed for %s", filename)
            return jsonify({"error": f"Data validation failed: {str(exc)}"}), 400
            
        if df.empty:
            return jsonify({"error": "No valid data records found after cleaning (check date formats and numeric columns)"}), 400
            
        try:
            upload_row = Upload(user_id=user.id, file_name=filename)
            db.session.add(upload_row); db.session.flush()
            db.session.bulk_save_objects([
                Sale(date=r.date, product=str(r.product), category=str(r.category), quantity=int(r.quantity), revenue=float(r.revenue), profit=float(r.profit), upload_id=upload_row.id)
                for r in df.itertuples(index=False)
            ])
            db.session.commit()
            return jsonify({"rows": int(len(df)), "upload_id": upload_row.id})
        except Exception as exc:
            db.session.rollback()
            logger.exception("Database saving failed for upload %s", filename)
            return jsonify({"error": "Failed to save records to database"}), 500

    MONTH_MAP = {
        "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
        "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12
    }

    def filtered_sales(user: User):
        q = Sale.query.join(Upload, Sale.upload_id == Upload.id).filter(Upload.user_id == user.id)
        args = request.args
        if args.get("year"):
            try:
                year_val = int(args["year"])
                q = q.filter(db.extract("year", Sale.date) == year_val)
            except ValueError:
                raise ValueError("Year must be a valid number")
        if args.get("month"):
            month_str = args["month"].strip().lower()
            month_val = MONTH_MAP.get(month_str)
            if month_val is None:
                try:
                    month_val = int(month_str)
                except ValueError:
                    pass
            if month_val is not None and 1 <= month_val <= 12:
                q = q.filter(db.extract("month", Sale.date) == month_val)
            else:
                raise ValueError(f"Invalid month value: {args['month']}")
        if args.get("product"): q = q.filter(Sale.product.ilike(f"%{args['product']}%"))
        if args.get("category"): q = q.filter(Sale.category.ilike(f"%{args['category']}%"))
        if args.get("minRevenue"): q = q.filter(Sale.revenue >= parse_float_arg(args["minRevenue"], "minRevenue"))
        if args.get("maxRevenue"): q = q.filter(Sale.revenue <= parse_float_arg(args["maxRevenue"], "maxRevenue"))
        return q.order_by(Sale.date.asc()).all()

    @app.get("/dashboard/summary")
    @app.get("/dashboard/kpis")
    @app.get("/dashboard/revenue")
    @app.get("/dashboard/categories")
    @app.get("/dashboard/top-products")
    @require_auth
    def dashboard(user: User):
        try:
            years_query = db.session.query(db.extract("year", Sale.date)).join(Upload, Sale.upload_id == Upload.id).filter(Upload.user_id == user.id).distinct().all()
            months_query = db.session.query(db.extract("month", Sale.date)).join(Upload, Sale.upload_id == Upload.id).filter(Upload.user_id == user.id).distinct().all()
            available_years = sorted([int(y[0]) for y in years_query if y[0] is not None])
            available_months = sorted([int(m[0]) for m in months_query if m[0] is not None])
            
            rows = filtered_sales(user)
        except ValueError as exc:
            logger.warning("Invalid dashboard filter for user_id=%s: %s", user.id, exc)
            return jsonify({"error": str(exc)}), 400
            
        df = pd.DataFrame([{"id": s.id, "date": s.date, "product": s.product, "category": s.category, "quantity": s.quantity, "revenue": float(s.revenue), "profit": float(s.profit)} for s in rows])
        
        if df.empty:
            return jsonify({
                "kpis": {"orders": 0, "revenue": 0, "quantity": 0, "profit": 0, "growth": 0},
                "revenue": [],
                "profit": [],
                "revenueVsProfit": [],
                "categories": [],
                "topProducts": [],
                "monthly": [],
                "sales": [],
                "availableYears": available_years,
                "availableMonths": available_months
            })
            
        df["date"] = pd.to_datetime(df["date"])
        monthly = df.groupby(df["date"].dt.to_period("M"))["revenue"].sum().reset_index()
        growth = 0
        if len(monthly) >= 2 and monthly.iloc[-2]["revenue"]:
            growth = round(((monthly.iloc[-1]["revenue"] - monthly.iloc[-2]["revenue"]) / monthly.iloc[-2]["revenue"]) * 100, 2)
            
        rev_prof_df = df.groupby(df["date"].dt.date)[["revenue", "profit"]].sum().reset_index()
        rev_prof_df = rev_prof_df.sort_values("date")
        revenue_vs_profit = [
            {"date": str(r["date"]), "revenue": float(r["revenue"]), "profit": float(r["profit"])}
            for _, r in rev_prof_df.iterrows()
        ]
        
        return jsonify({
            "kpis": {"revenue": float(df.revenue.sum()), "quantity": int(df.quantity.sum()), "orders": int(len(df)), "profit": float(df.profit.sum()), "growth": float(growth)},
            "revenue": group(df, "date", "revenue"),
            "profit": group(df, "date", "profit"),
            "revenueVsProfit": revenue_vs_profit,
            "categories": group(df, "category", "revenue"),
            "topProducts": group(df, "product", "revenue", 8),
            "monthly": [{"month": str(r["date"]), "revenue": float(r["revenue"])} for _, r in monthly.iterrows()],
            "sales": [{**r, "date": str(r["date"].date())} for r in df.to_dict("records")],
            "availableYears": available_years,
            "availableMonths": available_months
        })

    return app


def seed_database() -> None:
    demo_password = os.getenv("DEMO_USER_PASSWORD", "").strip()
    if not demo_password:
        logger.info("DEMO_USER_PASSWORD not set; skipping demo user seed")
        return
    logger.info("Seeding demo user and sample sales data")
    demo = User.query.filter_by(email="demo@example.com").first()
    if not demo:
        demo = User(name="Demo User", email="demo@example.com", password_hash=generate_password_hash(demo_password))
        db.session.add(demo)
        db.session.flush()
    else:
        demo.name = "Demo User"
        demo.password_hash = generate_password_hash(demo_password)
    existing_sales = Sale.query.join(Upload, Sale.upload_id == Upload.id).filter(Upload.user_id == demo.id).first()
    if existing_sales:
        logger.info("Demo user already has seed sales data")
        db.session.commit()
        return
    upload = Upload(user_id=demo.id, file_name="seed_sales_data.csv")
    db.session.add(upload)
    db.session.flush()
    products = [
        ("MacBook Pro", "Electronics", 2400, 700),
        ("Noise Headphones", "Electronics", 300, 105),
        ("Standing Desk", "Furniture", 850, 260),
        ("Office Chair", "Furniture", 300, 95),
        ("Analytics Suite", "Software", 500, 350),
        ("CRM License", "Software", 450, 305),
        ("POS Terminal", "Hardware", 650, 180),
        ("Support Plan", "Services", 250, 160),
    ]
    rows: list[Sale] = []
    start = date(2025, 7, 1)
    for i in range(120):
        product, category, unit_revenue, unit_profit = products[i % len(products)]
        quantity = 2 + ((i * 7) % 29)
        month_boost = 1 + ((i // 20) * 0.035)
        rows.append(
            Sale(
                date=start + timedelta(days=i * 3),
                product=product,
                category=category,
                quantity=quantity,
                revenue=round(quantity * unit_revenue * month_boost, 2),
                profit=round(quantity * unit_profit * month_boost, 2),
                upload_id=upload.id,
            )
        )
    db.session.bulk_save_objects(rows)
    db.session.commit()
    logger.info("Seeded demo user and %s sales records", len(rows))


def serialize_user(user: User) -> dict[str, str | int]:
    return {"id": user.id, "name": user.name, "email": user.email}


def parse_date_arg(value: str, name: str) -> date:
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValueError(f"{name} must be YYYY-MM-DD") from exc


def parse_float_arg(value: str, name: str) -> float:
    try:
        return float(value)
    except ValueError as exc:
        raise ValueError(f"{name} must be a number") from exc


def group(df: pd.DataFrame, key: str, value: str, limit: int | None = None):
    grouped = df.groupby(key)[value].sum().sort_values(ascending=False if key != "date" else True).reset_index()
    if limit:
        grouped = grouped.head(limit)
    return [{key: str(r[key].date() if hasattr(r[key], "date") else r[key]), value: float(r[value])} for _, r in grouped.iterrows()]


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
