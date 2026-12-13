# Setup guide — Zorin OS (Linux)

The project can live anywhere (Downloads, Home, Documents) — **not** in
`htdocs`. Django runs on its own server; you only need a MySQL/MariaDB
database. On Zorin you have two ways to get one — pick ONE:

- **Option A: XAMPP for Linux** (if you already installed it)
- **Option B: MariaDB from Zorin's package manager** (recommended on Linux,
  no XAMPP needed at all)

Check which you have: open a terminal and run `ls /opt/lampp`.
If it lists files, XAMPP is installed (Option A). If it says
"No such file or directory", use Option B.

---

## Option A — XAMPP for Linux

1. Start XAMPP (Apache + MySQL):

   ```bash
   sudo /opt/lampp/lampp start
   ```

2. Open http://localhost/phpmyadmin in your browser.
3. Click **New**, create database `portfolio_db`,
   collation `utf8mb4_unicode_ci`, click **Create**.

Defaults in `config/settings.py` (root, empty password) already match
XAMPP, so nothing else to change. Continue at "Install and run" below.
To stop XAMPP later: `sudo /opt/lampp/lampp stop`

## Option B — MariaDB (no XAMPP)

1. Install and start MariaDB:

   ```bash
   sudo apt update
   sudo apt install mariadb-server
   sudo systemctl enable --now mariadb
   ```

2. Create the database and a user for Django:

   ```bash
   sudo mariadb
   ```

   Then inside MariaDB, paste these lines one by one
   (change `portfolio_pass` to a password you like):

   ```sql
   CREATE DATABASE portfolio_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'portfolio_user'@'127.0.0.1' IDENTIFIED BY 'portfolio_pass';
   GRANT ALL PRIVILEGES ON portfolio_db.* TO 'portfolio_user'@'127.0.0.1';
   FLUSH PRIVILEGES;
   EXIT;
   ```

3. Tell Django to use that user. In the VS Code terminal, before running
   any `manage.py` command:

   ```bash
   export DB_USER=portfolio_user
   export DB_PASSWORD=portfolio_pass
   ```

   You must run these two `export` lines again in every new terminal.
   (Alternative: edit the defaults in `config/settings.py`.)

## Install and run (both options)

Open the project folder in VS Code — `manage.py` should be visible at the
top level — then open the terminal with **Ctrl + `**.

Zorin blocks installing Python packages globally, so use a virtual
environment (one-time setup):

```bash
sudo apt install python3-venv python3-pip   # only if venv creation fails
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Then create tables, load your content, make your admin login, and run:

```bash
python manage.py migrate
python manage.py seed_portfolio
python manage.py createsuperuser
python manage.py runserver
```

Open http://127.0.0.1:8000/ (website) and http://127.0.0.1:8000/admin/
(admin). Stop the server with **Ctrl + C**.

## Next time you run it

1. Start the database: `sudo /opt/lampp/lampp start` (Option A) —
   MariaDB in Option B starts automatically with Zorin.
2. In VS Code terminal: `source .venv/bin/activate`
   (plus the two `export` lines if you used Option B)
3. `python manage.py runserver`

## Troubleshooting

| Problem | Fix |
|---|---|
| `externally-managed-environment` from pip | You skipped the venv. Run the `python3 -m venv .venv` + `source .venv/bin/activate` steps. |
| `Can't connect to MySQL server` | Database not running. Option A: `sudo /opt/lampp/lampp start`. Option B: `sudo systemctl start mariadb`. |
| `Access denied for user` | Option B: you forgot the two `export` lines in this terminal, or the password differs. |
| `Unknown database 'portfolio_db'` | Create it (phpMyAdmin in Option A, SQL in Option B). |
| `No module named 'django'` | The venv is not active — your prompt should start with `(.venv)`. Run `source .venv/bin/activate`. |
| Port 8000 already in use | `python manage.py runserver 8001` |

## Custom admin panel

Open **http://127.0.0.1:8000/panel/** (or click **Admin** in the website
footer) and log in with your superuser username/password. From there you
can create, view, edit, delete and search every table: Projects,
Categories, Notes, Contact messages, Users, and the Site profile.
Django's built-in admin at `/admin/` still works too.
