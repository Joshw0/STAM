
from django.contrib import admin

from .models import (
    Game,
    GameGenre,
    GamePlatform,
    GameGalleryImage,
    GameInstaller,
)


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "category",
        "regular_price",
        "discount_percentage",
        "status",
        "created_at",
    )

    search_fields = ("title", "developer", "publisher")
    list_filter = ("status", "category", "is_active")
    prepopulated_fields = {"slug": ("title",)}


admin.site.register(GameGenre)
admin.site.register(GamePlatform)
admin.site.register(GameGalleryImage)
admin.site.register(GameInstaller)

