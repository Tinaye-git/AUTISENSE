import logging
import os
import re
import secrets
import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request, session
from flask_cors import CORS
from flask_mail import Mail, Message
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash


BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(dotenv_path=BACKEND_DIR / ".env")

PUBLIC_FRONTEND_URL = os.getenv(
    "PUBLIC_FRONTEND_URL", "http://127.0.0.1:5500"
).rstrip("/")
API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:5000").rstrip("/")
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", str(BACKEND_DIR / "accounts.db")))
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
VERIFICATION_SALT = "autisense-email-verification-v1"
PASSWORD_RESET_SALT = "autisense-password-reset-v1"
VERIFICATION_MAX_AGE = 24 * 60 * 60
PASSWORD_RESET_MAX_AGE = 60 * 60
RATE_LIMIT_SECONDS = 60
FAMILY_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"

app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.getenv("SECRET_KEY", ""),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("SESSION_COOKIE_SECURE", "false").lower()
    in ("1", "true", "yes"),
    DEMO_RESET_ENABLED=os.getenv("ENABLE_DEMO_RESET", "false").lower()
    in ("1", "true", "yes"),
    MAIL_SERVER=os.getenv("MAIL_SERVER", "").strip(),
    MAIL_PORT=int(os.getenv("MAIL_PORT", "587").strip()),
    MAIL_USE_TLS=os.getenv("MAIL_USE_TLS", "true").lower() in ("1", "true", "yes"),
    MAIL_USE_SSL=os.getenv("MAIL_USE_SSL", "false").lower() in ("1", "true", "yes"),
    MAIL_USERNAME=os.getenv("MAIL_USERNAME", "").strip(),
    MAIL_PASSWORD="".join(os.getenv("MAIL_PASSWORD", "").split()),
    MAIL_DEFAULT_SENDER=(
        os.getenv("MAIL_DEFAULT_SENDER", "").strip()
        or os.getenv("MAIL_USERNAME", "").strip()
    ),
)

if not app.config["SECRET_KEY"]:
    raise RuntimeError("SECRET_KEY must be configured in app/backend/.env")

CORS(
    app,
    resources={r"/api/*": {"origins": [PUBLIC_FRONTEND_URL]}},
    supports_credentials=True,
)
mail = Mail(app)
serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])
_rate_limit_lock = threading.Lock()
_last_email_actions = {}


class EmailDeliveryError(Exception):
    pass


def email_configuration_issues():
    issues = [
        setting
        for setting, value in (
            ("MAIL_SERVER", app.config["MAIL_SERVER"]),
            ("MAIL_USERNAME", app.config["MAIL_USERNAME"]),
            ("MAIL_PASSWORD", app.config["MAIL_PASSWORD"]),
            ("MAIL_DEFAULT_SENDER", app.config["MAIL_DEFAULT_SENDER"]),
        )
        if not value
    ]
    if app.config["MAIL_PORT"] <= 0:
        issues.append("MAIL_PORT")
    if app.config["MAIL_USE_TLS"] and app.config["MAIL_USE_SSL"]:
        issues.append("MAIL_USE_TLS and MAIL_USE_SSL are both enabled")
    if app.config["MAIL_SERVER"].lower() == "smtp.gmail.com":
        if app.config["MAIL_PORT"] == 587 and not app.config["MAIL_USE_TLS"]:
            issues.append("MAIL_PORT 587 requires MAIL_USE_TLS=true")
        elif app.config["MAIL_PORT"] == 465 and not app.config["MAIL_USE_SSL"]:
            issues.append("MAIL_PORT 465 requires MAIL_USE_SSL=true")
        elif app.config["MAIL_PORT"] not in (587, 465):
            issues.append("Gmail requires MAIL_PORT 587 (STARTTLS) or 465 (SSL)")
        if app.config["MAIL_PORT"] == 587 and app.config["MAIL_USE_SSL"]:
            issues.append("Gmail port 587 must not use MAIL_USE_SSL")
        if app.config["MAIL_PORT"] == 465 and app.config["MAIL_USE_TLS"]:
            issues.append("Gmail port 465 must not use MAIL_USE_TLS")
    return issues


