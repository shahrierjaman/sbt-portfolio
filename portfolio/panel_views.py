"""
Custom website admin panel at /panel/ — CRUD for every portfolio table,
in the site's own theme. Login uses the same superuser account created
with `createsuperuser` (staff/superuser only). Django's built-in admin
at /admin/ still works too; this panel is the friendly one.
"""
from django.contrib import messages
from django.contrib.auth import get_user_model, login, logout
from django.contrib.auth.decorators import user_passes_test
from django.contrib.auth.forms import AuthenticationForm
from django.core.paginator import Paginator
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.views.decorators.http import require_POST

from .models import Category, ContactMessage, Note, Project, SiteProfile
from .panel_forms import (CategoryForm, ContactMessageForm, NoteForm,
                          PanelUserForm, ProjectForm, SiteProfileForm)

User = get_user_model()

# table key -> config. Columns: (label, attribute-or-callable)
TABLES = {
    "projects": {
        "title": "Projects", "model": Project, "form": ProjectForm,
        "columns": [("Title", "title"), ("Category", "category"), ("Year", "year"),
                    ("Featured", "is_featured"), ("Published", "is_published")],
        "search": ["title", "summary", "slug"],
        "order": None,
    },
    "categories": {
        "title": "Categories", "model": Category, "form": CategoryForm,
        "columns": [("Name", "name"), ("Short name", "short_name"),
                    ("Slug", "slug"), ("Order", "sort_order")],
        "search": ["name", "short_name", "slug"],
    },
    "notes": {
        "title": "Notes", "model": Note, "form": NoteForm,
        "columns": [("Title", "title"), ("Category", "category"), ("Date", "date"),
                    ("Sample", "is_sample"), ("Published", "is_published")],
        "search": ["title", "description", "category"],
    },
    "messages": {
        "title": "Contact messages", "model": ContactMessage, "form": ContactMessageForm,
        "columns": [("Name", "name"), ("Email", "email"),
                    ("Received", "created_at"), ("Read", "is_read")],
        "search": ["name", "email", "message"],
    },
    "users": {
        "title": "Users", "model": User, "form": PanelUserForm,
        "columns": [("Username", "username"), ("Email", "email"),
                    ("Staff", "is_staff"), ("Superuser", "is_superuser"),
                    ("Active", "is_active")],
        "search": ["username", "email", "first_name", "last_name"],
    },
}

staff_required = user_passes_test(
    lambda u: u.is_active and (u.is_staff or u.is_superuser),
    login_url="panel_login")


def _config(table):
    return TABLES.get(table)


def panel_login(request):
    if request.user.is_authenticated and (request.user.is_staff or request.user.is_superuser):
        return redirect("panel_dashboard")
    form = AuthenticationForm(request, data=request.POST or None)
    if request.method == "POST" and form.is_valid():
        user = form.get_user()
        if user.is_staff or user.is_superuser:
            login(request, user)
            return redirect(request.POST.get("next") or "panel_dashboard")
        form.add_error(None, "This account is not an admin account.")
    return render(request, "panel/login.html",
                  {"form": form, "next": request.GET.get("next", "")})


@require_POST
def panel_logout(request):
    logout(request)
    return redirect("home")


@staff_required
def dashboard(request):
    return render(request, "panel/dashboard.html", {
        "counts": {
            "projects": Project.objects.count(),
            "categories": Category.objects.count(),
            "notes": Note.objects.count(),
            "messages": ContactMessage.objects.count(),
            "unread": ContactMessage.objects.filter(is_read=False).count(),
            "users": User.objects.count(),
        },
        "recent_messages": ContactMessage.objects.all()[:5],
        "profile": SiteProfile.current(),
        "tables": TABLES,
    })


