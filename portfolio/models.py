"""
Models. They map one-to-one onto the old static data files:
  data/projects.json  -> Category + Project
  data/notes.json     -> Note
  assets/js/config.js -> SiteProfile
The contact form (which used to open the visitor's email app) -> ContactMessage.
"""
import pathlib
import re

from django.core.exceptions import ValidationError
from django.db import models
from django.templatetags.static import static
from django.urls import reverse
from django.utils.text import slugify

# project-art.js drawing -> aspect-ratio class from sections.css
ART_CLASSES = {
    "fake-news": "art-flagship",
    "chat-analyzer": "art-wide",
    "career-pilot": "art-narrow",
    "model-playground": "art-narrow",
    "movie-recommender": "art-wide",
    "sentiment-scope": "art-strip",
}

NOTE_TYPES = {
    "pdf": ("PDF", "pdf"),
    "ppt": ("PPT", "slides"), "pptx": ("PPTX", "slides"), "key": ("KEY", "slides"), "odp": ("ODP", "slides"),
    "doc": ("DOC", "doc"), "docx": ("DOCX", "doc"), "odt": ("ODT", "doc"), "rtf": ("RTF", "doc"),
    "xls": ("XLS", "sheet"), "xlsx": ("XLSX", "sheet"), "csv": ("CSV", "sheet"),
    "md": ("MD", "text"), "txt": ("TXT", "text"), "epub": ("EPUB", "text"),
    "ipynb": ("IPYNB", "code"), "py": ("PY", "code"), "zip": ("ZIP", "archive"), "gz": ("GZ", "archive"),
    "png": ("PNG", "image"), "jpg": ("JPG", "image"), "jpeg": ("JPG", "image"), "webp": ("WEBP", "image"),
    "svg": ("SVG", "image"), "gif": ("GIF", "image"),
}


class SiteProfile(models.Model):
    """Your details — the old assets/js/config.js, now editable in the admin.
    Only one row is used (the first). Leave a field empty to hide that link."""

    name = models.CharField(max_length=120, default="Shahrier Jaman")
    headline = models.CharField(
        max_length=160, default="Data Scientist and Machine Learning Engineer",
        help_text="Used in the browser tab title.")
    location = models.CharField(max_length=120, default="Dhaka, Bangladesh")
    availability = models.CharField(
        max_length=160, default="Open to internships and entry-level roles")
    email = models.EmailField(blank=True, default="shahrierjaman@gmail.com", help_text="Shown in the Contact section. Empty = hidden.")
    github_url = models.URLField(blank=True, default="https://github.com/shahrierjaman")
    linkedin_url = models.URLField(blank=True, default="https://www.linkedin.com/in/shahrier-jaman-sabit")
    cv = models.FileField(upload_to="cv/", blank=True, null=True,
                          help_text="Upload your CV PDF. Empty = the Download CV button asks visitors to contact you.")

    class Meta:
        verbose_name = "Site profile"
        verbose_name_plural = "Site profile"

    def __str__(self):
        return self.name

    @classmethod
    def current(cls):
        profile, _ = cls.objects.get_or_create(pk=1)
        return profile


