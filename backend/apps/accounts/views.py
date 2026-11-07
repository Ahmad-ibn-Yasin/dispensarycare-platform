from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import User
from accounts.serializers import (
    CustomTokenObtainPairSerializer,
    UserProfileSerializer,
    CustomerRegisterSerializer,
    PharmacyOwnerRegisterSerializer
)


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Takes user credentials and returns JWT access + refresh tokens
    along with authenticated role claims, pharmacy details, and permissions.
    """
    serializer_class = CustomTokenObtainPairSerializer


class RegisterCustomerView(APIView):
    """
    Endpoint for retail customers to register for the marketplace.
    """
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = CustomerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            return Response({
                "message": "Customer registered successfully.",
                "user": UserProfileSerializer(user).data,
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                }
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RegisterPharmacyOwnerView(APIView):
    """
    Endpoint for Pharmacy Owners to register their account and submit
    their pharmacy details along with drug regulatory license documents.
    """
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = PharmacyOwnerRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            pharmacy = user.pharmacy
            return Response({
                "message": "Pharmacy registered successfully. Your application is under review by the Administrator.",
                "user": UserProfileSerializer(user).data,
                "pharmacy": {
                    "id": pharmacy.id,
                    "name": pharmacy.name,
                    "license_number": pharmacy.license_number,
                    "verification_status": pharmacy.verification_status,
                    "city": pharmacy.city,
                },
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                }
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(APIView):
    """
    Retrieve or update the authenticated user's profile.
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
