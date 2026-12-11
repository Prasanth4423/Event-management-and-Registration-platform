import secrets

from django.db import models
from django.utils.text import slugify


def default_sections():
    """Default landing-page sections (sponsors omitted by default)."""
    return [
        {'id': 'about', 'type': 'about', 'title': 'About the Event',
         'content': '', 'visible': True},
        {'id': 'schedule', 'type': 'schedule', 'title': 'Schedule',
         'content': [], 'visible': True},
        {'id': 'speakers', 'type': 'speakers', 'title': 'Speakers',
         'content': [], 'visible': True},
        {'id': 'venue', 'type': 'venue', 'title': 'Venue',
         'content': '', 'visible': True},
        {'id': 'faqs', 'type': 'faqs', 'title': 'FAQs',
         'content': [], 'visible': True},
        {'id': 'contact', 'type': 'contact', 'title': 'Contact',
         'content': '', 'visible': True},
    ]


class Event(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published'),
        ('closed', 'Closed'),
        ('cancelled', 'Cancelled'),
    ]

    organization = models.ForeignKey(
        'accounts.Organization', on_delete=models.CASCADE,
        related_name='events')
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True, blank=True)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=100, blank=True)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    venue = models.CharField(max_length=255, blank=True)
    is_online = models.BooleanField(default=False)
    organizer_name = models.CharField(max_length=255, blank=True)
    organizer_email = models.EmailField(blank=True)
    organizer_phone = models.CharField(max_length=20, blank=True)
    contact_info = models.TextField(blank=True)
    banner = models.ImageField(upload_to='event_banners/', blank=True, null=True)
    logo = models.ImageField(upload_to='event_logos/', blank=True, null=True)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='draft')
    registration_start = models.DateField(null=True, blank=True)
    registration_end = models.DateField(null=True, blank=True)
    max_registrations = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # Auto-generate a unique slug from the name; append -2, -3, ...
        # when the base slug is already taken.
        if not self.slug:
            base = slugify(self.name) or 'event'
            candidate = base
            n = 2
            while Event.objects.filter(slug=candidate).exclude(
                    pk=self.pk).exists():
                candidate = f'{base}-{n}'
                n += 1
            self.slug = candidate
        super().save(*args, **kwargs)


class LandingPage(models.Model):
    TEMPLATE_CHOICES = [
        ('modern', 'Modern'),
        ('classic', 'Classic'),
    ]

    event = models.OneToOneField(
        Event, on_delete=models.CASCADE, related_name='landing_page')
    template = models.CharField(
        max_length=20, choices=TEMPLATE_CHOICES, default='modern')
    primary_color = models.CharField(max_length=7, default='#4F46E5')
    secondary_color = models.CharField(max_length=7, default='#111827')
    font_family = models.CharField(
        max_length=100, default='Inter, system-ui, sans-serif')
    # Section object shape:
    # {"id": "about", "type": "about", "title": "About the Event",
    #  "content": "...", "visible": true}
    # Types: about, schedule, speakers, sponsors, venue, faqs, contact.
    # Content is free-form per type (text for about/venue/contact; lists
    # of objects for schedule/speakers/sponsors/faqs).
    sections = models.JSONField(default=default_sections)

    def __str__(self):
        return f'Landing page for {self.event.name}'


class FormField(models.Model):
    FIELD_TYPE_CHOICES = [
        ('short_text', 'Short Text'),
        ('long_text', 'Long Text'),
        ('email', 'Email'),
        ('phone', 'Phone'),
        ('number', 'Number'),
        ('dropdown', 'Dropdown'),
        ('radio', 'Radio'),
        ('checkbox', 'Checkbox'),
        ('date', 'Date'),
    ]

    event = models.ForeignKey(
        Event, on_delete=models.CASCADE, related_name='form_fields')
    label = models.CharField(max_length=255)
    field_type = models.CharField(
        max_length=20, choices=FIELD_TYPE_CHOICES, default='short_text')
    required = models.BooleanField(default=False)
    options = models.JSONField(default=list, blank=True)
    order = models.PositiveIntegerField(default=0)
    is_default = models.BooleanField(default=False)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f'{self.event.name}: {self.label}'


class TicketCategory(models.Model):
    event = models.ForeignKey(
        Event, on_delete=models.CASCADE, related_name='ticket_categories')
    name = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField()
    description = models.TextField(blank=True)

    def __str__(self):
        return f'{self.event.name}: {self.name}'

    @property
    def remaining(self):
        return self.quantity - self.registrations.count()

    @property
    def is_sold_out(self):
        return self.remaining <= 0


class Registration(models.Model):
    event = models.ForeignKey(
        Event, on_delete=models.CASCADE, related_name='registrations')
    ticket_category = models.ForeignKey(
        TicketCategory, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='registrations')
    registration_id = models.CharField(max_length=20, unique=True, blank=True)
    full_name = models.CharField(max_length=255)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    # Dict of form-field label -> submitted value.
    answers = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.registration_id} - {self.full_name}'

    def save(self, *args, **kwargs):
        if not self.registration_id:
            # 'REG-' + 8 uppercase hex chars; retry on the (rare) collision.
            while True:
                candidate = 'REG-' + secrets.token_hex(4).upper()
                if not Registration.objects.filter(
                        registration_id=candidate).exists():
                    self.registration_id = candidate
                    break
        super().save(*args, **kwargs)
