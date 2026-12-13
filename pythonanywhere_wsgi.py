"""
PythonAnywhere WSGI file template.

Do NOT run this file directly. On PythonAnywhere, open the WSGI
configuration file from the Web tab, delete everything in it, and paste
this whole file instead. Then replace every YOUR_USERNAME with your
PythonAnywhere username, and paste your own secret key.
"""
import os
import sys

# --- Replace YOUR_USERNAME with your PythonAnywhere username ---
USERNAME = "shahrierjaman"
PROJECT_HOME = f"/home/{USERNAME}/sbt-portfolio"

if PROJECT_HOME not in sys.path:
    sys.path.insert(0, PROJECT_HOME)

os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
os.environ["DJANGO_DEBUG"] = "0"
os.environ["USE_SQLITE"] = "1"
os.environ["DJANGO_ALLOWED_HOSTS"] = f"{USERNAME}.pythonanywhere.com"
os.environ["DJANGO_CSRF_TRUSTED_ORIGINS"] = f"https://{USERNAME}.pythonanywhere.com"

# --- Paste a long random secret key here (generate one, see the guide).
# Never commit the real key to GitHub. ---
os.environ["DJANGO_SECRET_KEY"] = "PASTE-YOUR-SECRET-KEY-HERE"

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
