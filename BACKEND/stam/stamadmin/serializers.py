
from django.contrib.auth import get_user_model

from rest_framework import serializers
from django.utils.text import slugify

from .models import (
    CustomerAccountState,
    CustomerAccountAuditLog,
    GameCategory,
    Game,
    GameGenre,
    GamePlatform,
    GameGalleryImage,
    GameInstaller,
)




User = get_user_model()



class AdminCustomerListSerializer(serializers.ModelSerializer):

    full_name = serializers.SerializerMethodField()
    profile_image = serializers.SerializerMethodField()
    account_status = serializers.SerializerMethodField()
    customer_id = serializers.SerializerMethodField()

    class Meta:
        model = User

        fields = [
            "id",
            "customer_id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "profile_image",
            "date_joined",
            "is_active",
            "account_status",
        ]

    def get_full_name(self, obj):

        profile = getattr(
            obj,
            "customer_profile",
            None
        )

        if profile and profile.full_name:
            return profile.full_name

        return obj.get_full_name() or obj.username

    def get_profile_image(self, obj):

        profile = getattr(
            obj,
            "customer_profile",
            None
        )

        if profile and profile.profile_image:

            request = self.context.get("request")

            image_url = profile.profile_image.url

            if request:
                return request.build_absolute_uri(image_url)

            return image_url

        return None

    def get_customer_id(self, obj):
        return f"CUS-{obj.pk:05d}"

    def get_account_status(self, obj):

        if not obj.is_active:
            return "inactive"

        state = getattr(
            obj,
            "admin_account_state",
            None
        )

        if state:
            return state.status

        return "active"


class AdminCustomerDetailSerializer(
    AdminCustomerListSerializer
):
    class Meta(AdminCustomerListSerializer.Meta):
        fields = AdminCustomerListSerializer.Meta.fields + [
            "last_login",
        ]


class CustomerModerationSerializer(serializers.Serializer):

    action = serializers.ChoiceField(
        choices=[
            "activate",
            "restrict",
            "deactivate"
        ]
    )

    reason = serializers.CharField(
        min_length=5,
        max_length=1000
    )

    internal_note = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000
    )


class CustomerAuditLogSerializer(serializers.ModelSerializer):

    admin_username = serializers.CharField(
        source="admin.username",
        read_only=True
    )

    class Meta:
        model = CustomerAccountAuditLog

        fields = [
            "id",
            "action",
            "previous_status",
            "new_status",
            "reason",
            "internal_note",
            "admin_username",
            "created_at",
        ]





class GameCategorySerializer(serializers.ModelSerializer):

    games_count = serializers.IntegerField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = GameCategory

        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "image_url",
            "status",
            "games_count",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "games_count",
            "image_url",
        ]

        extra_kwargs = {
            "slug": {
                "required": False,
                "allow_blank": True,
            },
        }

    def get_image_url(self, obj):

        if not obj.image:
            return None

        request = self.context.get("request")
        image_url = obj.image.url

        if request:
            return request.build_absolute_uri(image_url)

        return image_url

    def validate_name(self, value):

        value = value.strip()

        if len(value) < 2:
            raise serializers.ValidationError(
                "Category name must contain at least 2 characters."
            )

        if len(value) > 40:
            raise serializers.ValidationError(
                "Category name cannot exceed 40 characters."
            )

        queryset = GameCategory.objects.filter(
            name__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "A category with this name already exists."
            )

        return value

    def validate_slug(self, value):

        value = slugify(value)

        if not value:
            raise serializers.ValidationError(
                "Please provide a valid category slug."
            )

        queryset = GameCategory.objects.filter(
            slug__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "This category slug is already in use."
            )

        return value

    def validate_image(self, value):

        if not value:
            return value

        allowed_extensions = [
            ".jpg",
            ".jpeg",
            ".png",
            ".webp",
        ]

        extension = (
            "." + value.name.rsplit(".", 1)[-1].lower()
            if "." in value.name
            else ""
        )

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only JPG, JPEG, PNG and WebP images are allowed."
            )

        if value.size > 2 * 1024 * 1024:
            raise serializers.ValidationError(
                "Image size cannot exceed 2 MB."
            )

        return value

    def validate(self, attrs):

        name = attrs.get(
            "name",
            self.instance.name if self.instance else ""
        )

        slug = attrs.get("slug")

        if not slug and not self.instance:
            attrs["slug"] = slugify(name)

        return attrs





class GameGenreSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameGenre
        fields = ["id", "name", "slug"]


class GamePlatformSerializer(serializers.ModelSerializer):
    class Meta:
        model = GamePlatform
        fields = ["id", "name", "slug"]


class GameGalleryImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameGalleryImage
        fields = ["id", "image", "created_at"]
        read_only_fields = ["id", "created_at"]


class GameInstallerSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameInstaller
        fields = [
            "id",
            "original_filename",
            "file_size",
            "version",
            "is_active",
            "uploaded_at",
        ]
        read_only_fields = fields


class GameCreateUpdateSerializer(serializers.ModelSerializer):

    gallery_images = serializers.ListField(
        child=serializers.ImageField(),
        required=False,
        write_only=True
    )

    installer_file = serializers.FileField(
        required=False,
        write_only=True
    )

    installer_version = serializers.CharField(
        required=False,
        allow_blank=True
    )

    genre_ids = serializers.PrimaryKeyRelatedField(
        queryset=GameGenre.objects.filter(is_active=True),
        many=True,
        source="genres",
        required=False
    )

    platform_ids = serializers.PrimaryKeyRelatedField(
        queryset=GamePlatform.objects.filter(is_active=True),
        many=True,
        source="platforms",
        required=False
    )

    class Meta:
        model = Game
        fields = [
            "id",
            "title",
            "short_description",
            "full_description",
            "developer",
            "publisher",
            "release_date",
            "category",
            "genre_ids",
            "platform_ids",
            "cover_image",
            "banner_image",
            "gallery_images",
            "regular_price",
            "discount_percentage",
            "minimum_requirements",
            "recommended_requirements",
            "status",
            "installer_file",
            "installer_version",
        ]

    def validate_category(self, value):
        if value.status != "active":
            raise serializers.ValidationError(
                "Selected category is inactive."
            )

        return value

    def validate(self, attrs):
        installer = attrs.get("installer_file")

        if installer:
            max_size = 10 * 1024 * 1024 * 1024

            if installer.size > max_size:
                raise serializers.ValidationError({
                    "installer_file": "Installer file cannot exceed 10 GB."
                })

            allowed_extensions = {".zip", ".7z", ".rar"}
            import os

            ext = os.path.splitext(installer.name)[1].lower()

            if ext not in allowed_extensions:
                raise serializers.ValidationError({
                    "installer_file": "Only ZIP, 7Z and RAR files are supported."
                })

        return attrs

    def create(self, validated_data):

        gallery_images = validated_data.pop("gallery_images", [])
        installer_file = validated_data.pop("installer_file", None)
        installer_version = validated_data.pop("installer_version", "")

        genres = validated_data.pop("genres", [])
        platforms = validated_data.pop("platforms", [])

        from django.db import transaction

        with transaction.atomic():

            game = Game.objects.create(**validated_data)

            game.genres.set(genres)
            game.platforms.set(platforms)

            for image in gallery_images:
                GameGalleryImage.objects.create(
                    game=game,
                    image=image
                )

            if installer_file:
                GameInstaller.objects.create(
                    game=game,
                    file=installer_file,
                    original_filename=installer_file.name,
                    file_size=installer_file.size,
                    version=installer_version,
                )

        return game

    
    def update(self, instance, validated_data):

        from django.db import transaction

        gallery_images = validated_data.pop("gallery_images", None)
        installer_file = validated_data.pop("installer_file", None)
        installer_version = validated_data.pop("installer_version", "")

        genres = validated_data.pop("genres", None)
        platforms = validated_data.pop("platforms", None)

        with transaction.atomic():

            # Update normal game fields
            for attr, value in validated_data.items():
                setattr(instance, attr, value)

            instance.save()

            # Update genres only if provided
            if genres is not None:
                instance.genres.set(genres)

            # Update platforms only if provided
            if platforms is not None:
                instance.platforms.set(platforms)

            # Add new gallery images without deleting existing ones
            if gallery_images is not None:
                for image in gallery_images:
                    GameGalleryImage.objects.create(
                        game=instance,
                        image=image
                    )

            # Replace installer if a new file is uploaded
            if installer_file:
                GameInstaller.objects.filter(
                    game=instance,
                    is_active=True
                ).update(is_active=False)

                GameInstaller.objects.create(
                    game=instance,
                    file=installer_file,
                    original_filename=installer_file.name,
                    file_size=installer_file.size,
                    version=installer_version,
                )

        return instance






class GameListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    final_price = serializers.DecimalField(
        source="discounted_price",
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Game
        fields = [
            "id",
            "title",
            "slug",
            "cover_image",
            "category",
            "category_name",
            "regular_price",
            "discount_percentage",
            "final_price",
            "status",
            "is_active",
            "created_at",
        ]




class GameCategoryOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameCategory
        fields = ["id", "name"]


class GameFormOptionsSerializer(serializers.Serializer):
    categories = GameCategoryOptionSerializer(many=True)
    genres = GameGenreSerializer(many=True)
    platforms = GamePlatformSerializer(many=True)

