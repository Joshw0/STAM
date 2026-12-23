
from django.contrib.auth import get_user_model
from django.db import transaction,IntegrityError
from django.db.models import Q
from django.utils import timezone
from datetime import timedelta

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination

from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token

from .models import (
    CustomerAccountState,
    CustomerAccountAuditLog,
    GameCategory,
    Game,
    GameGenre,
    GamePlatform
)

from customer.models import CartItem, WishlistItem

from .serializers import (
    AdminCustomerListSerializer,
    AdminCustomerDetailSerializer,
    CustomerModerationSerializer,
    CustomerAuditLogSerializer,
    GameCreateUpdateSerializer,
    GameCategorySerializer,
    GameListSerializer,
    GameFormOptionsSerializer
)

from .permissions import IsSTAMAdmin
from accounts.authentication import AdminTokenAuthentication
from accounts.permissions import IsSTAMAdmin


from django.db.models.deletion import ProtectedError

from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
    parser_classes,
)
from rest_framework.parsers import MultiPartParser, FormParser







User = get_user_model()


def customer_queryset():

    return (
        User.objects
        .filter(
            is_staff=False,
            is_superuser=False
        )
        .select_related("admin_account_state")
        .order_by("-date_joined")
    )


def get_customer_status(user):

    if not user.is_active:
        return "inactive"

    state = getattr(
        user,
        "admin_account_state",
        None
    )

    if state:
        return state.status

    return "active"


class CustomerPagination(PageNumberPagination):

    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50


# --------------------------------------------------
# 1. CUSTOMER STATISTICS
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def customer_stats(request):

    customers = customer_queryset()

    total = customers.count()

    active = customers.filter(
        is_active=True
    ).exclude(
        admin_account_state__status="restricted"
    ).count()

    restricted = customers.filter(
        is_active=True,
        admin_account_state__status="restricted"
    ).count()

    deactivated = customers.filter(
        Q(is_active=False) |
        Q(admin_account_state__status="deactivated")
    ).distinct().count()

    seven_days_ago = timezone.now() - timedelta(days=7)

    new_customers = customers.filter(
        date_joined__gte=seven_days_ago
    ).count()

    return Response({
        "success": True,
        "stats": {
            "total_customers": total,
            "active_customers": active,
            "restricted_customers": restricted,
            "deactivated_customers": deactivated,
            "new_customers_last_7_days": new_customers,
        }
    })


# --------------------------------------------------
# 2. CUSTOMER LIST + SEARCH + FILTER
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def customer_list(request):

    customers = customer_queryset()

    search = request.query_params.get(
        "search", ""
    ).strip()

    email = request.query_params.get(
        "email", ""
    ).strip()

    account_status = request.query_params.get(
        "status", "all"
    )

    registration = request.query_params.get(
        "registration", "all"
    )

    if search:

        customers = customers.filter(
            Q(username__icontains=search) |
            Q(first_name__icontains=search) |
            Q(last_name__icontains=search) |
            Q(email__icontains=search)
        )

    if email:

        customers = customers.filter(
            email__icontains=email
        )

    if account_status == "active":

        customers = customers.filter(
            is_active=True
        ).exclude(
            admin_account_state__status="restricted"
        )

    elif account_status == "restricted":

        customers = customers.filter(
            is_active=True,
            admin_account_state__status="restricted"
        )

    elif account_status == "deactivated":

        customers = customers.filter(
            Q(is_active=False) |
            Q(admin_account_state__status="deactivated")
        ).distinct()

    elif account_status == "inactive":

        customers = customers.filter(
            is_active=False
        )

    if registration in ["7d", "30d", "90d"]:

        days = int(registration[:-1])

        customers = customers.filter(
            date_joined__gte=(
                timezone.now() - timedelta(days=days)
            )
        )

    paginator = CustomerPagination()

    page = paginator.paginate_queryset(
        customers,
        request
    )

    serializer = AdminCustomerListSerializer(
        page,
        many=True
    )

    return paginator.get_paginated_response({
        "success": True,
        "customers": serializer.data
    })


