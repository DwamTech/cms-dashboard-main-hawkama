# General bookings

Check the bookings module and the availability response. GET /api/bookings/availability accepts the from and to dates and returns data with meta.booking_enabled. GET /api/bookings/availability/{date} provides the slots for a calendar date. Treat closed intake differently from an active calendar with zero available slots.

POST /api/bookings with booking_slot_id, name (up to 255 characters), phone (up to 50), party_size as an integer of at least 1, nullable email (up to 255) and nullable notes (up to 2,000). Use the server-issued booking_reference. GET /api/bookings/track/{booking_reference} returns a bounded public tracking projection or 404, with a specific tracking rate limiter. Keep the reference unlisted and avoid capturing it in analytics. The Dashboard handles approval, rejection, cancellation and completion.

When a slot changes, refresh the calendar and ask the user to choose again. Treat a 422 validation response as field guidance and keep a separate network recovery state. Verify the selected slot, booking limit, missing reference, closed intake and safe tracking projection before release. Sources are PublicBookingController, PublicBookingTrackingController, StoreBookingRequest, PublicBookingResource and PublicBookingTrackingResource.
