from collections import Counter

from django.conf import settings
from django.core.mail import send_mail
from django.db.models import Count, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.views.decorators.http import require_POST

from .forms import ContactForm
from .models import Category, Note, Project

WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]


def published_projects():
    return (Project.objects.filter(is_published=True)
            .select_related("category"))


def home(request):
    featured = list(published_projects().filter(is_featured=True).order_by("sort_order", "title")[:6])
    return render(request, "portfolio/home.html", {
        "featured": featured,
        "project_count": published_projects().count(),
        "contact_sent": request.GET.get("sent") == "1",
        "contact_errors": request.session.pop("contact_errors", ""),
        "form_data": request.session.pop("contact_form_data", {}),
    })


def project_list(request):
    categories = list(Category.objects.annotate(
        project_count=Count("projects", filter=Q(projects__is_published=True))))
    projects = list(published_projects())
    for category in categories:
        category.projects_list = [p for p in projects if p.category_id == category.id]
    featured = sum(1 for p in projects if p.is_featured)
    return render(request, "portfolio/projects.html", {
        "categories": categories,
        "total": len(projects),
        "featured_count": featured,
        "featured_word": WORDS[featured] if featured < len(WORDS) else featured,
        "demo_count": sum(1 for p in projects if p.demo_url),
    })


def _related(project, projects, n=3):
    def score(other):
        s = 3 if other.category_id == project.category_id else 0
        s += len({t.lower() for t in other.tags or []} & {t.lower() for t in project.tags or []})
        s += 0.5 * len(set(other.stack or []) & set(project.stack or []))
        s += 0.25 if other.is_featured else 0
        return s
    pool = [p for p in projects if p.slug != project.slug and not p.needs_details]
    return sorted(pool, key=lambda p: -score(p))[:n]


def project_detail(request, slug):
    project = get_object_or_404(published_projects(), slug=slug)
    projects = list(published_projects())
    index = next(i for i, p in enumerate(projects) if p.slug == slug)
    return render(request, "portfolio/project_detail.html", {
        "p": project,
        "related": _related(project, projects),
        "prev_project": projects[index - 1] if index > 0 else None,
        "next_project": projects[index + 1] if index < len(projects) - 1 else None,
    })


def note_list(request):
    notes = list(Note.objects.filter(is_published=True))
    counts = Counter(n.category for n in notes)
    categories = []
    seen = set()
    for note in notes:
        if note.category_slug not in seen:
            seen.add(note.category_slug)
            categories.append((note.category_slug, note.category, counts[note.category]))
    return render(request, "portfolio/notes.html", {
        "notes": notes,
        "note_categories": categories,
    })


@require_POST
def contact(request):
    form = ContactForm(request.POST)
    if form.is_valid():
        if form.cleaned_data.get("website"):  # honeypot filled: silently drop
            return redirect(reverse("home") + "?sent=1#contact")
        message = form.save(commit=False)
        message.ip_address = request.META.get("REMOTE_ADDR")
        message.save()
        if settings.CONTACT_NOTIFY_EMAIL:
            send_mail(
                subject=f"Portfolio message from {message.name}",
                message=f"{message.message}\n\n{message.name}\n{message.email}",
                from_email=None,
                recipient_list=[settings.CONTACT_NOTIFY_EMAIL],
                fail_silently=True,
            )
        return redirect(reverse("home") + "?sent=1#contact")
    errors = "; ".join(
        f"{field}: {', '.join(errs)}" for field, errs in form.errors.items() if field != "website")
    request.session["contact_errors"] = errors or "Please check the form and try again."
    request.session["contact_form_data"] = {
        k: request.POST.get(k, "") for k in ("name", "email", "message")}
    return redirect(reverse("home") + "#contact")


def robots_txt(request):
    lines = ["User-agent: *", "Allow: /", "Disallow: /admin/"]
    return HttpResponse("\n".join(lines) + "\n", content_type="text/plain")
