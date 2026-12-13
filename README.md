# Shahrier Jaman — Portfolio (Django + MySQL)

**The Geometry of Intelligence.** The original static frontend (same theme,
same CSS/JS, Three.js hero) now served by Django, with all content in MySQL
(XAMPP) and editable through the Django admin.

**Location:** keep the project anywhere on your computer — it does **not**
go in XAMPP's `htdocs` (that folder is for PHP/Apache sites). XAMPP only
provides the MySQL database; Django runs on its own server.

👉 **Setup: read [SETUP_XAMPP_WINDOWS.md](SETUP_XAMPP_WINDOWS.md)** — unzip,
start MySQL in XAMPP, create `portfolio_db`, then:

```bat
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_portfolio
python manage.py createsuperuser
python manage.py runserver
```

Site: http://127.0.0.1:8000/ · **Custom admin panel: http://127.0.0.1:8000/panel/** · Django admin: http://127.0.0.1:8000/admin/

## What the backend does

- **Projects** (25, seeded from the old `data/projects.json`) — list page with
  category filters + search, one case-study page per project, related
  projects and previous/next links, all from MySQL.
- **Notes** — upload files or links in the admin; they appear on `/notes/`.
- **Contact form** — messages are validated and saved to MySQL (admin →
  Contact messages), with a spam honeypot. No more "open email app".
- **Custom admin panel** at `/panel/` (also linked as “Admin” in the website
  footer): log in with your superuser account and do full CRUD — create,
  view, edit, delete, search — for Projects, Categories, Notes, Contact
  messages and Users, plus Site profile editing, in the website's own theme.
- **Site profile** — name, headline, email, GitHub/LinkedIn and CV upload,
  editable in the admin (replaces the old `config.js`).
- **Preloader** — professional loading screen in the site's own palette and
  logo, shown before each page opens, with progress, a failsafe timeout and
  reduced-motion support. Plus small same-theme polish: scroll progress bar,
  back-to-top button, gentle card hover.

## Structure

```
config/            settings (MySQL/XAMPP defaults), urls, wsgi/asgi
portfolio/         models, views, forms, admin, seed_portfolio command, tests
templates/         base.html (header/footer/preloader) + portfolio/ pages
static/            the original assets/ — CSS, JS, images, fonts, vendor
data/              projects.json + notes.json (seed source)
media/             admin uploads (CV, note files, covers) — created at runtime
```

## Tests

```bat
set USE_SQLITE=1
python manage.py test portfolio
```

11 tests: panel login/CRUD included, plus seeding (25 projects / 6 featured / 3 notes), home + preloader,
project list/detail, notes, contact save, honeypot.
