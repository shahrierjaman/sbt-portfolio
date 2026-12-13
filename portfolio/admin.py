from django.contrib import admin

from .models import Category, ContactMessage, Note, Project, SiteProfile


@admin.register(SiteProfile)
class SiteProfileAdmin(admin.ModelAdmin):
    list_display = ["name", "headline", "email"]

    def has_add_permission(self, request):
        return not SiteProfile.objects.exists()  # only one profile


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "short_name", "slug", "sort_order"]
    list_editable = ["sort_order"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "year", "is_featured", "is_published", "needs_details"]
    list_filter = ["category", "is_featured", "is_published", "needs_details"]
    list_editable = ["is_featured", "is_published"]
    search_fields = ["title", "summary", "slug"]
    prepopulated_fields = {"slug": ("title",)}
    fieldsets = [
        (None, {"fields": ["title", "slug", "category", "summary", "kind", "year",
                           "is_featured", "is_published", "needs_details", "sort_order"]}),
        ("Case study (JSON lists — one entry per paragraph/bullet/step)",
         {"fields": ["overview", "highlights", "features", "how_it_works",
                     "limitations", "stack", "tags", "screenshots"]}),
        ("Links and credits", {"fields": ["repo_url", "demo_url", "credit", "team"]}),
        ("Artwork", {"fields": ["art", "cover_image"]}),
    ]


@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ["title", "category", "date", "is_sample", "is_published"]
    list_filter = ["category", "is_sample", "is_published"]
    list_editable = ["is_published"]
    search_fields = ["title", "description", "category"]


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ["name", "email", "created_at", "is_read"]
    list_filter = ["is_read"]
    list_editable = ["is_read"]
    search_fields = ["name", "email", "message"]
    readonly_fields = ["name", "email", "message", "ip_address", "created_at"]
