"""Seed a demo org, a published sample event and sample registrations.

Idempotent: safe to run twice — existing org/event/categories are reused.
"""
from datetime import date, time

from django.core.management.base import BaseCommand

from accounts.models import Organization
from events.models import Registration, TicketCategory


class Command(BaseCommand):
    help = 'Seed demo org (demo@techfest.io) + published TechFest 2027 event.'

    def handle(self, *args, **options):
        org, created = Organization.objects.get_or_create(
            email='demo@techfest.io',
            defaults={'org_name': 'TechFest Org', 'phone': '9876543210'})
        if created:
            org.set_password('Demo@1234')
            org.save()
            self.stdout.write(self.style.SUCCESS('Created demo org.'))
        else:
            self.stdout.write('Demo org already exists.')

        from events.models import Event  # local import to avoid cycles

        event, created = Event.objects.get_or_create(
            slug='techfest-2027',
            defaults={
                'organization': org,
                'name': 'TechFest 2027',
                'description': 'Annual technology festival at AITAM Tekkali '
                               '— talks, workshops and project demos.',
                'category': 'Technology',
                'date': date(2027, 3, 15),
                'start_time': time(9, 0),
                'end_time': time(17, 0),
                'venue': 'AITAM Tekkali',
                'is_online': False,
                'organizer_name': 'TechFest Org',
                'organizer_email': 'demo@techfest.io',
                'organizer_phone': '9876543210',
                'status': 'published',
                'registration_start': date(2026, 12, 1),
                'registration_end': date(2027, 3, 10),
            })
        if created:
            # Landing page + default form fields are auto-created by the
            # EventSerializer path; the ORM path needs them explicitly.
            from events.models import FormField, LandingPage
            LandingPage.objects.get_or_create(event=event)
            FormField.objects.bulk_create([
                FormField(event=event, label='Full Name',
                          field_type='short_text', required=True, order=0,
                          is_default=True),
                FormField(event=event, label='Email', field_type='email',
                          required=True, order=1, is_default=True),
                FormField(event=event, label='Phone', field_type='phone',
                          required=True, order=2, is_default=True),
            ])
            self.stdout.write(self.style.SUCCESS('Created TechFest 2027.'))
        else:
            self.stdout.write('TechFest 2027 already exists.')

        categories = {}
        for name, qty in [('General', 100), ('Student', 50), ('VIP', 10)]:
            cat, _ = TicketCategory.objects.get_or_create(
                event=event, name=name, defaults={'quantity': qty})
            categories[name] = cat

        samples = [
            ('Asha Verma', 'asha@example.com', '9876500001', 'General'),
            ('Rahul Kumar', 'rahul@example.com', '9876500002', 'Student'),
            ('Priya Sharma', 'priya@example.com', '9876500003', 'VIP'),
        ]
        for full_name, email, phone, cat_name in samples:
            _, created = Registration.objects.get_or_create(
                event=event, email=email,
                defaults={'full_name': full_name, 'phone': phone,
                          'ticket_category': categories[cat_name],
                          'answers': {}})
            if created:
                self.stdout.write(f'  + registration {full_name}')
        self.stdout.write(self.style.SUCCESS('Seed complete.'))