# --------------------------------------------------
# 3. CUSTOMER DETAILS
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def customer_detail(request, customer_id):

    try:

        customer = customer_queryset().get(
            pk=customer_id
        )

    except User.DoesNotExist:

        return Response(
            {
                "success": False,
                "message": "Customer not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )

    serializer = AdminCustomerDetailSerializer(
        customer,
        context={"request": request}
    )

    return Response({
        "success": True,
        "customer": serializer.data
    })


# --------------------------------------------------
# 4. CUSTOMER ACTIVITY HISTORY
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def customer_history(request, customer_id):

    if not customer_queryset().filter(
        pk=customer_id
    ).exists():

        return Response(
            {
                "success": False,
                "message": "Customer not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )

    logs = CustomerAccountAuditLog.objects.filter(
        customer_id=customer_id
    ).select_related(
        "admin"
    )

    paginator = CustomerPagination()

    page = paginator.paginate_queryset(
        logs,
        request
    )

    serializer = CustomerAuditLogSerializer(
        page,
        many=True
    )

    return paginator.get_paginated_response({
        "success": True,
        "history": serializer.data
    })


# --------------------------------------------------
# 5. CUSTOMER ACCOUNT ACTION
# --------------------------------------------------

@api_view(["POST"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def customer_account_action(request, customer_id):

    serializer = CustomerModerationSerializer(
        data=request.data
    )

    if not serializer.is_valid():

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    action = serializer.validated_data["action"]

    reason = serializer.validated_data["reason"]

    internal_note = serializer.validated_data.get(
        "internal_note", ""
    )

    status_mapping = {
        "activate": CustomerAccountState.Status.ACTIVE,
        "restrict": CustomerAccountState.Status.RESTRICTED,
        "deactivate": CustomerAccountState.Status.DEACTIVATED,
    }

    new_status = status_mapping[action]

    try:

        with transaction.atomic():

            customer = (
                User.objects
                .select_for_update()
                .get(
                    pk=customer_id,
                    is_staff=False,
                    is_superuser=False
                )
            )

            if customer.email.strip().lower() == request.user.email.strip().lower():
                return Response(
                    {
                        "success": False,
                        "message": "You cannot change your own admin account."
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            state, created = (
                CustomerAccountState.objects
                .select_for_update()
                .get_or_create(
                    customer=customer
                )
            )

            previous_status = (
                state.status if created is False
                else (
                    "active"
                    if customer.is_active
                    else "inactive"
                )
            )

            if previous_status == new_status:

                return Response(
                    {
                        "success": False,
                        "message": "Customer already has this status."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Do not activate accounts that are still
            # inactive for another reason, such as pending
            # email verification.

            if (
                action == "activate"
                and not customer.is_active
                and previous_status != "deactivated"
            ):

                return Response(
                    {
                        "success": False,
                        "message": (
                            "This account cannot be activated "
                            "until its verification is complete."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            state.status = new_status

            state.save(
                update_fields=["status", "updated_at"]
            )



            CustomerAccountAuditLog.objects.create(
                customer=customer,
                admin=None,
                admin_email=request.user.email,
                action=action,
                previous_status=previous_status,
                new_status=new_status,
                reason=reason,
                internal_note=internal_note
            )

        return Response({
            "success": True,
            "message": "Customer account updated successfully.",
            "customer_id": customer.pk,
            "previous_status": previous_status,
            "new_status": new_status
        })

    except User.DoesNotExist:

        return Response(
            {
                "success": False,
                "message": "Customer not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )





class CategoryPagination(PageNumberPagination):

    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50


def category_queryset():

    return GameCategory.objects.all().order_by("-created_at")


def category_error(message, http_status):

    return Response(
        {
            "success": False,
            "message": message,
        },
        status=http_status
    )


# --------------------------------------------------
# 1. CATEGORY LIST + SEARCH + FILTER
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_list(request):

    categories = category_queryset()

    search = request.query_params.get(
        "search", ""
    ).strip()

    category_status = request.query_params.get(
        "status", "all"
    ).lower()

    if search:

        categories = categories.filter(
            Q(name__icontains=search) |
            Q(slug__icontains=search) |
            Q(description__icontains=search)
        )

    if category_status in [
        GameCategory.Status.ACTIVE,
        GameCategory.Status.INACTIVE,
    ]:

        categories = categories.filter(
            status=category_status
        )

    elif category_status != "all":

        return category_error(
            "Invalid category status.",
            status.HTTP_400_BAD_REQUEST
        )

    paginator = CategoryPagination()

    page = paginator.paginate_queryset(
        categories,
        request
    )

    serializer = GameCategorySerializer(
        page,
        many=True,
        context={"request": request}
    )

    return paginator.get_paginated_response({
        "success": True,
        "categories": serializer.data,
    })




# --------------------------------------------------
# GET ASSOCIATED GAMES OF A CATEGORY
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_games(request, category_id):

    try:
        category = GameCategory.objects.get(
            pk=category_id
        )

    except GameCategory.DoesNotExist:
        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )

    games = Game.objects.filter(
        category=category
    ).order_by("-created_at")

    paginator = CategoryPagination()

    page = paginator.paginate_queryset(
        games,
        request
    )

    game_list = []

    for game in page:

        cover_image_url = None

        if game.cover_image:
            cover_image_url = request.build_absolute_uri(
                game.cover_image.url
            )

        game_list.append({
            "id": game.id,
            "title": game.title,
            "slug": game.slug,
            "status": game.status,
            "is_active": game.is_active,
            "cover_image": cover_image_url,
            "regular_price": str(game.regular_price),
            "discounted_price": str(game.discounted_price),
            "created_at": game.created_at,
        })

    return paginator.get_paginated_response({
        "success": True,
        "category": {
            "id": category.id,
            "name": category.name,
        },
        "games": game_list,
    })


# --------------------------------------------------
# 2. CATEGORY CREATE
# --------------------------------------------------

@api_view(["POST"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_create(request):

    serializer = GameCategorySerializer(
        data=request.data,
        context={"request": request}
    )

    if not serializer.is_valid():

        return Response(
            {
                "success": False,
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:

        with transaction.atomic():

            category = serializer.save()

        return Response(
            {
                "success": True,
                "message": "Category created successfully.",
                "category": GameCategorySerializer(
                    category,
                    context={"request": request}
                ).data,
            },
            status=status.HTTP_201_CREATED
        )

    except IntegrityError:

        return category_error(
            "Category name or slug already exists.",
            status.HTTP_409_CONFLICT
        )


# --------------------------------------------------
# 3. CATEGORY DETAIL
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_detail(request, category_id):

    try:

        category = category_queryset().get(
            pk=category_id
        )

    except GameCategory.DoesNotExist:

        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )

    serializer = GameCategorySerializer(
        category,
        context={"request": request}
    )

    return Response({
        "success": True,
        "category": serializer.data,
    })


# --------------------------------------------------
# 4. CATEGORY UPDATE
# --------------------------------------------------

@api_view(["PATCH", "PUT"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_update(request, category_id):

    try:

        category = GameCategory.objects.get(
            pk=category_id
        )

    except GameCategory.DoesNotExist:

        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )

    serializer = GameCategorySerializer(
        category,
        data=request.data,
        partial=(request.method == "PATCH"),
        context={"request": request}
    )

    if not serializer.is_valid():

        return Response(
            {
                "success": False,
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:

        with transaction.atomic():

            updated_category = serializer.save()

        return Response({
            "success": True,
            "message": "Category updated successfully.",
            "category": GameCategorySerializer(
                updated_category,
                context={"request": request}
            ).data,
        })

    except IntegrityError:

        return category_error(
            "Category name or slug already exists.",
            status.HTTP_409_CONFLICT
        )


# --------------------------------------------------
# 6. CATEGORY SOFT DELETE
# --------------------------------------------------

@api_view(["POST"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_soft_delete(request, category_id):

    try:
        with transaction.atomic():

            category = GameCategory.objects.select_for_update().get(
                pk=category_id
            )

            if category.status == GameCategory.Status.INACTIVE:
                return category_error(
                    "Category is already inactive.",
                    status.HTTP_400_BAD_REQUEST
                )

            category.status = GameCategory.Status.INACTIVE
            category.save(update_fields=["status"])

        return Response({
            "success": True,
            "message": "Category moved to inactive successfully."
        })

    except GameCategory.DoesNotExist:
        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )


# --------------------------------------------------
# 7. RESTORE CATEGORY
# --------------------------------------------------

@api_view(["POST"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_restore(request, category_id):

    try:
        with transaction.atomic():

            category = GameCategory.objects.select_for_update().get(
                pk=category_id
            )

            if category.status == GameCategory.Status.ACTIVE:
                return category_error(
                    "Category is already active.",
                    status.HTTP_400_BAD_REQUEST
                )

            category.status = GameCategory.Status.ACTIVE
            category.save(update_fields=["status"])

        return Response({
            "success": True,
            "message": "Category restored successfully."
        })

    except GameCategory.DoesNotExist:
        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )


# --------------------------------------------------
# 8. PERMANENT CATEGORY DELETE
# --------------------------------------------------


@api_view(["DELETE"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def category_delete(request, category_id):

    action = request.data.get("action")
    target_category_id = request.data.get("target_category_id")

    try:
        with transaction.atomic():

            category = GameCategory.objects.select_for_update().get(
                pk=category_id
            )

            games = Game.objects.select_for_update().filter(
                category=category
            )

            game_count = games.count()

            # No associated games
            if game_count == 0:
                category.delete()

                return Response({
                    "success": True,
                    "message": "Category permanently deleted."
                })

            # Ask admin what to do with associated games
            if action not in ["reassign", "delete_games"]:

                return Response({
                    "success": False,
                    "message": "This category contains associated games.",
                    "game_count": game_count,
                    "actions": ["reassign", "delete_games"]
                }, status=status.HTTP_409_CONFLICT)

            # --------------------------------------
            # OPTION 1: REASSIGN GAMES
            # --------------------------------------

            if action == "reassign":

                if not target_category_id:
                    return category_error(
                        "Please select another category.",
                        status.HTTP_400_BAD_REQUEST
                    )

                if str(target_category_id) == str(category_id):
                    return category_error(
                        "Cannot select the same category.",
                        status.HTTP_400_BAD_REQUEST
                    )

                target_category = GameCategory.objects.filter(
                    pk=target_category_id,
                    status=GameCategory.Status.ACTIVE
                ).first()

                if not target_category:
                    return category_error(
                        "Selected category does not exist or is inactive.",
                        status.HTTP_404_NOT_FOUND
                    )

                games.update(category=target_category)

            # --------------------------------------
            # OPTION 2: DELETE ASSOCIATED GAMES
            # --------------------------------------

            elif action == "delete_games":

                # Collect physical files before deleting database records.
                files_to_delete = []

                for game in games:

                    # Game cover and banner
                    for field_name in ["cover_image", "banner_image"]:
                        file_field = getattr(game, field_name, None)

                        if file_field and file_field.name:
                            files_to_delete.append(
                                (file_field.storage, file_field.name)
                            )

                    # Gallery images
                    for gallery_image in game.gallery_images.all():
                        if gallery_image.image and gallery_image.image.name:
                            files_to_delete.append(
                                (
                                    gallery_image.image.storage,
                                    gallery_image.image.name
                                )
                            )

                    # Installer files
                    for installer in game.installers.all():
                        if installer.file and installer.file.name:
                            files_to_delete.append(
                                (
                                    installer.file.storage,
                                    installer.file.name
                                )
                            )

                # Delete database records.
                # CASCADE automatically removes:
                # CustomerReview, CartItem, WishlistItem,
                # GameGalleryImage and GameInstaller records,
                # provided their Game foreign keys use CASCADE.

                games.delete()

                # Delete physical files only after DB transaction commits.
                for storage, file_name in files_to_delete:
                    transaction.on_commit(
                        lambda s=storage, n=file_name: s.delete(n)
                    )

            # Delete the now-empty category.
            category.delete()

        return Response({
            "success": True,
            "message": (
                "Category and associated games permanently deleted."
                if action == "delete_games"
                else "Games reassigned and category permanently deleted."
            )
        })

    except GameCategory.DoesNotExist:
        return category_error(
            "Category not found.",
            status.HTTP_404_NOT_FOUND
        )

    except ProtectedError:
        return category_error(
            "Category cannot be deleted because other records are still linked to it.",
            status.HTTP_409_CONFLICT
        )






import logging

logger = logging.getLogger(__name__)


@api_view(["POST"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
@parser_classes([MultiPartParser, FormParser])
def create_game(request):

    serializer = GameCreateUpdateSerializer(
        data=request.data
    )

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Please correct the errors.",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        game = serializer.save()

        return Response(
            {
                "success": True,
                "message": "Game created successfully.",
                "game_id": game.id,
                "slug": game.slug,
            },
            status=status.HTTP_201_CREATED
        )

    except Exception:
        logger.exception("GAME CREATION FAILED")

        return Response(
            {
                "success": False,
                "message": "Unable to create game. Please try again.",
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )




class GamePagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50


@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def manage_games(request):

    games = Game.objects.select_related(
        "category"
    ).filter(
        is_active=True
    ).order_by("-created_at")

    # Search
    search = request.query_params.get("search", "").strip()

    if search:
        games = games.filter(
            Q(title__icontains=search) |
            Q(developer__icontains=search) |
            Q(publisher__icontains=search)
        )

    # Category filter
    category = request.query_params.get("category")

    if category:
        games = games.filter(category_id=category)

    # Publication status filter
    game_status = request.query_params.get("status")

    if game_status:
        games = games.filter(status=game_status)

    paginator = GamePagination()
    page = paginator.paginate_queryset(games, request)

    serializer = GameListSerializer(page, many=True)

    return paginator.get_paginated_response({
        "success": True,
        "games": serializer.data,
    })


@api_view(["PATCH"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def toggle_game_visibility(request, game_id):

    try:
        game = Game.objects.get(
            id=game_id,
            is_active=True
        )
    except Game.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Game not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )

    new_status = request.data.get("status")

    if new_status not in [
        Game.PublicationStatus.DRAFT,
        Game.PublicationStatus.PUBLISHED,
        Game.PublicationStatus.ARCHIVED,
    ]:
        return Response(
            {
                "success": False,
                "message": "Invalid publication status."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    game.status = new_status
    game.save(update_fields=["status", "updated_at"])

    return Response({
        "success": True,
        "message": "Game status updated successfully.",
        "status": game.status,
    })


@api_view(["DELETE"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def delete_game(request, game_id):

    try:
        game = Game.objects.get(
            id=game_id,
            is_active=True
        )
    except Game.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Game not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )

    game.is_active = False
    game.save(update_fields=["is_active", "updated_at"])

    return Response({
        "success": True,
        "message": "Game deleted successfully."
    })





@api_view(["GET", "PATCH"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
@parser_classes([MultiPartParser, FormParser])
def edit_game(request, game_id):

    try:
        game = Game.objects.prefetch_related(
            "genres",
            "platforms",
            "gallery_images",
            "installers",
        ).get(
            id=game_id,
            is_active=True
        )

    except Game.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Game not found."
            },
            status=status.HTTP_404_NOT_FOUND
        )

    # GET: Return game details
    if request.method == "GET":

        serializer = GameCreateUpdateSerializer(game)

        data = serializer.data

        data["gallery_images"] = [
            {
                "id": image.id,
                "image": request.build_absolute_uri(image.image.url)
            }
            for image in game.gallery_images.all()
        ]

        active_installer = game.installers.filter(
            is_active=True
        ).first()

        data["installer"] = None

        if active_installer:
            data["installer"] = {
                "id": active_installer.id,
                "filename": active_installer.original_filename,
                "size": active_installer.file_size,
                "version": active_installer.version,
            }

        return Response({
            "success": True,
            "game": data
        })

    # PATCH: Update game details
    serializer = GameCreateUpdateSerializer(
        game,
        data=request.data,
        partial=True
    )

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "message": "Please correct the errors.",
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    serializer.save()

    return Response({
        "success": True,
        "message": "Game updated successfully.",
        "game_id": game.id,
        "slug": game.slug,
    })



 


@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsSTAMAdmin])
def game_form_options(request):

    categories = GameCategory.objects.filter(
        status="active"
    ).order_by("name")

    genres = GameGenre.objects.filter(
        is_active=True
    ).order_by("name")

    platforms = GamePlatform.objects.filter(
        is_active=True
    ).order_by("name")

    data = {
        "categories": categories,
        "genres": genres,
        "platforms": platforms,
    }

    serializer = GameFormOptionsSerializer(data)
    
    return Response({
        "success": True,
        "data": serializer.data
    })
