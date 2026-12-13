"""
Django settings for the portfolio.

Database: MySQL from XAMPP by default (start Apache + MySQL in the XAMPP
control panel, create the database in phpMyAdmin — see SETUP_XAMPP_WINDOWS.md).

Every value can be changed with an environment variable, or by editing the
defaults below. For a quick test without XAMPP set USE_SQLITE=1.
"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# PyMySQL is a pure-Python MySQL driver: no compiler needed on Windows,
# unlike mysqlclient. It registers itself as MySQLdb for Django.
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:  # pragma: no cover - only before pip install
    pass


def env(name, default=""):
    return os.environ.get(name, default)


SECRET_KEY = env("DJANGO_SECRET_KEY", "dev-only-change-me-in-production-9f2k7x")
DEBUG = env("DJANGO_DEBUG", "1") == "1"
ALLOWED_HOSTS = [h.strip() for h in env("DJANGO_ALLOWED_HOSTS", "127.0.0.1,localhost").split(",") if h.strip()]

# Production (PythonAnywhere sets DJANGO_DEBUG=0 in its WSGI file)
CSRF_TRUSTED_ORIGINS = [
    o.strip() for o in env("DJANGO_CSRF_TRUSTED_ORIGINS", "").split(",") if o.strip()
]
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = env("DJANGO_SSL_REDIRECT", "1") == "1"

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "portfolio",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "DIRS": [BASE_DIR / "templates"],
    "APP_DIRS": True,
    "OPTIONS": {
        "context_processors": [
            "django.template.context_processors.request",
            "django.contrib.auth.context_processors.auth",
            "django.contrib.messages.context_processors.messages",
            "portfolio.context_processors.site_profile",
        ],
    },
}]

# ---------------------------------------------------------------- database
if env("USE_SQLITE") == "1":
    # Local quick test, and the live PythonAnywhere site (free accounts
    # there have no MySQL; SQLite is fine for a portfolio). Local
    # development keeps using XAMPP MySQL below.
    DATABASES = {"default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }}
else:
    # XAMPP defaults: MySQL on 127.0.0.1:3306, user "root", empty password.
    # Create the database first in phpMyAdmin (name must match DB_NAME).
    DATABASES = {"default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": env("DB_NAME", "portfolio_db"),
        "USER": env("DB_USER", "root"),
        "PASSWORD": env("DB_PASSWORD", ""),
        "HOST": env("DB_HOST", "127.0.0.1"),
        "PORT": env("DB_PORT", "3306"),
        "OPTIONS": {"charset": "utf8mb4"},
    }}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = env("DJANGO_TIME_ZONE", "Asia/Dhaka")
USE_I18N = True
USE_TZ = True

# Static files: the original frontend assets/ folder, renamed to static/
STATIC_URL = "static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
STATIC_ROOT = BASE_DIR / "staticfiles"

# Uploads from the admin (CV, note files, project covers)
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Contact form: messages are saved to the database. If you also want an
# email copy later, set EMAIL_HOST etc. and see portfolio/views.py.
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
CONTACT_NOTIFY_EMAIL = env("CONTACT_NOTIFY_EMAIL", "")
