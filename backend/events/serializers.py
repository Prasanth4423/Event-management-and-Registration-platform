from rest_framework import serializers

from .models import (
    Event, FormField, LandingPage, Registration, TicketCategory)


class LandingPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = LandingPage
        fields = ['template', 'primary_color', 'secondary_color',
                  'font_family', 'sections']


class FormFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormField
        fields = ['id', 'label', 'field_type', 'required', 'options',
                  'order', 'is_default']
        read_only_fields = ['id']


class TicketCategorySerializer(serializers.ModelSerializer):
    remaining = serializers.ReadOnlyField()
    is_sold_out = serializers.ReadOnlyField()

    class Meta:
        model = TicketCategory
        fields = ['id', 'name', 'quantity', 'description',
                  'remaining', 'is_sold_out']
        read_only_fields = ['id', 'remaining', 'is_sold_out']


class RegistrationSerializer(serializers.ModelSerializer):
    event_name = serializers.CharField(source='event.name', read_only=True)
    ticket_category_name = serializers.CharField(
        source='ticket_category.name', read_only=True, default=None)

    class Meta:
        model = Registration
        fields = ['id', 'registration_id', 'full_name', 'email', 'phone',
                  'answers', 'ticket_category', 'ticket_category_name',
                  'event_name', 'created_at']
        read_only_fields = ['id', 'registration_id', 'created_at',
                            'event_name', 'ticket_category_name']


class EventSerializer(serializers.ModelSerializer):
    """List/detail serializer for the org's own events."""
    ticket_categories = TicketCategorySerializer(many=True, read_only=True)
    landing_page = LandingPageSerializer(read_only=True)
    form_fields = FormFieldSerializer(many=True, read_only=True)
    ticket_categories_count = serializers.SerializerMethodField()
    registrations_count = serializers.SerializerMethodField()
    org_name = serializers.CharField(
        source='organization.org_name', read_only=True)

    class Meta:
        model = Event
        fields = [
            'id', 'name', 'slug', 'description', 'category', 'date',
            'start_time', 'end_time', 'venue', 'is_online',
            'organizer_name', 'organizer_email', 'organizer_phone',
            'contact_info', 'banner', 'logo', 'status',
            'registration_start', 'registration_end', 'max_registrations',
            'org_name', 'ticket_categories_count', 'registrations_count',
            'ticket_categories', 'landing_page', 'form_fields',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at']

    def get_ticket_categories_count(self, obj):
        return obj.ticket_categories.count()

    def get_registrations_count(self, obj):
        return obj.registrations.count()

    def validate(self, data):
        start = data.get('start_time', getattr(self.instance, 'start_time', None))
        end = data.get('end_time', getattr(self.instance, 'end_time', None))
        if start and end and end <= start:
            raise serializers.ValidationError(
                {'end_time': 'End time must be after start time.'})
        reg_start = data.get(
            'registration_start',
            getattr(self.instance, 'registration_start', None))
        reg_end = data.get(
            'registration_end',
            getattr(self.instance, 'registration_end', None))
        if reg_start and reg_end and reg_end < reg_start:
            raise serializers.ValidationError(
                {'registration_end': 'Registration end date must be on or '
                 'after the registration start date.'})
        return data

    def create(self, validated_data):
        # Auto-behaviour (kept here, in one place): a new event gets a
        # landing page with default sections and the 3 default form fields.
        event = Event.objects.create(**validated_data)
        LandingPage.objects.create(event=event)
        FormField.objects.bulk_create([
            FormField(event=event, label='Full Name', field_type='short_text',
                      required=True, order=0, is_default=True),
            FormField(event=event, label='Email', field_type='email',
                      required=True, order=1, is_default=True),
            FormField(event=event, label='Phone', field_type='phone',
                      required=True, order=2, is_default=True),
        ])
        return event


class PublicEventSerializer(serializers.ModelSerializer):
    """Public list card: only fields visitors need."""
    org_name = serializers.CharField(
        source='organization.org_name', read_only=True)

    class Meta:
        model = Event
        fields = ['id', 'name', 'slug', 'date', 'venue', 'is_online',
                  'category', 'banner', 'org_name']


class PublicEventDetailSerializer(serializers.ModelSerializer):
    org_name = serializers.CharField(
        source='organization.org_name', read_only=True)

    class Meta:
        model = Event
        fields = ['id', 'name', 'slug', 'description', 'category', 'date',
                  'start_time', 'end_time', 'venue', 'is_online',
                  'organizer_name', 'organizer_email', 'organizer_phone',
                  'contact_info', 'banner', 'logo', 'org_name']


class PublicRegistrationSerializer(serializers.Serializer):
    """Visitor registration input; all capacity/field checks live in the view."""
    full_name = serializers.CharField(max_length=255)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20)
    ticket_category = serializers.IntegerField(required=False, allow_null=True)
    answers = serializers.DictField(child=serializers.JSONField(),
                                    required=False, default=dict)
