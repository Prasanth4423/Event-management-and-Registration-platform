import csv
import re
from datetime import date

from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Event, FormField, Registration, TicketCategory
from .serializers import (
    EventSerializer, FormFieldSerializer, LandingPageSerializer,
    PublicEventDetailSerializer, PublicEventSerializer,
    PublicRegistrationSerializer, RegistrationSerializer,
    TicketCategorySerializer)

PHONE_RE = re.compile(r'[+\d][\d\s\-]{6,14}')


def get_org_event_or_404(user, pk):
    """Fetch an event belonging to this org; 404 otherwise (never leak
    that another org's event exists)."""
    return get_object_or_404(Event, pk=pk, organization=user)


def event_summary(event):
    return {
        'id': event.id,
        'name': event.name,
        'slug': event.slug,
        'date': event.date,
        'status': event.status,
        'venue': event.venue,
        'registrations_count': event.registrations.count(),
    }


# ---------------------------------------------------------------- org views

class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        org = request.user
        events = org.events.all()
        today = date.today()
        registrations = Registration.objects.filter(event__organization=org)
        return Response({
            'total_events': events.count(),
            'active_events': events.filter(status='published').count(),
            'total_registrations': registrations.count(),
            'upcoming_events': [
                event_summary(e) for e in
                events.filter(date__gte=today).order_by('date')],
            'past_events': [
                event_summary(e) for e in
                events.filter(date__lt=today).order_by('-date')],
            'recent_registrations': [
                {
                    'id': r.id,
                    'registration_id': r.registration_id,
                    'full_name': r.full_name,
                    'email': r.email,
                    'event_name': r.event.name,
                    'ticket_category': (
                        r.ticket_category.name if r.ticket_category else None),
                    'created_at': r.created_at,
                }
                for r in registrations.order_by('-created_at')[:10]
            ],
        })


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Org sees only its own events; other orgs' events 404.
        return Event.objects.filter(organization=self.request.user)

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user)

    # -- status transitions -------------------------------------------------
    def _set_status(self, request, pk, new_status):
        event = self.get_object()
        event.status = new_status
        event.save(update_fields=['status'])
        return Response(EventSerializer(event).data)

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        return self._set_status(request, pk, 'published')

    @action(detail=True, methods=['post'])
    def unpublish(self, request, pk=None):
        return self._set_status(request, pk, 'draft')

    @action(detail=True, methods=['post'])
    def close(self, request, pk=None):
        return self._set_status(request, pk, 'closed')

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        return self._set_status(request, pk, 'cancelled')

    # -- landing page --------------------------------------------------------
    @action(detail=True, methods=['get', 'put'], url_path='landing-page')
    def landing_page(self, request, pk=None):
        event = self.get_object()
        page = event.landing_page  # auto-created with the event
        if request.method == 'GET':
            return Response(LandingPageSerializer(page).data)
        serializer = LandingPageSerializer(page, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class FormFieldListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        return Response(FormFieldSerializer(
            event.form_fields.all(), many=True).data)

    def post(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        serializer = FormFieldSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # Custom fields are never defaults, even if the client says so.
        serializer.save(event=event, is_default=False)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class FormFieldDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_field(self, user, event_id, field_id):
        event = get_org_event_or_404(user, event_id)
        return get_object_or_404(FormField, pk=field_id, event=event)

    def put(self, request, event_id, field_id):
        field = self._get_field(request.user, event_id, field_id)
        serializer = FormFieldSerializer(field, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, event_id, field_id):
        field = self._get_field(request.user, event_id, field_id)
        if field.is_default:
            return Response(
                {'error': 'Default form fields cannot be deleted.'},
                status=status.HTTP_400_BAD_REQUEST)
        field.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TicketCategoryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        return Response(TicketCategorySerializer(
            event.ticket_categories.all(), many=True).data)

    def post(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        serializer = TicketCategorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(event=event)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class TicketCategoryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_category(self, user, event_id, cat_id):
        event = get_org_event_or_404(user, event_id)
        return get_object_or_404(TicketCategory, pk=cat_id, event=event)

    def put(self, request, event_id, cat_id):
        category = self._get_category(request.user, event_id, cat_id)
        serializer = TicketCategorySerializer(category, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, event_id, cat_id):
        category = self._get_category(request.user, event_id, cat_id)
        category.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegistrationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        regs = event.registrations.all()
        search = request.query_params.get('search')
        if search:
            # Match against name, email or phone (case-insensitive).
            regs = regs.filter(
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(phone__icontains=search))
        category = request.query_params.get('category')
        if category:
            regs = regs.filter(ticket_category_id=category)
        reg_date = request.query_params.get('date')
        if reg_date:
            regs = regs.filter(created_at__date=reg_date)
        return Response(RegistrationSerializer(regs, many=True).data)


class RegistrationExportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, event_id):
        event = get_org_event_or_404(request.user, event_id)
        # One extra column per custom (non-default) form field label.
        custom_fields = event.form_fields.filter(is_default=False)
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = (
            f'attachment; filename="event-{event.slug}-participants.csv"')
        writer = csv.writer(response)
        writer.writerow(['Registration ID', 'Full Name', 'Email', 'Phone',
                         'Ticket Category', 'Registration Date'] +
                        [f.label for f in custom_fields])
        for reg in event.registrations.all():
            writer.writerow([
                reg.registration_id,
                reg.full_name,
                reg.email,
                reg.phone,
                reg.ticket_category.name if reg.ticket_category else '',
                reg.created_at.strftime('%Y-%m-%d %H:%M'),
            ] + [reg.answers.get(f.label, '') for f in custom_fields])
        return response


# ------------------------------------------------------------- public views

class PublicEventListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        events = Event.objects.filter(status='published').order_by('-date')
        return Response(PublicEventSerializer(events, many=True).data)


def _registration_status(event):
    """(is_open, reason) for a published event's registration window."""
    today = date.today()
    if event.registration_start and today < event.registration_start:
        return False, 'Registration has not opened yet.'
    if event.registration_end and today > event.registration_end:
        return False, 'Registration has closed.'
    if (event.max_registrations is not None
            and event.registrations.count() >= event.max_registrations):
        return False, 'Registration is full.'
    return True, None


class PublicEventDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        event = get_object_or_404(Event, slug=slug, status='published')
        is_open, reason = _registration_status(event)
        return Response({
            'event': PublicEventDetailSerializer(event).data,
            'landing_page': LandingPageSerializer(event.landing_page).data,
            'form_fields': FormFieldSerializer(
                event.form_fields.all(), many=True).data,
            'ticket_categories': TicketCategorySerializer(
                event.ticket_categories.all(), many=True).data,
            'registration_open': is_open,
            'registration_closed_reason': reason,
        })


class PublicRegistrationView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, slug):
        event = get_object_or_404(Event, slug=slug, status='published')
        serializer = PublicRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if not PHONE_RE.fullmatch(data['phone']):
            return Response(
                {'phone': ['Phone must be 7-15 characters: digits, +, '
                           'spaces or hyphens.']},
                status=status.HTTP_400_BAD_REQUEST)

        # Registration window checks.
        is_open, reason = _registration_status(event)
        if not is_open:
            return Response({'error': reason},
                            status=status.HTTP_400_BAD_REQUEST)

        # Ticket category must exist and belong to this event.
        category = None
        cat_id = data.get('ticket_category')
        if cat_id is not None:
            category = TicketCategory.objects.filter(
                pk=cat_id, event=event).first()
            if category is None:
                return Response(
                    {'ticket_category': ['Ticket category does not exist '
                                         'for this event.']},
                    status=status.HTTP_400_BAD_REQUEST)
            if category.is_sold_out:
                return Response(
                    {'ticket_category': ['This ticket category is sold out.']},
                    status=status.HTTP_400_BAD_REQUEST)

        # All required form fields must be present and non-empty. The three
        # default fields map to the top-level body fields; custom fields
        # come from `answers`.
        answers = data.get('answers') or {}
        top_level = {'Full Name': data['full_name'],
                     'Email': data['email'], 'Phone': data['phone']}
        errors = {}
        for field in event.form_fields.filter(required=True):
            value = top_level.get(field.label, answers.get(field.label))
            if value in (None, '', [], {}):
                errors[field.label] = ['This field is required.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        # Capacity is re-checked inside the transaction so two simultaneous
        # registrations cannot both slip past a full event/category.
        with transaction.atomic():
            if category is not None:
                category = TicketCategory.objects.select_for_update().get(
                    pk=category.pk)
                if category.is_sold_out:
                    return Response(
                        {'ticket_category': ['This ticket category is sold out.']},
                        status=status.HTTP_400_BAD_REQUEST)
            if (event.max_registrations is not None
                    and event.registrations.count() >= event.max_registrations):
                return Response(
                    {'error': 'Registration is full.'},
                    status=status.HTTP_400_BAD_REQUEST)
            registration = Registration.objects.create(
                event=event, ticket_category=category,
                full_name=data['full_name'], email=data['email'],
                phone=data['phone'], answers=answers)

        # Confirmation email (console backend in dev: prints to the console).
        send_mail(
            subject=f'Registration confirmed: {event.name}',
            message=(
                f'Hi {registration.full_name},\n\n'
                f'Your registration for {event.name} is confirmed.\n'
                f'Registration ID: {registration.registration_id}\n'
                f'Date: {event.date} at {event.start_time}\n'
                f'Venue: {event.venue or "Online"}\n'),
            from_email=None,
            recipient_list=[registration.email],
            fail_silently=True,
        )
        return Response({
            'registration_id': registration.registration_id,
            'full_name': registration.full_name,
            'email': registration.email,
            'event_name': event.name,
            'ticket_category': (
                category.name if category else None),
            'created_at': registration.created_at,
        }, status=status.HTTP_201_CREATED)
