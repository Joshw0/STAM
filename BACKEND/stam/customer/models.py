
from django.conf import settings
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator

from stamadmin.models import Game


class CustomerReview(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="game_reviews"
    )

    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name="customer_reviews"
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )

    title = models.CharField(
        max_length=150,
        blank=True
    )

    comment = models.TextField()

    # Updated by backend only after verifying a purchase.
    verified_purchase = models.BooleanField(
        default=False,
        editable=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-created_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["user", "game"],
                name="unique_customer_game_review"
            )
        ]

        indexes = [
            models.Index(
                fields=["game", "-created_at"],
                name="review_game_created_idx"
            ),
            models.Index(
                fields=["game", "rating"],
                name="review_game_rating_idx"
            ),
        ]

    def __str__(self):
        return f"{self.user} - {self.game.title} ({self.rating}/5)"





# =====================================================
# CUSTOMER CART
# =====================================================

class Cart(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="shopping_cart"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Cart - {self.user.username}"

    @property
    def total_items(self):
        return self.items.count()


class CartItem(models.Model):

    cart = models.ForeignKey(
        Cart,
        on_delete=models.CASCADE,
        related_name="items"
    )

    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name="cart_items"
    )

    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["cart", "game"],
                name="unique_game_in_customer_cart"
            )
        ]

    def __str__(self):
        return f"{self.game.title} - {self.cart.user.username}"


# =====================================================
# CUSTOMER WISHLIST
# =====================================================

class Wishlist(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_wishlist"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Wishlist - {self.user.username}"

    @property
    def total_items(self):
        return self.items.count()


class WishlistItem(models.Model):

    wishlist = models.ForeignKey(
        Wishlist,
        on_delete=models.CASCADE,
        related_name="items"
    )

    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name="wishlist_items"
    )

    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added_at"]

        constraints = [
            models.UniqueConstraint(
                fields=["wishlist", "game"],
                name="unique_game_in_customer_wishlist"
            )
        ]

    def __str__(self):
        return f"{self.game.title} - {self.wishlist.user.username}"