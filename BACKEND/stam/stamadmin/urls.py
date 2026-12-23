
from django.urls import path

from . import views


urlpatterns = [

    path(
        "customers/",
        views.customer_list,
        name="admin-customer-list"
    ),

    path(
        "customers/stats/",
        views.customer_stats,
        name="admin-customer-stats"
    ),

    path(
        "customers/<int:customer_id>/",
        views.customer_detail,
        name="admin-customer-detail"
    ),

    path(
        "customers/<int:customer_id>/history/",
        views.customer_history,
        name="admin-customer-history"
    ),

    path(
        "customers/<int:customer_id>/action/",
        views.customer_account_action,
        name="admin-customer-action"
    ),



    path(
        "categories/",
        views.category_list,
        name="admin-category-list"
    ),

    path(
        "categories/create/",
        views.category_create,
        name="admin-category-create"
    ),

    path(
        "categories/<int:category_id>/",
        views.category_detail,
        name="admin-category-detail"
    ),

    path(
        "categories/<int:category_id>/update/",
        views.category_update,
        name="admin-category-update"
    ),

    path(
        "categories/<int:category_id>/delete/",
        views.category_delete,
        name="admin-category-delete"
    ),


    path(
        "categories/<int:category_id>/soft-delete/",
        views.category_soft_delete,
        name="admin-category-soft-delete"
    ),

    path(
        "categories/<int:category_id>/restore/",
        views.category_restore,
        name="admin-category-restore"
    ),

    path(
    "categories/<int:category_id>/games/",
    views.category_games,
    name="admin-category-games"
),


    path("games/create/", views.create_game, name="create-game"),


path("games/", views.manage_games, name="manage-games"),

path(
    "games/<int:game_id>/visibility/",
    views.toggle_game_visibility,
    name="toggle-game-visibility"
),

path(
    "games/<int:game_id>/delete/",
    views.delete_game,
    name="delete-game"
),

path(
    "games/<int:game_id>/",
    views.edit_game,
    name="edit-game"
),

path(
    "games/form-options/",
    views.game_form_options,
    name="game-form-options"
),

]