class Category(models.Model):
    slug = models.SlugField(max_length=60, unique=True)
    name = models.CharField(max_length=120)          # "AI and machine learning"
    short_name = models.CharField(max_length=60)     # "AI & ML"
    blurb = models.CharField(max_length=255, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name


class Project(models.Model):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="projects")
    slug = models.SlugField(max_length=120, unique=True,
                            help_text="URL: /projects/<slug>/ — lowercase letters, digits, hyphens.")
    title = models.CharField(max_length=200)
    summary = models.TextField(help_text="Shown on the card and at the top of the project page.")
    kind = models.CharField(max_length=120, blank=True, help_text='Small label, e.g. "NLP · Explainable AI".')
    year = models.PositiveIntegerField(null=True, blank=True, help_text="Year of the first commit. Empty = hidden.")
    is_featured = models.BooleanField(default=False, verbose_name="Featured",
                                      help_text="One of the six shown on the home page.")
    is_published = models.BooleanField(default=True, verbose_name="Published")
    needs_details = models.BooleanField(
        default=False, help_text="Shows a 'details to be added' placeholder page.")
    sort_order = models.PositiveIntegerField(default=0)

    # Case-study body. Lists are JSON so the admin stays simple; each entry
    # is one paragraph / bullet / step, exactly like the old projects.json.
    overview = models.JSONField(default=list, blank=True,
                                help_text='Paragraphs, e.g. ["First paragraph.", "Second paragraph."]')
    highlights = models.JSONField(default=list, blank=True,
                                  help_text='Key numbers, e.g. [{"value": "99.9%", "label": "test accuracy"}]')
    features = models.JSONField(default=list, blank=True,
                                help_text='One bullet per entry, e.g. ["Does X", "Does Y"]')
    how_it_works = models.JSONField(default=list, blank=True,
                                    help_text='Steps, e.g. [{"title": "Prepare data", "text": "..."}]')
    limitations = models.JSONField(default=list, blank=True)
    stack = models.JSONField(default=list, blank=True, help_text='e.g. ["Python", "Django", "MySQL"]')
    tags = models.JSONField(default=list, blank=True, help_text="First three tags show on the card.")
    screenshots = models.JSONField(
        default=list, blank=True,
        help_text='Static paths, e.g. [{"src": "img/projects/shots/x-1.webp", "alt": "...", "caption": "..."}]')

    repo_url = models.URLField(blank=True, verbose_name="Repository URL")
    demo_url = models.URLField(blank=True, verbose_name="Live demo URL")
    credit = models.CharField(max_length=255, blank=True)
    team = models.CharField(max_length=255, blank=True)
    art = models.CharField(max_length=60, blank=True,
                           help_text="Interactive illustration key (featured projects only).")
    cover_image = models.ImageField(upload_to="projects/covers/", blank=True, null=True,
                                    help_text="Optional. Empty = the generated illustration in static/img/projects/<slug>.svg.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category__sort_order", "-is_featured", "-year", "sort_order", "title"]

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse("project_detail", args=[self.slug])

    @property
    def art_class(self):
        return ART_CLASSES.get(self.art, "art-cover")

    @property
    def cover_url(self):
        if self.cover_image:
            return self.cover_image.url
        return static(f"img/projects/{self.slug}.svg")

    @property
    def search_text(self):
        parts = [self.title, self.kind, self.category.name,
                 " ".join(self.tags or []), " ".join(self.stack or []), self.summary]
        return " ".join(parts).lower()


def note_upload_path(instance, filename):
    return f"notes/{pathlib.Path(filename).name}"


class Note(models.Model):
    """A downloadable note/resource, or a link to one. Upload in the admin."""

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=80, default="General")
    tags = models.JSONField(default=list, blank=True)
    date = models.DateField(null=True, blank=True)
    file = models.FileField(upload_to=note_upload_path, blank=True, null=True)
    external_url = models.URLField(blank=True, help_text="Use instead of a file for outside links.")
    is_sample = models.BooleanField(default=False, help_text="Sample placeholder: buttons stay disabled.")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return self.title

    def clean(self):
        if not self.file and not self.external_url and not self.is_sample:
            raise ValidationError("Add either a file or an external URL (or tick Sample).")

    @property
    def category_slug(self):
        return slugify(self.category) or "general"

    @property
    def target_url(self):
        if self.file:
            return self.file.url
        return self.external_url

    @property
    def _extension(self):
        name = self.file.name if self.file else self.external_url
        return pathlib.PurePosixPath(name or "").suffix.lower().lstrip(".")

    @property
    def type_badge(self):
        if not self.file and self.external_url and self._extension not in NOTE_TYPES:
            return "LINK"
        return NOTE_TYPES.get(self._extension, (self._extension.upper()[:5] or "FILE", "file"))[0]

    @property
    def type_group(self):
        if not self.file and self.external_url and self._extension not in NOTE_TYPES:
            return "link"
        return NOTE_TYPES.get(self._extension, ("FILE", "file"))[1]

    @property
    def file_size(self):
        if not self.file:
            return ""
        try:
            size = self.file.size
        except (OSError, ValueError):
            return ""
        if size < 1024:
            return f"{size} B"
        if size < 1024 * 1024:
            return f"{round(size / 1024)} KB"
        return f"{size / (1024 * 1024):.1f} MB"

    @property
    def search_text(self):
        return " ".join([self.title, self.description, self.category,
                         " ".join(self.tags or []), self.type_badge]).lower()


class ContactMessage(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField()
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} <{self.email}> — {self.created_at:%d %b %Y}"
