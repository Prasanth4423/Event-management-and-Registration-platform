from django.contrib.auth.models import (
    AbstractBaseUser, BaseUserManager, PermissionsMixin)
from django.db import models


class OrganizationManager(BaseUserManager):
    """Manager for Organization: creates users keyed by email."""

    def create_user(self, email, org_name, password=None, **extra_fields):
        if not email:
            raise ValueError('Organizations must have an email address')
        email = self.normalize_email(email)
        user = self.model(email=email, org_name=org_name, **extra_fields)
        user.set_password(password)  # hashes the password; never stored plain
        user.save(using=self._db)
        return user

    def create_superuser(self, email, org_name, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, org_name, password, **extra_fields)


class Organization(AbstractBaseUser, PermissionsMixin):
    """An event-organizing organization; also the login user (email login)."""

    org_name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True)
    description = models.TextField(blank=True)
    logo = models.ImageField(upload_to='org_logos/', blank=True, null=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)

    objects = OrganizationManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['org_name']

    def __str__(self):
        return f'{self.org_name} <{self.email}>'
