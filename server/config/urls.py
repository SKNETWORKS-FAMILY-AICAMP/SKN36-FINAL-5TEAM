from django.urls import path

from librarian.views import librarian, page, page_file

urlpatterns = [
    path("", page),
    path("api/librarian", librarian),
    path("<path:path>", page_file),
]
