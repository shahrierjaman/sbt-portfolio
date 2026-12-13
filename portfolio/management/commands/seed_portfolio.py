"""
Load the original frontend data into MySQL:

    python manage.py seed_portfolio

Reads data/projects.json + data/notes.json (the exact files the static
site used) and creates/updates categories, projects, notes and the site
profile. Safe to run again: existing rows are updated by slug/title,
nothing is duplicated, and contact messages are never touched.
"""
import datetime
import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from portfolio.models import Category, Note, Project, SiteProfile


class Command(BaseCommand):
    help = "Seed categories, projects, notes and profile from data/*.json"

    def handle(self, *args, **options):
        data_dir = Path(settings.BASE_DIR) / "data"

        profile, _ = SiteProfile.objects.get_or_create(pk=1)
        changed = []
        for field, value in {
            "email": "shahrierjaman@gmail.com",
            "github_url": "https://github.com/shahrierjaman",
            "linkedin_url": "https://www.linkedin.com/in/shahrier-jaman-sabit",
        }.items():
            if not getattr(profile, field):
                setattr(profile, field, value)
                changed.append(field)
        # Bundled CV (media/cv/Shahrier_Jaman_CV.pdf ships with the project)
        if not profile.cv and (Path(settings.MEDIA_ROOT) / "cv" / "Shahrier_Jaman_CV.pdf").exists():
            profile.cv = "cv/Shahrier_Jaman_CV.pdf"
            changed.append("cv")
        if changed:
            profile.save(update_fields=changed)

        projects_data = json.loads((data_dir / "projects.json").read_text(encoding="utf-8"))
        categories = {}
        for i, c in enumerate(projects_data["categories"]):
            category, _ = Category.objects.update_or_create(
                slug=c["id"],
                defaults={"name": c["label"], "short_name": c["short"],
                          "blurb": c.get("blurb", ""), "sort_order": i})
            categories[c["id"]] = category

        created = updated = 0
        for i, p in enumerate(projects_data["projects"]):
            screenshots = []
            for shot in p.get("screenshots", []):
                src = shot.get("src", "")
                if src.startswith("assets/"):
                    src = src[len("assets/"):]
                screenshots.append({"src": src, "alt": shot.get("alt", ""),
                                    "caption": shot.get("caption", "")})
            _, was_created = Project.objects.update_or_create(
                slug=p["slug"],
                defaults={
                    "category": categories[p["category"]],
                    "title": p["title"],
                    "summary": p.get("summary", ""),
                    "kind": p.get("kind", ""),
                    "year": p.get("year"),
                    "is_featured": bool(p.get("featured")),
                    "needs_details": bool(p.get("needs_details")),
                    "sort_order": i,
                    "overview": p.get("overview", []),
                    "highlights": p.get("highlights", []),
                    "features": p.get("features", []),
                    "how_it_works": p.get("how", []),
                    "limitations": p.get("limits", []),
                    "stack": p.get("stack", []),
                    "tags": p.get("tags", []),
                    "screenshots": screenshots,
                    "repo_url": p.get("repo", ""),
                    "demo_url": p.get("demo", ""),
                    "credit": p.get("credit", ""),
                    "team": p.get("team", ""),
                    "art": p.get("art", ""),
                })
            created += was_created
            updated += not was_created
        self.stdout.write(self.style.SUCCESS(
            f"Projects: {created} created, {updated} updated "
            f"({Project.objects.count()} total, {len(categories)} categories)"))

        notes_path = data_dir / "notes.json"
        note_count = 0
        if notes_path.exists():
            for n in json.loads(notes_path.read_text(encoding="utf-8")).get("notes", []):
                date = None
                if n.get("date"):
                    try:
                        date = datetime.date.fromisoformat(n["date"])
                    except ValueError:
                        date = None
                Note.objects.update_or_create(
                    title=n["title"],
                    defaults={
                        "description": n.get("description", ""),
                        "category": n.get("category", "General"),
                        "tags": n.get("tags", []),
                        "date": date,
                        "external_url": n.get("url", ""),
                        "is_sample": bool(n.get("sample")),
                    })
                note_count += 1
        self.stdout.write(self.style.SUCCESS(f"Notes: {note_count} seeded (samples stay disabled)"))
        self.stdout.write("Profile: edit name/email/LinkedIn/CV in the admin → Site profile")
