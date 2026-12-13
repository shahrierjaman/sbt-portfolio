from .models import SiteProfile


def site_profile(request):
    """`profile` is available in every template (header, footer, preloader)."""
    try:
        return {"profile": SiteProfile.current()}
    except Exception:  # database not migrated yet: use model defaults
        return {"profile": SiteProfile()}
