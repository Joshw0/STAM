
from django.conf import settings
from django.db import models
from django.utils.text import slugify
import os
import uuid
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
    FileExtensionValidator,
)


class CustomerAccountState(models.Model):

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        RESTRICTED = "restricted", "Restricted"
        DEACTIVATED = "deactivated", "Deactivated"

    customer = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="admin_account_state"
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True
    )

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "customer_account_states"

    def __str__(self):
        return f"{self.customer.username} - {self.status}"


class CustomerAccountAuditLog(models.Model):

    class Action(models.TextChoices):
        ACTIVATE = "activate", "Activate"
        RESTRICT = "restrict", "Restrict"
        DEACTIVATE = "deactivate", "Deactivate"

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="admin_account_logs"
    )

    # Optional database admin reference.
    # Custom environment-based admins do not have a User record.
    admin = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="customer_moderation_actions",
        null=True,
        blank=True
    )

    # Email of the admin who performed the action.
    admin_email = models.EmailField(
        max_length=254,
        blank=True,
        default=""
    )

    action = models.CharField(
        max_length=20,
        choices=Action.choices
    )

    previous_status = models.CharField(max_length=20)

    new_status = models.CharField(max_length=20)

    reason = models.TextField()

    internal_note = models.TextField(
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True
    )

    class Meta:
        db_table = "customer_account_audit_logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["customer", "-created_at"]
            )
        ]

    def __str__(self):
        return f"{self.action}: {self.customer.username}"



class GameCategory(models.Model):

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        INACTIVE = "inactive", "Inactive"

    name = models.CharField(
        max_length=40,
        unique=True
    )

    slug = models.SlugField(
        max_length=60,
        unique=True
    )

    description = models.TextField(
        blank=True,
        default=""
    )

    image = models.ImageField(
        upload_to="categories/",
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = "game_categories"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def save(self, *args, **kwargs):
        self.name = self.name.strip()

        if not self.slug:
            self.slug = slugify(self.name)

        self.slug = slugify(self.slug)

        super().save(*args, **kwargs)

    @property
    def games_count(self):
        """
        Future Game model should use:
        category = ForeignKey(
            GameCategory,
            related_name="games",
            on_delete=models.PROTECT
        )
        """
        games = getattr(self, "games", None)

        if games is not None:
            return games.count()

        return 0

    def __str__(self):
        return self.name




def game_cover_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    return f"games/{instance.slug}/cover/{uuid.uuid4().hex}{ext}"


def game_banner_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    return f"games/{instance.slug}/banner/{uuid.uuid4().hex}{ext}"


def game_gallery_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    return f"games/gallery/{uuid.uuid4().hex}{ext}"


def game_installer_upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()

    return (
        f"private/game-installers/"
        f"{instance.game.slug}/"
        f"{uuid.uuid4().hex}{ext}"
    )


class GameGenre(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Game Genre"
        verbose_name_plural = "Game Genres"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class GamePlatform(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Game(models.Model):

    class PublicationStatus(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        ARCHIVED = "archived", "Archived"

    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)

    short_description = models.CharField(max_length=300)
    full_description = models.TextField(blank=True)

    developer = models.CharField(max_length=150)
    publisher = models.CharField(max_length=150, blank=True)

    release_date = models.DateField(null=True, blank=True)

    category = models.ForeignKey(
        "stamadmin.GameCategory",
        on_delete=models.PROTECT,
        related_name="games"
    )

    genres = models.ManyToManyField(
        GameGenre,
        related_name="games",
        blank=True
    )

    platforms = models.ManyToManyField(
        GamePlatform,
        related_name="games",
        blank=True
    )

    cover_image = models.ImageField(
        upload_to=game_cover_upload_path,
        null=True,
        blank=True
    )

    banner_image = models.ImageField(
        upload_to=game_banner_upload_path,
        null=True,
        blank=True
    )

    regular_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    discount_percentage = models.PositiveSmallIntegerField(
        default=0,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(100)
        ]
    )

    minimum_requirements = models.TextField(blank=True)
    recommended_requirements = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=PublicationStatus.choices,
        default=PublicationStatus.DRAFT
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "is_active"]),
            models.Index(fields=["title"]),
            models.Index(fields=["created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)
            unique_slug = base_slug
            counter = 1

            while Game.objects.filter(slug=unique_slug).exclude(pk=self.pk).exists():
                unique_slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = unique_slug

        super().save(*args, **kwargs)

    @property
    def discounted_price(self):
        discount = self.regular_price * self.discount_percentage / 100
        return self.regular_price - discount

    def __str__(self):
        return self.title


class GameGalleryImage(models.Model):
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name="gallery_images"
    )

    image = models.ImageField(upload_to=game_gallery_upload_path)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.game.title} - Gallery"


class GameInstaller(models.Model):
    """
    Installer metadata for a game.
    Store the actual file in private storage, not public MEDIA_URL.
    """

    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name="installers"
    )

    file = models.FileField(
        upload_to=game_installer_upload_path,
        validators=[
            FileExtensionValidator(
                allowed_extensions=["zip", "7z", "rar"]
            )
        ]
    )

    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveBigIntegerField(default=0)

    version = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.game.title} - {self.original_filename}"

