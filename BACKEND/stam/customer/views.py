
from decimal import Decimal, InvalidOperation
from rest_framework import status
from django.db.models import (
    Q,
    F,
    Count,
    Avg,
    Case,
    When,
    Value,
    IntegerField,
    ExpressionWrapper,
    DecimalField,
)

from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from stamadmin.models import Game
from .serializers import CustomerGameListSerializer,CustomerGameDetailSerializer
from .pagination import CustomerGamePagination

from django.db import IntegrityError, transaction
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsCustomerAccountAllowed
from .models import CustomerReview,Cart, CartItem, Wishlist, WishlistItem

from stamadmin.models import GameCategory, GameGenre, GamePlatform
from .serializers import (
    CustomerReviewSerializer,
    CustomerReviewListSerializer,
    CustomerStoreCategorySerializer,
    CustomerStoreGenreSerializer,
    CustomerStorePlatformSerializer,
    CartSerializer, 
    WishlistSerializer
)
from django.contrib.postgres.search import TrigramWordSimilarity


def get_decimal_param(request, name):
    value = request.query_params.get(name)

    if value in (None, ""):
        return None

    try:
        number = Decimal(value)

        if not number.is_finite() or number < 0:
            return None

        return number

    except (InvalidOperation, TypeError, ValueError):
        return None



@api_view(["GET"])
@permission_classes([AllowAny])
def game_list(request):

    games = (
        Game.objects
        .filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        )
        .select_related("category")
        .prefetch_related("genres", "platforms")
    )

    # Calculate discounted price in the database.
    discounted_price_expression = ExpressionWrapper(
        F("regular_price") *
        (Decimal("100") - F("discount_percentage")) /
        Decimal("100"),
        output_field=DecimalField(
            max_digits=12,
            decimal_places=2
        )
    )

    games = games.annotate(
        current_price=discounted_price_expression
    )

    # Search with fuzzy matching.
    search = request.query_params.get("search", "").strip()

    if search:
        games = games.annotate(
            search_similarity=TrigramWordSimilarity(
                search,
                "title"
            )
        ).filter(
            Q(search_similarity__gte=0.8) |
            Q(title__icontains=search) |
            Q(short_description__icontains=search) |
            Q(developer__icontains=search) |
            Q(publisher__icontains=search)
        )

    # Category filter (category slug)
    category = request.query_params.get("category", "").strip()

    if category:
        games = games.filter(category__slug=category)

    # Genre filter (genre slug)
    genre = request.query_params.get("genre", "").strip()

    if genre:
        games = games.filter(
            genres__slug=genre,
            genres__is_active=True
        )

    # Platform filter (platform slug)
    platform = request.query_params.get("platform", "").strip()

    if platform:
        games = games.filter(
            platforms__slug=platform,
            platforms__is_active=True
        )

    # Price filters use discounted price.
    min_price = get_decimal_param(request, "min_price")
    max_price = get_decimal_param(request, "max_price")

    if min_price is not None:
        games = games.filter(current_price__gte=min_price)

    if max_price is not None:
        games = games.filter(current_price__lte=max_price)

    # Discount filter
    min_discount = request.query_params.get("min_discount")

    if min_discount not in (None, ""):
        try:
            discount_value = int(min_discount)

            if 0 <= discount_value <= 100:
                games = games.filter(
                    discount_percentage__gte=discount_value
                )
        except (TypeError, ValueError):
            pass

    # Sorting
    ordering = request.query_params.get("ordering", "newest")

    ordering_options = {
        "newest": ("-created_at", "-id"),
        "price_low": ("current_price", "id"),
        "price_high": ("-current_price", "id"),
        "name_asc": ("title", "id"),
        "release_date": ("-release_date", "-id"),
    }

    selected_ordering = ordering_options.get(
        ordering,
        ordering_options["newest"]
    )

    # Show the most relevant search results first.
    if search:
        games = games.order_by(
            "-search_similarity",
            *selected_ordering
        )
    else:
        games = games.order_by(*selected_ordering)

    games = games.distinct()

    # Pagination
    paginator = CustomerGamePagination()
    page = paginator.paginate_queryset(games, request)

    serializer = CustomerGameListSerializer(
        page,
        many=True,
        context={"request": request}
    )

    return paginator.get_paginated_response({
        "success": True,
        "games": serializer.data,
    })





