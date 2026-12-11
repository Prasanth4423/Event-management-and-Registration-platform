from rest_framework import serializers
from .models import Organization


class OrganizationSerializer(serializers.ModelSerializer):
    """Public representation of an organization (no password ever)."""

    class Meta:
        model = Organization
        fields = ['id', 'org_name', 'email', 'phone', 'description', 'logo']
        read_only_fields = ['id']


class RegisterSerializer(serializers.ModelSerializer):
    """Registration input: validates password length, hashes on create."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = Organization
        fields = ['org_name', 'email', 'phone', 'password',
                  'description', 'logo']

    def create(self, validated_data):
        # create_user() hashes the password via set_password().
        return Organization.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
