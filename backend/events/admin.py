from django.contrib import admin

from .models import Event, FormField, LandingPage, Registration, TicketCategory


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ('name', 'organization', 'date', 'status')
    list_filter = ('status', 'category')
    search_fields = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(LandingPage)
class LandingPageAdmin(admin.ModelAdmin):
    list_display = ('event', 'template')


@admin.register(FormField)
class FormFieldAdmin(admin.ModelAdmin):
    list_display = ('event', 'label', 'field_type', 'required', 'order')


@admin.register(TicketCategory)
class TicketCategoryAdmin(admin.ModelAdmin):
    list_display = ('event', 'name', 'quantity')


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ('registration_id', 'full_name', 'email', 'event')
    search_fields = ('full_name', 'email', 'registration_id')
