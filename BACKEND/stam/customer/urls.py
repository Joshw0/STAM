from django.urls import path
from . import views

urlpatterns = [
    path(
        "games/",
        views.game_list,
        name="customer-game-list"
    ),

    path(
        "games/<slug:slug>/",
        views.game_detail,
        name="customer-game-detail"
    ),

    path(
        "games/<slug:slug>/similar/",
        views.similar_games,
        name="customer-similar-games"
    ),

path(
    "games/<slug:slug>/reviews/",
    views.game_reviews,
    name="customer-game-reviews"
),

path(
    "games/<slug:slug>/reviews/",
    views.game_review_list,
    name="customer-game-review-list"
),


path(
    "reviews/<int:review_id>/",
    views.manage_game_review,
    name="customer-manage-review"
),

path(
    "store-filters/",
    views.store_filters,
    name="customer-store-filters"
),


# =====================================================
# CUSTOMER CART
# =====================================================

path(
    "cart/",
    views.customer_cart,
    name="customer-cart"
),

path(
    "cart/add/",
    views.add_to_cart,
    name="add-to-cart"
),

path(
    "cart/remove/<int:item_id>/",
    views.remove_from_cart,
    name="remove-from-cart"
),

path(
    "cart/clear/",
    views.clear_cart,
    name="clear-cart"
),

path(
    "categories/",
    views.customer_category_list,
    name="customer-category-list"
),


# =====================================================
# CUSTOMER WISHLIST
# =====================================================

path(
    "wishlist/",
    views.customer_wishlist,
    name="customer-wishlist"
),

path(
    "wishlist/add/",
    views.add_to_wishlist,
    name="add-to-wishlist"
),

path(
    "wishlist/remove/<int:item_id>/",
    views.remove_from_wishlist,
    name="remove-from-wishlist"
),

path(
    "wishlist/move-to-cart/<int:item_id>/",
    views.move_wishlist_to_cart,
    name="move-wishlist-to-cart"
),

]