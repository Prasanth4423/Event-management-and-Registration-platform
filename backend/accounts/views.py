from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import (
    LoginSerializer, OrganizationSerializer, RegisterSerializer)


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        org = serializer.save()
        token, _ = Token.objects.get_or_create(user=org)
        return Response(
            {'token': token.key, 'organization': OrganizationSerializer(org).data},
            status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # authenticate() uses USERNAME_FIELD ('email') as the username kwarg.
        user = authenticate(
            request,
            username=serializer.validated_data['email'],
            password=serializer.validated_data['password'])
        if user is None:
            return Response(
                {'error': 'Invalid email or password.'},
                status=status.HTTP_400_BAD_REQUEST)
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {'token': token.key, 'organization': OrganizationSerializer(user).data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Deleting the token invalidates it immediately; a new one is
        # issued on the next login.
        request.auth.delete()
        return Response({}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(OrganizationSerializer(request.user).data)