from django.shortcuts import get_object_or_404


@api_view(["GET"])
@permission_classes([AllowAny])
def game_detail(request, slug):

    game = get_object_or_404(
        Game.objects
        .filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        )
        .select_related("category")
        .prefetch_related(
            "genres",
            "platforms",
            "gallery_images",
        ),
        slug=slug
    )

    serializer = CustomerGameDetailSerializer(
        game,
        context={"request": request}
    )

    return Response({
        "success": True,
        "game": serializer.data
    })




@api_view(["GET"])
@permission_classes([AllowAny])
def similar_games(request, slug):

    current_game = get_object_or_404(
        Game.objects
        .filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        )
        .prefetch_related("genres"),
        slug=slug
    )

    # Get active genres of the current game
    genre_ids = list(
        current_game.genres
        .filter(is_active=True)
        .values_list("id", flat=True)
    )

    # Find similar games
    games = (
        Game.objects
        .filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        )
        .exclude(id=current_game.id)
        .filter(
            Q(category_id=current_game.category_id) |
            Q(genres__id__in=genre_ids)
        )
        .select_related("category")
        .prefetch_related("genres", "platforms")
        .annotate(
            shared_genres=Count(
                "genres",
                filter=Q(genres__id__in=genre_ids),
                distinct=True
            ),
            same_category=Case(
                When(
                    category_id=current_game.category_id,
                    then=Value(1)
                ),
                default=Value(0),
                output_field=IntegerField()
            )
        )
        .order_by(
            "-same_category",
            "-shared_genres",
            "-created_at"
        )
        .distinct()
    )

    # Return maximum 8 similar games
    games = games[:8]

    serializer = CustomerGameListSerializer(
        games,
        many=True,
        context={"request": request}
    )

    return Response({
        "success": True,
        "count": len(serializer.data),
        "games": serializer.data
    })






@api_view(["GET", "POST"])
def game_reviews(request, slug):

    game = get_object_or_404(
        Game.objects.filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        ),
        slug=slug
    )

    if request.method == "POST":

        permission = IsCustomerAccountAllowed()

        if not request.user or not request.user.is_authenticated:
            return Response(
                {"success": False, "message": "Authentication required."},
                status=401
            )

        if not permission.has_permission(request, None):
            return Response(
                {"success": False, "message": "Your account is not allowed to review."},
                status=403
            )

        serializer = CustomerReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                review = serializer.save(
                    user=request.user,
                    game=game
                )
        except IntegrityError:
            return Response(
                {
                    "success": False,
                    "message": "You have already reviewed this game."
                },
                status=400
            )

        return Response(
            {
                "success": True,
                "message": "Review submitted successfully.",
                "review": CustomerReviewSerializer(review).data
            },
            status=201
        )

    reviews = CustomerReview.objects.filter(
        game=game
    ).select_related("user")

    statistics = reviews.aggregate(
        total_reviews=Count("id"),
        average_rating=Avg("rating")
    )

    rating_distribution = {
        str(rating): 0 for rating in range(1, 6)
    }

    for item in reviews.values("rating").annotate(count=Count("id")):
        rating_distribution[str(item["rating"])] = item["count"]

    paginator = CustomerGamePagination()
    page = paginator.paginate_queryset(reviews, request)

    serializer = CustomerReviewListSerializer(page, many=True)

    return Response({
        "success": True,
        "statistics": {
            "total_reviews": statistics["total_reviews"],
            "average_rating": round(statistics["average_rating"] or 0, 1),
            "rating_distribution": rating_distribution
        },
        "reviews": serializer.data,
        "next": paginator.get_next_link(),
        "previous": paginator.get_previous_link()
    })







