# Setup guide — Django + MySQL (XAMPP) on Windows

Follow these steps in order. You only do steps 1–6 once.
After that, running the site is just step 7.

**What you need installed:** Python 3.10+ and XAMPP.
Check Python: open a terminal and run `python --version`.

---

## 1. Unzip the project — anywhere, NOT in htdocs

**You do not need to put this project in XAMPP's `htdocs` folder.**
`htdocs` is only for PHP websites that Apache serves. Django runs on its
own server (`runserver`), and XAMPP is used here only for the MySQL
database. So unzip it anywhere you like, for example
`C:\Users\<you>\Downloads\shahrier-portfolio-django` or `D:\projects\portfolio`.
Open that folder in VS Code, or open a terminal inside it
(right-click in the folder → *Open in Terminal*).

## 2. Start MySQL in XAMPP

1. Open the **XAMPP Control Panel**.
2. Click **Start** next to **MySQL**. Wait until it turns green.
3. Also click **Start** next to **Apache** (only needed for phpMyAdmin in the next step).

> Django itself does **not** run inside Apache. Django has its own server
> (`runserver`, step 7). XAMPP is only providing the MySQL database.

## 3. Create the database

1. In XAMPP, click **Admin** next to MySQL — phpMyAdmin opens in your browser.
   (Or go to http://localhost/phpmyadmin )
2. Click **New** in the left sidebar.
3. Database name: `portfolio_db`
4. Collation: choose `utf8mb4_unicode_ci`
5. Click **Create**.

That is all — Django will create the tables itself in step 6.
Do not create any tables by hand.

## 4. Install the Python packages

In a terminal inside the project folder:

```bat
python -m pip install -r requirements.txt
```

This installs Django, PyMySQL (the MySQL driver — pure Python, so no
compiler problems on Windows) and Pillow (for uploaded images).

## 5. Check the database settings (usually nothing to change)

Open `config/settings.py` and find the `DATABASES` block. The defaults
already match a standard XAMPP install:

| Setting | Default | Meaning |
|---|---|---|
| `NAME` | `portfolio_db` | the database you created in step 3 |
| `USER` | `root` | XAMPP MySQL user |
| `PASSWORD` | `""` (empty) | XAMPP root has no password by default |
| `HOST` | `127.0.0.1` | this computer |
| `PORT` | `3306` | MySQL port |

Only change these if your XAMPP root user has a password, or you used a
different database name. You can also set them without editing the file,
for example in PowerShell:

```powershell
$env:DB_PASSWORD = "your-mysql-password"
```

## 6. Create tables, load your content, make your admin login

Run these three commands, one by one:

```bat
python manage.py migrate
python manage.py seed_portfolio
python manage.py createsuperuser
```

- `migrate` — creates all tables in `portfolio_db` (projects, notes,
  contact messages, profile, plus Django's own admin/user tables).
- `seed_portfolio` — loads your existing content from `data/projects.json`
  and `data/notes.json`: **25 projects, 3 categories, 3 sample notes** and
  your profile (name, email, LinkedIn, GitHub and the bundled CV). Safe to run again later; it updates
  instead of duplicating.
- `createsuperuser` — asks for a username, email and password.
  This is **your** login for the admin panel. Remember it.

## 7. Run the website

Make sure **MySQL is still running in XAMPP**, then:

```bat
python manage.py runserver
```

Open in your browser:

- Website: http://127.0.0.1:8000/
- Admin panel: http://127.0.0.1:8000/admin/

Stop the server with **Ctrl+C** in the terminal.
(There is also a `start_portfolio.bat` you can double-click — it runs
the same command. MySQL must still be started in XAMPP first.)

---

## Using the admin (http://127.0.0.1:8000/admin/)

Log in with the superuser from step 6.

| Section | What you do there |
|---|---|
| **Site profile** | Your name, headline, location, availability, **email**, GitHub, LinkedIn, and **upload your CV** (PDF). Empty fields stay hidden on the site. |
| **Projects** | Add/edit projects. Untick *Published* to hide one. The case-study fields (overview, features, stack…) are JSON lists — copy the format of an existing project. |
| **Categories** | AI & ML / Web apps / Desktop & tools. |
| **Notes** | Upload a note file (PDF, slides, zip…) or paste an outside link. It appears on the Notes page immediately. Delete the 3 *Sample* notes when you add real ones. |
| **Contact messages** | Every message sent from the contact form lands here. Tick *Is read* when you have replied. |

## How the pages work now

| Old static file | New Django page |
|---|---|
| `index.html` | `/` (home, with the preloader) |
| `projects.html` | `/projects/` (from MySQL, filters/search still work) |
| `projects/<slug>.html` | `/projects/<slug>/` (one template, data from MySQL) |
| `notes.html` | `/notes/` (from MySQL) |
| contact form opened email app | saves the message to MySQL (`/admin/` → Contact messages) |
| `assets/js/config.js` | Admin → **Site profile** |
| `assets/` folder | `static/` folder (same CSS/JS/images, theme unchanged) |

The **preloader** (logo bars, name, progress line) shows before each page
opens and fades out when loading finishes. It never blocks the page for
more than ~3 seconds, and it is skipped for visitors who prefer reduced
motion.

## Quick test without XAMPP (optional)

If MySQL is not available and you just want to see the site:

```powershell
$env:USE_SQLITE = "1"
python manage.py migrate
python manage.py seed_portfolio
python manage.py runserver
```

This uses a local `db.sqlite3` file instead of MySQL. Remove the
variable (open a new terminal) to go back to MySQL.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Can't connect to MySQL server` / `2003` | MySQL is not started. Open XAMPP → Start MySQL. |
| `Unknown database 'portfolio_db'` | Step 3 was skipped, or the name differs. Create it in phpMyAdmin. |
| `Access denied for user 'root'` | Your MySQL root has a password. Set `DB_PASSWORD` (step 5). |
| `No module named 'pymysql'` / `'django'` | Step 4 was skipped, or a different Python is being used. Re-run the pip command in the project folder. |
| `Table 'portfolio_db.portfolio_project' doesn't exist` | Run `python manage.py migrate`, then `python manage.py seed_portfolio`. |
| Port 8000 already in use | `python manage.py runserver 8001` and open http://127.0.0.1:8001/ |
| Changed a project in admin but home page card looks old | The six home-page cards are hand-written HTML in `templates/portfolio/home.html` (they carry the interactive artwork). Edit the card text there; the project page itself updates from the admin. |
| CSS/images not loading | Make sure you opened the site through `runserver` (127.0.0.1:8000), not by double-clicking an HTML file. |

## Before putting it online later

This setup is for local development. Before deploying: set
`DJANGO_DEBUG=0`, a real `DJANGO_SECRET_KEY`, your domain in
`DJANGO_ALLOWED_HOSTS`, run `python manage.py collectstatic`, and use a
proper server (not `runserver`). Ask me when you are ready for that step.

## Custom admin panel

Open **http://127.0.0.1:8000/panel/** (or click **Admin** in the website
footer) and log in with your superuser username/password. From there you
can create, view, edit, delete and search every table: Projects,
Categories, Notes, Contact messages, Users, and the Site profile.
Django's built-in admin at `/admin/` still works too.
