from django.urls import path

from . import panel_views, views

urlpatterns = [
    path("", views.home, name="home"),
    path("projects/", views.project_list, name="project_list"),
    path("projects/<slug:slug>/", views.project_detail, name="project_detail"),
    path("notes/", views.note_list, name="note_list"),
    path("contact/", views.contact, name="contact"),
    path("robots.txt", views.robots_txt, name="robots"),
    # Custom website admin panel (CRUD for all tables)
    path("panel/login/", panel_views.panel_login, name="panel_login"),
    path("panel/logout/", panel_views.panel_logout, name="panel_logout"),
    path("panel/", panel_views.dashboard, name="panel_dashboard"),
    path("panel/profile/", panel_views.profile_edit, name="panel_profile"),
    path("panel/<str:table>/", panel_views.table_list, name="panel_list"),
    path("panel/<str:table>/add/", panel_views.table_create, name="panel_create"),
    path("panel/<str:table>/<int:pk>/", panel_views.table_detail, name="panel_detail"),
    path("panel/<str:table>/<int:pk>/edit/", panel_views.table_edit, name="panel_edit"),
    path("panel/<str:table>/<int:pk>/delete/", panel_views.table_delete, name="panel_delete"),
    path("panel/<str:table>/<int:pk>/toggle/<str:field>/", panel_views.table_toggle, name="panel_toggle"),
]
