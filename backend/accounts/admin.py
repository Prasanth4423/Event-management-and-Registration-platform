from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Organization


@admin.register(Organization)
class OrganizationAdmin(UserAdmin):
    # UserAdmin expects username; adapt it to the email-login model.
    ordering = ('email',)
    list_display = ('org_name', 'email', 'phone', 'is_staff')
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Organization', {'fields': ('org_name', 'phone', 'description', 'logo')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser',
                                    'groups', 'user_permissions')}),
    )
    add_fieldsets = (
        (None, {'fields': ('org_name', 'email', 'password1', 'password2')}),
    )