def print_email_setup():
    issues = email_configuration_issues()
    if issues:
        print(
            "Email: NOT configured, using the console fallback "
            f"(missing or invalid: {', '.join(issues)})",
            flush=True,
        )
        return
    print(
        "Email: configured "
        f"({app.config['MAIL_SERVER']}, {app.config['MAIL_PORT']}, "
        f"{app.config['MAIL_USERNAME']})",
        flush=True,
    )


def safe_email_error(error):
    message = str(error)
    secrets = (
        app.config["MAIL_PASSWORD"],
        os.getenv("SECRET_KEY", ""),
        app.config["SECRET_KEY"],
    )
    for secret in secrets:
        if secret:
            message = message.replace(secret, "[redacted]")
    return message.replace("\r", " ").replace("\n", " ")


class RedactTokenLogFilter(logging.Filter):
    def filter(self, record):
        message = record.getMessage()
        message = re.sub(r"/api/verify/[^?\s]+", "/api/verify/[redacted]", message)
        message = re.sub(r"[?&]token=[^&\s]+", "?token=[redacted]", message)
        record.msg = message
        record.args = ()
        return True


logging.getLogger("werkzeug").addFilter(RedactTokenLogFilter())


@contextmanager
def database():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_database():
    with database() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                relationship TEXT NOT NULL,
                language TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                family_code TEXT,
                verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
                created_at TEXT NOT NULL
            )
            """
        )
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(users)")
        }
        if "family_code" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN family_code TEXT")
        connection.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS users_family_code ON users(family_code)"
        )
        users_without_family_code = connection.execute(
            "SELECT id FROM users WHERE family_code IS NULL OR family_code = ''"
        ).fetchall()
        for user in users_without_family_code:
            connection.execute(
                "UPDATE users SET family_code = ? WHERE id = ?",
                (generate_family_code(connection), user["id"]),
            )
        connection.execute(
            "CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower ON users(lower(email))"
        )


def generate_family_code(connection):
    while True:
        code = "".join(secrets.choice(FAMILY_CODE_ALPHABET) for _ in range(6))
        existing = connection.execute(
            "SELECT 1 FROM users WHERE family_code = ?", (code,)
        ).fetchone()
        if existing is None:
            return code


def account_payload(user):
    return {
        "id": user["id"],
        "familyCode": user["family_code"],
        "name": user["name"],
        "relationship": user["relationship"],
        "language": user["language"],
        "email": user["email"],
        "verified": bool(user["verified"]),
    }


def json_body():
    body = request.get_json(silent=True)
    return body if isinstance(body, dict) else {}


def valid_email(value):
    return isinstance(value, str) and len(value) <= 254 and EMAIL_RE.fullmatch(value.strip())


def rate_limited(action, email):
    key = (action, email.strip().lower())
    now = time.monotonic()
    with _rate_limit_lock:
        previous = _last_email_actions.get(key)
        if previous is not None and now - previous < RATE_LIMIT_SECONDS:
            return True
        _last_email_actions[key] = now
        return False


def token_for(user_id, salt):
    return serializer.dumps({"user_id": user_id}, salt=salt)


def token_user_id(token, salt, max_age):
    payload = serializer.loads(token, salt=salt, max_age=max_age)
    user_id = payload.get("user_id") if isinstance(payload, dict) else None
    if not isinstance(user_id, int):
        raise BadSignature("Invalid token payload")
    return user_id


def send_account_email(recipient, subject, body, link, fallback_label):
    if email_configuration_issues():
        print(f"{fallback_label} link: {link}", flush=True)
        return
    message = Message(subject=subject, recipients=[recipient], body=body)
    try:
        mail.send(message)
    except Exception as error:
        print(
            f"Email delivery failed ({type(error).__name__}): "
            f"{safe_email_error(error)}; console fallback was used.",
            flush=True,
        )
        print(f"{fallback_label} link: {link}", flush=True)
        raise EmailDeliveryError("Email delivery failed; console fallback was used.") from None


def issue_verification(user):
    token = token_for(user["id"], VERIFICATION_SALT)
    link = f"{PUBLIC_FRONTEND_URL}/verify.html#token={token}"
    send_account_email(
        user["email"],
        "Verify your AutiSense account",
        f"Hello {user['name']},\n\nVerify your email address:\n{link}\n\n"
        "This link expires in 24 hours.",
        link,
        "Verification",
    )


def issue_password_reset(user):
    token = token_for(user["id"], PASSWORD_RESET_SALT)
    link = f"{PUBLIC_FRONTEND_URL}/reset-password.html#token={token}"
    send_account_email(
        user["email"],
        "Reset your AutiSense password",
        f"Hello {user['name']},\n\nChoose a new password:\n{link}\n\n"
        "This link expires in 1 hour.",
        link,
        "Password reset",
    )


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        user_id = session.get("user_id")
        if not isinstance(user_id, int):
            return jsonify({"message": "Please log in to continue."}), 401
        with database() as connection:
            user = connection.execute(
                "SELECT * FROM users WHERE id = ? AND verified = 1", (user_id,)
            ).fetchone()
        if user is None:
            session.clear()
            return jsonify({"message": "Please log in to continue."}), 401
        request.account = user
        return view(*args, **kwargs)

    return wrapped


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "api_base_url": API_BASE_URL})


@app.post("/api/reset-demo")
def reset_demo():
    if not (app.debug or app.config["DEMO_RESET_ENABLED"]):
        return jsonify({"message": "Demo reset is disabled."}), 403
    if request.remote_addr not in ("127.0.0.1", "::1"):
        return jsonify({"message": "Demo reset is only available from this computer."}), 403
    if request.headers.get("Origin") != PUBLIC_FRONTEND_URL:
        return jsonify({"message": "Demo reset requires the configured local frontend."}), 403

    with database() as connection:
        connection.execute("DELETE FROM users")
    with _rate_limit_lock:
        _last_email_actions.clear()
    session.clear()
    response = jsonify({"message": "Demo accounts and browser session were cleared."})
    response.delete_cookie(app.config.get("SESSION_COOKIE_NAME", "session"))
    return response


@app.post("/api/signup")
def signup():
    body = json_body()
    name = body.get("name")
    relationship = body.get("relationship")
    language = body.get("language")
    email = body.get("email")
    password = body.get("password")
    if not all(isinstance(value, str) and value.strip() for value in (name, relationship, language)):
        return jsonify({"message": "Please complete all required account fields."}), 400
    if len(name.strip()) > 120 or len(relationship.strip()) > 40 or len(language.strip()) > 40:
        return jsonify({"message": "Please check the account details and try again."}), 400
    if not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    if not isinstance(password, str) or len(password) < 8:
        return jsonify({"message": "Choose a password with at least 8 characters."}), 400

    normalized_email = email.strip().lower()
    try:
        with database() as connection:
            family_code = generate_family_code(connection)
            cursor = connection.execute(
                """
                INSERT INTO users (name, relationship, language, email, password_hash, family_code, verified, created_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (
                    name.strip(),
                    relationship.strip(),
                    language.strip(),
                    normalized_email,
                    generate_password_hash(password),
                    family_code,
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            user_id = cursor.lastrowid
            user = connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    except sqlite3.IntegrityError:
        return jsonify(
            {"message": "An account with that email already exists. Try logging in or resetting your password."}
        ), 409

    try:
        issue_verification(user)
    except EmailDeliveryError:
        return jsonify(
            {
                "message": "Your account was created, but the verification email could not be sent. Please try resending it.",
                "familyCode": user["family_code"],
            }
        ), 503
    return jsonify(
        {
            "message": "Check your email to verify your account.",
            "familyCode": user["family_code"],
        }
    ), 201


@app.get("/api/verify/<token>")
def verify(token):
    try:
        user_id = token_user_id(token, VERIFICATION_SALT, VERIFICATION_MAX_AGE)
    except SignatureExpired:
        return jsonify({"state": "expired", "message": "This verification link has expired. Request a new one."}), 400
    except BadSignature:
        return jsonify({"state": "invalid", "message": "This verification link is not valid. Request a new one."}), 400
    with database() as connection:
        cursor = connection.execute("UPDATE users SET verified = 1 WHERE id = ?", (user_id,))
        user = connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if cursor.rowcount == 0 or user is None:
        return jsonify({"state": "invalid", "message": "This verification link is not valid. Request a new one."}), 400
    return jsonify({"state": "verified", "message": "Your email is verified. You can now log in."})


@app.post("/api/login")
def login():
    body = json_body()
    email = body.get("email")
    password = body.get("password")
    if not valid_email(email) or not isinstance(password, str):
        return jsonify({"message": "Please enter your email address and password."}), 400
    normalized_email = email.strip().lower()
    with database() as connection:
        user = connection.execute(
            "SELECT * FROM users WHERE lower(email) = ?", (normalized_email,)
        ).fetchone()
    if user is None or not check_password_hash(user["password_hash"], password):
        return jsonify({"message": "That email and password did not match. Please try again."}), 401
    if not user["verified"]:
        return jsonify(
            {"code": "email_not_verified", "message": "Please verify your email before logging in."}
        ), 403
    session.clear()
    session["user_id"] = user["id"]
    return jsonify({"user": account_payload(user)})


@app.post("/api/resend-verification")
def resend_verification():
    body = json_body()
    email = body.get("email")
    if not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    normalized_email = email.strip().lower()
    if rate_limited("resend", normalized_email):
        return jsonify({"message": "Please wait a minute before requesting another email."}), 429
    with database() as connection:
        user = connection.execute(
            "SELECT * FROM users WHERE lower(email) = ?", (normalized_email,)
        ).fetchone()
    if user is not None and not user["verified"]:
        try:
            issue_verification(user)
        except EmailDeliveryError:
            return jsonify({"message": "We could not send that email right now. Please try again shortly."}), 503
    return jsonify({"message": "If that address has an unverified account, a verification email has been sent."})


@app.post("/api/forgot-password")
def forgot_password():
    body = json_body()
    email = body.get("email")
    if not valid_email(email):
        return jsonify({"message": "Please enter a valid email address."}), 400
    normalized_email = email.strip().lower()
    if rate_limited("forgot", normalized_email):
        return jsonify({"message": "If an account exists for that address, a reset link will be sent."})
    with database() as connection:
        user = connection.execute(
            "SELECT * FROM users WHERE lower(email) = ?", (normalized_email,)
        ).fetchone()
    if user is not None and user["verified"]:
        try:
            issue_password_reset(user)
        except EmailDeliveryError:
            pass
    return jsonify({"message": "If an account exists for that address, a reset link will be sent."})


@app.post("/api/reset-password")
def reset_password():
    body = json_body()
    token = body.get("token")
    password = body.get("password")
    if not isinstance(token, str) or not token or not isinstance(password, str) or len(password) < 8:
        return jsonify({"message": "Use a valid reset link and a password with at least 8 characters."}), 400
    try:
        user_id = token_user_id(token, PASSWORD_RESET_SALT, PASSWORD_RESET_MAX_AGE)
    except SignatureExpired:
        return jsonify({"state": "expired", "message": "This reset link has expired. Request a new one."}), 400
    except BadSignature:
        return jsonify({"state": "invalid", "message": "This reset link is not valid. Request a new one."}), 400
    with database() as connection:
        cursor = connection.execute(
            "UPDATE users SET password_hash = ? WHERE id = ? AND verified = 1",
            (generate_password_hash(password), user_id),
        )
    if cursor.rowcount == 0:
        return jsonify({"state": "invalid", "message": "This reset link is not valid. Request a new one."}), 400
    session.clear()
    return jsonify({"state": "reset", "message": "Your password has been updated. You can now log in."})


@app.post("/api/logout")
def logout():
    session.clear()
    response = jsonify({"message": "You are logged out."})
    response.delete_cookie(app.config.get("SESSION_COOKIE_NAME", "session"))
    return response


@app.get("/api/me")
@login_required
def me():
    return jsonify({"user": account_payload(request.account)})


initialize_database()


if __name__ == "__main__":
    print_email_setup()
    app.run(host="127.0.0.1", port=5000, debug=False)
