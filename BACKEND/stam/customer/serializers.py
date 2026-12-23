
from rest_framework import serializers

from stamadmin.models import Game,GameGalleryImage
from stamadmin.models import GameCategory, GameGenre, GamePlatform

from decimal import Decimal

from .models import (
    CustomerReview,
    Cart,
    CartItem,
    Wishlist,
    WishlistItem,
)


class CustomerGameListSerializer(serializers.ModelSerializer):
    category = serializers.CharField(
        source="category.name",
        read_only=True
    )

    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True
    )

    genres = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name"
    )

    platforms = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name"
    )

    cover_image = serializers.SerializerMethodField()
    banner_image = serializers.SerializerMethodField()
    discounted_price = serializers.DecimalField(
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
            "short_description",
            "developer",
            "category",
            "category_slug",
            "genres",
            "platforms",
            "cover_image",
            "banner_image",
            "regular_price",
            "discount_percentage",
            "discounted_price",
            "release_date",
        ]

    def get_cover_image(self, obj):
        request = self.context.get("request")

        if not obj.cover_image:
            return None

        url = obj.cover_image.url

        return request.build_absolute_uri(url) if request else url

    def get_banner_image(self, obj):
        request = self.context.get("request")

        if not obj.banner_image:
            return None

        url = obj.banner_image.url

        return request.build_absolute_uri(url) if request else url




class CustomerGameGallerySerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = GameGalleryImage
        fields = ["id", "image", "created_at"]

    def get_image(self, obj):
        request = self.context.get("request")

        if not obj.image:
            return None

        url = obj.image.url

        return request.build_absolute_uri(url) if request else url


class CustomerGameDetailSerializer(serializers.ModelSerializer):
    category = serializers.CharField(
        source="category.name",
        read_only=True
    )

    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True
    )

    genres = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name"
    )

    platforms = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name"
    )

    cover_image = serializers.SerializerMethodField()
    banner_image = serializers.SerializerMethodField()

    gallery_images = CustomerGameGallerySerializer(
        many=True,
        read_only=True
    )

    discounted_price = serializers.DecimalField(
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
            "short_description",
            "full_description",
            "developer",
            "publisher",
            "release_date",
            "category",
            "category_slug",
            "genres",
            "platforms",
            "cover_image",
            "banner_image",
            "gallery_images",
            "regular_price",
            "discount_percentage",
            "discounted_price",
            "minimum_requirements",
            "recommended_requirements",
        ]

    def get_cover_image(self, obj):
        request = self.context.get("request")

        if not obj.cover_image:
            return None

        url = obj.cover_image.url

        return request.build_absolute_uri(url) if request else url

    def get_banner_image(self, obj):
        request = self.context.get("request")

        if not obj.banner_image:
            return None

        url = obj.banner_image.url

        return request.build_absolute_uri(url) if request else url






class CustomerReviewSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = CustomerReview

        fields = [
            "id",
            "username",
            "rating",
            "title",
            "comment",
            "verified_purchase",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "username",
            "verified_purchase",
            "created_at",
            "updated_at",
        ]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )

        return value

    def validate_comment(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Review comment cannot be empty."
            )

        return value.strip()

    def validate_title(self, value):
        return value.strip()





class CustomerReviewListSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = CustomerReview

        fields = [
            "id",
            "username",
            "rating",
            "title",
            "comment",
            "verified_purchase",
            "created_at",
        ]

        read_only_fields = fields




class CustomerStoreCategorySerializer(serializers.ModelSerializer):

    games_count = serializers.IntegerField(read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = GameCategory
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image_url",
            "games_count",
        ]

    def get_image_url(self, obj):
        request = self.context.get("request")

        if not obj.image:
            return None

        url = obj.image.url

        return request.build_absolute_uri(url) if request else url


class CustomerStoreGenreSerializer(serializers.ModelSerializer):

    class Meta:
        model = GameGenre
        fields = ["id", "name", "slug"]


class CustomerStorePlatformSerializer(serializers.ModelSerializer):

    class Meta:
        model = GamePlatform
        fields = ["id", "name", "slug"]





# =====================================================
# CART AND WISHLIST HELPERS
# =====================================================

def get_visible_cart_items(obj):
    return obj.items.filter(
        game__is_active=True,
        game__status="published",
        game__category__status="active"
    ).select_related("game")


# =====================================================
# CART SERIALIZERS
# =====================================================

class CartItemSerializer(serializers.ModelSerializer):

    game = CustomerGameListSerializer(read_only=True)

    class Meta:
        model = CartItem
        fields = [
            "id",
            "game",
            "added_at",
        ]


class CartSerializer(serializers.ModelSerializer):

    items = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()
    subtotal = serializers.SerializerMethodField()
    total_discount = serializers.SerializerMethodField()
    final_total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = [
            "id",
            "items",
            "item_count",
            "subtotal",
            "total_discount",
            "final_total",
            "created_at",
            "updated_at",
        ]

    def get_items(self, obj):
        items = get_visible_cart_items(obj)

        return CartItemSerializer(
            items,
            many=True,
            context=self.context
        ).data

    def get_item_count(self, obj):
        return get_visible_cart_items(obj).count()

    def get_subtotal(self, obj):
        items = get_visible_cart_items(obj)

        return sum(
            (item.game.regular_price for item in items),
            Decimal("0.00")
        )

    def get_final_total(self, obj):
        items = get_visible_cart_items(obj)

        return sum(
            (item.game.discounted_price for item in items),
            Decimal("0.00")
        )

    def get_total_discount(self, obj):
        return self.get_subtotal(obj) - self.get_final_total(obj)


# =====================================================
# WISHLIST SERIALIZERS
# =====================================================

class WishlistItemSerializer(serializers.ModelSerializer):

    game = CustomerGameListSerializer(read_only=True)

    class Meta:
        model = WishlistItem
        fields = [
            "id",
            "game",
            "added_at",
        ]


class WishlistSerializer(serializers.ModelSerializer):

    items = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Wishlist
        fields = [
            "id",
            "items",
            "item_count",
            "created_at",
            "updated_at",
        ]

    def get_items(self, obj):
        items = obj.items.filter(
            game__is_active=True,
            game__status="published",
            game__category__status="active"
        ).select_related("game")

        return WishlistItemSerializer(
            items,
            many=True,
            context=self.context
        ).data

    def get_item_count(self, obj):
        return obj.items.filter(
            game__is_active=True,
            game__status="published",
            game__category__status="active"
        ).count()
