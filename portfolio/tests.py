from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from .models import ContactMessage, Note, Project


class PortfolioTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_portfolio", verbosity=0)

    def test_seed_loaded_everything(self):
        self.assertEqual(Project.objects.count(), 25)
        self.assertEqual(Project.objects.filter(is_featured=True).count(), 6)
        self.assertEqual(Note.objects.count(), 3)

    def test_home_has_preloader_and_count(self):
        response = self.client.get(reverse("home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "data-preloader")
        self.assertContains(response, "The Geometry of Intelligence")
        self.assertContains(response, 'class="btn-count">25<')

    def test_project_list_and_detail(self):
        response = self.client.get(reverse("project_list"))
        self.assertContains(response, "Fake News Detector")
        self.assertContains(response, 'data-filter="ai-ml"')
        detail = self.client.get(reverse("project_detail", args=["fake-news-detector"]))
        self.assertEqual(detail.status_code, 200)
        self.assertContains(detail, "Key numbers")
        self.assertContains(detail, "More projects")

    def test_notes_page(self):
        response = self.client.get(reverse("note_list"))
        self.assertContains(response, "Notes and resources")
        self.assertContains(response, "Sample")

    def test_contact_message_is_saved(self):
        response = self.client.post(reverse("contact"), {
            "name": "Test Visitor", "email": "visitor@example.com",
            "message": "Hello, I liked your portfolio projects.",
        })
        self.assertEqual(response.status_code, 302)
        self.assertEqual(ContactMessage.objects.count(), 1)

    def test_contact_honeypot_is_dropped(self):
        self.client.post(reverse("contact"), {
            "name": "Bot", "email": "bot@example.com",
            "message": "spam spam spam spam", "website": "http://spam.example",
        })
        self.assertEqual(ContactMessage.objects.count(), 0)


class PanelTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_portfolio", verbosity=0)
        from django.contrib.auth import get_user_model
        cls.admin = get_user_model().objects.create_superuser(
            username="owner", email="owner@example.com", password="test-pass-123")

    def test_panel_requires_login(self):
        response = self.client.get(reverse("panel_dashboard"))
        self.assertEqual(response.status_code, 302)
        self.assertIn("/panel/login/", response.url)

    def test_panel_login_and_dashboard(self):
        response = self.client.post(reverse("panel_login"),
                                    {"username": "owner", "password": "test-pass-123"})
        self.assertEqual(response.status_code, 302)
        dash = self.client.get(reverse("panel_dashboard"))
        self.assertContains(dash, "Dashboard")
        self.assertContains(dash, "25")

    def test_panel_crud_category_and_note(self):
        self.client.force_login(self.admin)
        # Create
        r = self.client.post(reverse("panel_create", args=["categories"]), {
            "slug": "test-cat", "name": "Test Category", "short_name": "Test",
            "blurb": "x", "sort_order": 9})
        self.assertEqual(r.status_code, 302)
        from .models import Category
        cat = Category.objects.get(slug="test-cat")
        # Edit
        r = self.client.post(reverse("panel_edit", args=["categories", cat.pk]), {
            "slug": "test-cat", "name": "Renamed", "short_name": "Test",
            "blurb": "y", "sort_order": 9})
        self.assertEqual(r.status_code, 302)
        cat.refresh_from_db(); self.assertEqual(cat.name, "Renamed")
        # Detail + delete
        self.assertEqual(self.client.get(
            reverse("panel_detail", args=["categories", cat.pk])).status_code, 200)
        r = self.client.post(reverse("panel_delete", args=["categories", cat.pk]))
        self.assertEqual(r.status_code, 302)
        self.assertFalse(Category.objects.filter(slug="test-cat").exists())

    def test_panel_lists_all_tables_and_profile(self):
        self.client.force_login(self.admin)
        for table in ["projects", "categories", "notes", "messages", "users"]:
            self.assertEqual(self.client.get(
                reverse("panel_list", args=[table])).status_code, 200, table)
        self.assertEqual(self.client.get(reverse("panel_profile")).status_code, 200)

    def test_notes_sample_button_is_clear(self):
        response = self.client.get(reverse("note_list"))
        self.assertContains(response, "Sample only")
        self.assertContains(response, "No file yet")
        self.assertNotContains(response, 'btn-ink btn-sm disabled')


class HomeFeaturedFromDatabaseTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_portfolio", verbosity=0)

    def test_renaming_project_in_panel_updates_home_page(self):
        from .models import Project
        project = Project.objects.get(slug="fake-news-detector")
        project.title = "Fake News Detect"
        project.save()
        home = self.client.get(reverse("home"))
        self.assertContains(home, "Fake News Detect")
        self.assertNotContains(home, "Fake News Detector")
