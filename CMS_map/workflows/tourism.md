# Tourism packages and booking

Check tourism availability. Staff publish the package and approve an active schedule before it is selectable. GET /api/tourism/packages returns the public array. Use the package ID with GET /api/tourism/packages/{package} and /slots. Direct guide tours use GET /api/tourism/guides, /guides/{guide}, /guides/{guide}/tours and /guide-tours/{tour}/availability. Render missing and expired slots distinctly from an empty catalogue.

POST /api/tourism/bookings with booking_type package or guide_direct, respectively package_slot_id or guide_slot_id, name, age (0–130), gender, phone, adults_count, children_count, has_health_condition and accepted terms_accepted. Email and alternative_phone are nullable. Supply health_condition_details when the boolean is true. Submit counts as integers and let the server check capacity and calculate totals. A 201 returns a data projection with booking_number and status. Do not log the health fields. A capacity conflict returns 409. Refresh availability and preserve appropriate fields for review.

POST /api/tourism/bookings/status with reference and phone. Use the booking_number from the confirmation as the reference input. Use returned status for rendering and treat a wrong pair as unavailable. Staff approve or reject through the Dashboard. The Guide Portal has separate signed-in responsibilities. GET /api/tourism/past-trips and /past-trips/{trip} serve published trip content, independent of current slots.

Acceptance includes a catalogue, detail, selectable slot, rejected slot, conditional health fields, tracking privacy and an unavailable module. Sources are the Tourism routes, PublicTourismAvailabilityController, StoreTourBookingRequest, LookupTourBookingRequest and the PublicTourBooking controllers.

[Guide catalogue and authenticated portal](guide-portal.md) covers self-service schedules, commission proposals, package assignments, confirmed bookings and notifications.