@api_view(["GET"])
@permission_classes([AllowAny])
def game_review_list(request, slug):

    game = get_object_or_404(
        Game.objects.filter(
            is_active=True,
            status=Game.PublicationStatus.PUBLISHED,
            category__status="active",
        ),
        slug=slug
    )

    reviews = CustomerReview.objects.filter(
        game=game
    ).select_related("user")

    # Rating statistics
    statistics = reviews.aggregate(
        total_reviews=Count("id"),
        average_rating=Avg("rating")
    )

    # Rating distribution
    rating_distribution = reviews.values(
        "rating"
    ).annotate(
        count=Count("id")
    )

    distribution = {
        str(rating): 0
        for rating in range(1, 6)
    }

    for item in rating_distribution:
        distribution[str(item["rating"])] = item["count"]

    # Pagination
    paginator = CustomerGamePagination()

    page = paginator.paginate_queryset(
        reviews,
        request
    )

    serializer = CustomerReviewListSerializer(
        page,
        many=True
    )

    return Response({
        "success": True,
        "statistics": {
            "total_reviews": statistics["total_reviews"],
            "average_rating": round(
                statistics["average_rating"] or 0,
                1
            ),
            "rating_distribution": distribution
        },
        "reviews": serializer.data,
        "next": paginator.get_next_link(),
        "previous": paginator.get_previous_link()
    })




@api_view(["PATCH", "DELETE"])
@permission_classes([
    IsAuthenticated,
    IsCustomerAccountAllowed
])
def manage_game_review(request, review_id):

    review = get_object_or_404(
        CustomerReview.objects.select_related("game", "user"),
        id=review_id,
        user=request.user
    )

    if request.method == "PATCH":

        serializer = CustomerReviewSerializer(
            review,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "success": True,
            "message": "Review updated successfully.",
            "review": serializer.data
        })

    review.delete()

    return Response({
        "success": True,
        "message": "Review deleted successfully."
    })



@api_view(["GET"])
@permission_classes([AllowAny])
def store_filters(request):

    published_games = Game.objects.filter(
        is_active=True,
        status=Game.PublicationStatus.PUBLISHED,
        category__status="active",
    )

    categories = GameCategory.objects.filter(
        status="active",
        games__in=published_games
    ).distinct().order_by("name")

    genres = GameGenre.objects.filter(
        is_active=True,
        games__in=published_games
    ).distinct().order_by("name")

    platforms = GamePlatform.objects.filter(
        is_active=True,
        games__in=published_games
    ).distinct().order_by("name")

    return Response({
        "success": True,
        "categories": CustomerStoreCategorySerializer(
            categories, many=True
        ).data,
        "genres": CustomerStoreGenreSerializer(
            genres, many=True
        ).data,
        "platforms": CustomerStorePlatformSerializer(
            platforms, many=True
        ).data,
    })




@api_view(["GET"])
@permission_classes([AllowAny])
def customer_category_list(request):

    categories = (
        GameCategory.objects
        .filter(status="active")
        .annotate(
            published_games_count=Count(
                "games",
                filter=Q(
                    games__is_active=True,
                    games__status=Game.PublicationStatus.PUBLISHED,
                ),
                distinct=True,
            )
        )
        .order_by("-published_games_count", "name")
    )

    serializer = CustomerStoreCategorySerializer(
        categories,
        many=True,
        context={"request": request}
    )

    return Response({
        "success": True,
        "categories": serializer.data,
    })



