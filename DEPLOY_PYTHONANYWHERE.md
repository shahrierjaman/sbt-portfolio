# Deploy free on PythonAnywhere

Your public link will be `https://YOUR_USERNAME.pythonanywhere.com`.
Replace `YOUR_USERNAME` everywhere below with your PythonAnywhere username.

Free-plan notes: one web app, no custom domain, and you must click
**"Run until 1 month from today"** / renew on the Web tab once a month or
the site stops. New free accounts have no MySQL, so the live site uses
SQLite (your local XAMPP MySQL setup is unchanged). Panel edits, contact
messages and uploads are saved on PythonAnywhere and persist.

## 1. Push the deployment files to GitHub first (VS Code on Zorin)

```bash
git add .
git commit -m "PythonAnywhere deployment setup"
git push
```

## 2. Create the account and clone the repo

1. Sign up free at https://www.pythonanywhere.com (choose your username
   carefully — it becomes your public link).
2. Open a **Bash console** (Consoles tab → Bash) and run:

```bash
git clone https://github.com/shahrierjaman/sbt-portfolio.git
cd sbt-portfolio
mkvirtualenv --python=/usr/bin/python3.10 portfolio-venv
pip install -r requirements.txt
```

## 3. Create the live database and static files

Still in the Bash console (the virtualenv should be active — prompt shows
`(portfolio-venv)`; if not, run `workon portfolio-venv`):

```bash
export USE_SQLITE=1
python manage.py migrate
python manage.py seed_portfolio
python manage.py createsuperuser
python manage.py collectstatic --noinput
```

Use a **strong password** for the superuser — this is your live
`/panel/` login. It does not have to match your local one.

Generate a secret key and copy the output:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

## 4. Create the web app

1. **Web tab → Add a new web app** → your `username.pythonanywhere.com`
   domain → **Manual configuration** → **Python 3.10**.
2. In the **Virtualenv** section enter:
   `/home/YOUR_USERNAME/.virtualenvs/portfolio-venv`
3. Click the **WSGI configuration file** link, delete everything in it,
   and paste the whole contents of `pythonanywhere_wsgi.py` from this
   repo. Replace `YOUR_USERNAME` and paste your secret key. Save.
4. In **Static files**, add two mappings:

   | URL | Directory |
   |---|---|
   | `/static/` | `/home/YOUR_USERNAME/sbt-portfolio/staticfiles` |
   | `/media/` | `/home/YOUR_USERNAME/sbt-portfolio/media` |

5. Click the green **Reload** button at the top of the Web tab.

## 5. Check the live site

- `https://YOUR_USERNAME.pythonanywhere.com/` — home page with preloader
- `https://YOUR_USERNAME.pythonanywhere.com/projects/` — 25 projects
- `https://YOUR_USERNAME.pythonanywhere.com/panel/` — log in with the
  superuser from step 3
- Download CV button works, contact form message appears in the panel

If you see an error page, check **Web tab → Error log** and send me the
last lines.

## Updating the live site later

In the PythonAnywhere Bash console:

```bash
cd ~/sbt-portfolio
git pull
workon portfolio-venv
export USE_SQLITE=1
python manage.py migrate
python manage.py collectstatic --noinput
```

Then click **Reload** on the Web tab. Do **not** re-run
`seed_portfolio` on the live site after editing projects in the panel —
it would overwrite your panel edits with the JSON version.
