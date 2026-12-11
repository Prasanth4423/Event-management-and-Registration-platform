from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    DashboardView, EventViewSet, FormFieldDetailView, FormFieldListCreateView,
    PublicEventDetailView, PublicEventListView, PublicRegistrationView,
    RegistrationExportView, RegistrationListView, TicketCategoryDetailView,
    TicketCategoryListCreateView)

router = DefaultRouter()
router.register(r'events', EventViewSet, basename='event')

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('', include(router.urls)),
    # Nested org resources (scoped to the event's owning org).
    path('events/<int:event_id>/form-fields/',
         FormFieldListCreateView.as_view(), name='form-field-list'),
    path('events/<int:event_id>/form-fields/<int:field_id>/',
         FormFieldDetailView.as_view(), name='form-field-detail'),
    path('events/<int:event_id>/ticket-categories/',
         TicketCategoryListCreateView.as_view(), name='ticket-category-list'),
    path('events/<int:event_id>/ticket-categories/<int:cat_id>/',
         TicketCategoryDetailView.as_view(), name='ticket-category-detail'),
    path('events/<int:event_id>/registrations/',
         RegistrationListView.as_view(), name='registration-list'),
    path('events/<int:event_id>/registrations/export/',
         RegistrationExportView.as_view(), name='registration-export'),
    # Public (no auth) endpoints.
    path('public/events/', PublicEventListView.as_view(),
         name='public-event-list'),
    path('public/events/<slug:slug>/', PublicEventDetailView.as_view(),
         name='public-event-detail'),
    path('public/events/<slug:slug>/register/',
         PublicRegistrationView.as_view(), name='public-event-register'),
]