# =====================================================
# CUSTOMER CART APIs
# =====================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def customer_cart(request):

    cart, created = Cart.objects.get_or_create(
        user=request.user
    )

    serializer = CartSerializer(cart)

    return Response({
        "success": True,
        "cart": serializer.data
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def add_to_cart(request):

    game_id = request.data.get("game_id")

    if not game_id:
        return Response({
            "success": False,
            "message": "Game ID is required."
        }, status=status.HTTP_400_BAD_REQUEST)

    game = get_object_or_404(
    Game,
    id=game_id,
    status="published",
    is_active=True,
    category__status="active"
        )

    cart, created = Cart.objects.get_or_create(
        user=request.user
    )

    cart_item, item_created = CartItem.objects.get_or_create(
        cart=cart,
        game=game
    )

    return Response({
        "success": True,
        "message": (
            "Game added to cart."
            if item_created else
            "Game is already in your cart."
        ),
        "cart": CartSerializer(cart).data
    }, status=status.HTTP_201_CREATED if item_created else status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def remove_from_cart(request, item_id):

    cart = get_object_or_404(
        Cart,
        user=request.user
    )

    cart_item = get_object_or_404(
        CartItem,
        id=item_id,
        cart=cart
    )

    cart_item.delete()

    return Response({
        "success": True,
        "message": "Game removed from cart.",
        "cart": CartSerializer(cart).data
    }, status=status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def clear_cart(request):

    cart = get_object_or_404(
        Cart,
        user=request.user
    )

    cart.items.all().delete()

    return Response({
        "success": True,
        "message": "Cart cleared successfully.",
        "cart": CartSerializer(cart).data
    }, status=status.HTTP_200_OK)





# =====================================================
# CUSTOMER WISHLIST APIs
# =====================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def customer_wishlist(request):

    wishlist, created = Wishlist.objects.get_or_create(
        user=request.user
    )

    serializer = WishlistSerializer(wishlist)

    return Response({
        "success": True,
        "wishlist": serializer.data
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def add_to_wishlist(request):

    game_id = request.data.get("game_id")

    if not game_id:
        return Response({
            "success": False,
            "message": "Game ID is required."
        }, status=status.HTTP_400_BAD_REQUEST)

    game = get_object_or_404(
        Game,
        id=game_id,
        status="published",
        is_active=True,
        category__status="active"
    )

    wishlist, created = Wishlist.objects.get_or_create(
        user=request.user
    )

    wishlist_item, item_created = WishlistItem.objects.get_or_create(
        wishlist=wishlist,
        game=game
    )

    return Response({
        "success": True,
        "message": (
            "Game added to wishlist."
            if item_created else
            "Game is already in your wishlist."
        ),
        "wishlist": WishlistSerializer(wishlist).data
    }, status=status.HTTP_201_CREATED if item_created else status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def remove_from_wishlist(request, item_id):

    wishlist = get_object_or_404(
        Wishlist,
        user=request.user
    )

    wishlist_item = get_object_or_404(
        WishlistItem,
        id=item_id,
        wishlist=wishlist
    )

    wishlist_item.delete()

    return Response({
        "success": True,
        "message": "Game removed from wishlist.",
        "wishlist": WishlistSerializer(wishlist).data
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated, IsCustomerAccountAllowed])
def move_wishlist_to_cart(request, item_id):

    wishlist = get_object_or_404(
        Wishlist,
        user=request.user
    )

    wishlist_item = get_object_or_404(
        WishlistItem,
        id=item_id,
        wishlist=wishlist
    )

    game = wishlist_item.game

    # Check whether the game is currently available
    if (
        not game.is_active
        or game.status != "published"
        or game.category.status != "active"
    ):
        return Response({
            "success": False,
            "message": "This game is currently unavailable."
        }, status=status.HTTP_400_BAD_REQUEST)

    cart, created = Cart.objects.get_or_create(
        user=request.user
    )

    CartItem.objects.get_or_create(
        cart=cart,
        game=game
    )

    wishlist_item.delete()

    return Response({
        "success": True,
        "message": "Game moved to cart successfully.",
        "cart": CartSerializer(cart).data,
        "wishlist": WishlistSerializer(wishlist).data
    }, status=status.HTTP_200_OK)