"""Forms for the custom website admin panel (/panel/)."""
from django import forms
from django.contrib.auth import get_user_model

from .models import Category, ContactMessage, Note, Project, SiteProfile

User = get_user_model()

TEXTAREA = forms.Textarea(attrs={"rows": 4, "class": "form-control"})
JSON_WIDGET = forms.Textarea(attrs={"rows": 5, "class": "form-control font-monospace", "spellcheck": "false"})


class StyledModelForm(forms.ModelForm):
    """Bootstrap classes on every field, JSON fields edited as JSON text."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for name, field in self.fields.items():
            widget = field.widget
            if isinstance(widget, forms.CheckboxInput):
                widget.attrs.setdefault("class", "form-check-input")
            elif isinstance(widget, (forms.Select, forms.SelectMultiple)):
                widget.attrs.setdefault("class", "form-select")
            elif not isinstance(widget, forms.HiddenInput):
                widget.attrs.setdefault("class", "form-control")



class SiteProfileForm(StyledModelForm):
    class Meta:
        model = SiteProfile
        fields = "__all__"


class CategoryForm(StyledModelForm):
    class Meta:
        model = Category
        fields = "__all__"


class ProjectForm(StyledModelForm):
    json_fields = ["overview", "highlights", "features", "how_it_works",
                   "limitations", "stack", "tags", "screenshots"]

    class Meta:
        model = Project
        exclude = ["created_at", "updated_at"]
        widgets = {name: JSON_WIDGET for name in
                   ["overview", "highlights", "features", "how_it_works",
                    "limitations", "stack", "tags", "screenshots"]}
        help_texts = {
            "overview": 'JSON list of paragraphs. Example: ["First paragraph.", "Second paragraph."]',
            "highlights": 'JSON list. Example: [{"value": "~99%", "label": "test accuracy"}]',
            "features": 'JSON list. Example: ["Does X", "Does Y"]',
            "how_it_works": 'JSON list. Example: [{"title": "Step 1", "text": "What happens"}]',
            "stack": 'JSON list. Example: ["Python", "Django", "MySQL"]',
            "tags": 'JSON list. Example: ["NLP", "Streamlit"] — first three show on the card.',
        }


class NoteForm(StyledModelForm):
    json_fields = ["tags"]

    class Meta:
        model = Note
        exclude = ["created_at"]
        widgets = {"tags": JSON_WIDGET,
                   "date": forms.DateInput(attrs={"type": "date"})}
        help_texts = {"tags": 'JSON list. Example: ["machine learning", "cheat sheet"]'}


class ContactMessageForm(StyledModelForm):
    class Meta:
        model = ContactMessage
        exclude = ["created_at"]


class PanelUserForm(StyledModelForm):
    password = forms.CharField(
        required=False, widget=forms.PasswordInput(render_value=False),
        help_text="Leave empty to keep the current password. Required for a new user.")

    class Meta:
        model = User
        fields = ["username", "email", "first_name", "last_name",
                  "is_active", "is_staff", "is_superuser", "password"]

    def clean(self):
        cleaned = super().clean()
        if not self.instance.pk and not cleaned.get("password"):
            self.add_error("password", "Set a password for the new user.")
        return cleaned

    def save(self, commit=True):
        user = super().save(commit=False)
        password = self.cleaned_data.get("password")
        if password:
            user.set_password(password)
        if commit:
            user.save()
        return user