@staff_required
def table_list(request, table):
    config = _config(table)
    if not config:
        return redirect("panel_dashboard")
    queryset = config["model"].objects.all()
    if table == "projects":
        queryset = queryset.select_related("category")
    query = request.GET.get("q", "").strip()
    if query:
        condition = Q()
        for field in config["search"]:
            condition |= Q(**{f"{field}__icontains": query})
        queryset = queryset.filter(condition)
    page = Paginator(queryset, 15).get_page(request.GET.get("page"))
    rows = []
    for obj in page:
        cells = []
        for _label, attr in config["columns"]:
            value = getattr(obj, attr)
            cells.append(value() if callable(value) else value)
        rows.append({"obj": obj, "cells": cells})
    return render(request, "panel/list.html", {
        "table": table, "config": config, "page": page, "rows": rows,
        "query": query, "tables": TABLES,
    })


def _form_view(request, table, instance=None):
    config = _config(table)
    if not config:
        return redirect("panel_dashboard")
    form = config["form"](request.POST or None, request.FILES or None, instance=instance)
    if request.method == "POST" and form.is_valid():
        obj = form.save()
        messages.success(request, f"{config['title'][:-1] if config['title'].endswith('s') else config['title']} saved: {obj}")
        return redirect("panel_list", table=table)
    return render(request, "panel/form.html", {
        "table": table, "config": config, "form": form,
        "instance": instance, "tables": TABLES,
        "title": f"{'Edit' if instance else 'Add'} — {config['title']}",
    })


@staff_required
def table_create(request, table):
    return _form_view(request, table)


@staff_required
def table_edit(request, table, pk):
    config = _config(table)
    if not config:
        return redirect("panel_dashboard")
    instance = get_object_or_404(config["model"], pk=pk)
    return _form_view(request, table, instance)


@staff_required
def table_detail(request, table, pk):
    config = _config(table)
    if not config:
        return redirect("panel_dashboard")
    obj = get_object_or_404(config["model"], pk=pk)
    fields = []
    for field in config["model"]._meta.fields:
        if field.name == "password":
            continue
        value = getattr(obj, field.name)
        fields.append((field.verbose_name.title(), value))
    return render(request, "panel/detail.html", {
        "table": table, "config": config, "obj": obj,
        "fields": fields, "tables": TABLES,
    })


@staff_required
def table_delete(request, table, pk):
    config = _config(table)
    if not config:
        return redirect("panel_dashboard")
    obj = get_object_or_404(config["model"], pk=pk)
    if table == "users" and obj.pk == request.user.pk:
        messages.error(request, "You cannot delete your own account while logged in.")
        return redirect("panel_list", table=table)
    if request.method == "POST":
        label = str(obj)
        try:
            obj.delete()
            messages.success(request, f"Deleted: {label}")
        except Exception as exc:  # e.g. category still has projects (PROTECT)
            messages.error(request, f"Could not delete {label}: {exc}")
        return redirect("panel_list", table=table)
    return render(request, "panel/delete.html", {
        "table": table, "config": config, "obj": obj, "tables": TABLES,
    })


@staff_required
@require_POST
def table_toggle(request, table, pk, field):
    """Quick on/off switches from the list (published, featured, read...)."""
    allowed = {
        "projects": ["is_published", "is_featured", "needs_details"],
        "notes": ["is_published", "is_sample"],
        "messages": ["is_read"],
        "users": ["is_active", "is_staff"],
    }
    config = _config(table)
    if not config or field not in allowed.get(table, []):
        return redirect("panel_dashboard")
    obj = get_object_or_404(config["model"], pk=pk)
    if table == "users" and obj.pk == request.user.pk and field in ("is_active", "is_staff"):
        messages.error(request, "You cannot switch off your own admin access.")
        return redirect("panel_list", table=table)
    setattr(obj, field, not getattr(obj, field))
    obj.save(update_fields=[field])
    return redirect(request.POST.get("next") or reverse("panel_list", args=[table]))


@staff_required
def profile_edit(request):
    """Site profile is a single row, so it is edit-only (no create/delete)."""
    profile = SiteProfile.current()
    form = SiteProfileForm(request.POST or None, request.FILES or None, instance=profile)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(request, "Site profile saved.")
        return redirect("panel_dashboard")
    return render(request, "panel/form.html", {
        "table": "profile", "config": {"title": "Site profile"},
        "form": form, "instance": profile, "tables": TABLES,
        "title": "Edit — Site profile",
    })
