# Module index

Read the relevant guide and the live [module and site state](core/site.md). Full readiness dependencies are in the [generated registry](MODULE_REGISTRY.json).

| Key | Capability | Schema tables |
|---|---|---|
| articles | [News and issues](modules/articles/README.md) | articles, article_media |
| activities | [Activities](modules/activities/README.md) | articles, article_media |
| pages | [Published pages](modules/pages/README.md) | pages, page_revisions, page_media_assets, page_revision_media, page_preview_tokens |
| sections | [Content taxonomy](modules/sections/README.md) | sections |
| governance | [Governance pages](modules/governance/README.md) | books, documents, governance_pages |
| programs | [Programs and publications](modules/programs/README.md) | books, section_pages |
| applications | [Membership, volunteer and employment](modules/applications/README.md) | membership_applications, volunteer_applications, job_applications, guide_applications |
| supportIndividual | [Individual support](modules/supportIndividual/README.md) | individual_support_requests |
| supportInstitutional | [Institutional support](modules/supportInstitutional/README.md) | institutional_support_requests |
| feedback | [Feedback, complaints and ratings](modules/feedback/README.md) | feedback_submissions |
| galleryMedia | [Gallery media and galleries](modules/galleryMedia/README.md) | galleries, gallery_images, gallery_media |
| legacyVisuals | [Legacy visuals](modules/legacyVisuals/README.md) | visuals |
| library | [Books and scientific library](modules/library/README.md) | books, book_series, scientific_library_items, section_pages |
| dissertations | [Dissertations](modules/dissertations/README.md) | dissertations |
| listening | [Listening series and sessions](modules/listening/README.md) | listening_series, listening_sessions, audios |
| hadithCards | [Hadith card projects](modules/hadithCards/README.md) | hadith_cards, hadith_card_projects |
| scientificFatwas | [Scientific Fatwas](modules/scientificFatwas/README.md) | scientific_fatwa_items, scientific_fatwa_categories |
| hadithDiscussions | [Hadith discussions](modules/hadithDiscussions/README.md) | hadith_discussions |
| ijazat | [Ijazat](modules/ijazat/README.md) | ijazat |
| scientificVideos | [Scientific videos](modules/scientificVideos/README.md) | scientific_video_items, scientific_video_series (optional enhancement) |
| libraryIndexes | [Library visitor indexes](modules/libraryIndexes/README.md) | library_index_golden_visits, library_index_guest_visits |
| librarySubjectIndexes | [Subject indexes](modules/librarySubjectIndexes/README.md) | library_subject_indexes, library_subject_index_items |
| libraryAlphaIndexes | [Alphabetical indexes](modules/libraryAlphaIndexes/README.md) | library_subject_indexes, library_subject_index_items |
| comments | [Public comments](modules/comments/README.md) | public_content_comments |
| tourGuides | [Tour guide profiles and requests](modules/tourGuides/README.md) | tour_guides, tour_requests, tour_request_status_logs |
| tourism | [Tourism catalogue and bookings](modules/tourism/README.md) | tour_guides, tour_requests, guide_tours, guide_tour_slots, tour_packages, tour_package_slots, tour_bookings, tourism_past_trips, tourism_past_trip_media |
| donations | [Donations and receipts](modules/donations/README.md) | donation_projects, donation_project_categories, donation_project_media, donations, donors, donation_project_updates, donation_receipts, donation_reservations, donation_ledger_entries, payments, payment_attempts |
| store | [Store and customer orders](modules/store/README.md) | products, product_images, product_categories, product_category, product_variants, carts, cart_items, orders, order_items, invoices, coupons, return_requests, user_addresses, credit_notes, commerce_settings, delivery_zones, store_customer_notifications, store_password_reset_otps |
| bookings | [Booking slots](modules/bookings/README.md) | bookings, booking_settings, booking_slots, availability_schedules, availability_exceptions, booking_status_logs |
| aiContent | [Dashboard AI content](modules/aiContent/README.md) | ai_content_requests |
| aiImages | [Dashboard AI images](modules/aiImages/README.md) | ai_image_requests, ai_image_variants, ai_image_presets, ai_image_request_audits |
| aiDocuments | [Authenticated document conversations](modules/aiDocuments/README.md) | books, ai_documents, ai_document_versions, ai_document_chunks, ai_usage_records, ai_document_chat_requests, ai_conversations, ai_conversation_messages |
| testimonials | [Testimonials](modules/testimonials/README.md) | articles |
| emailManagement | [Administrative email](modules/emailManagement/README.md) | site_contacts |
| facilityStats | [Statistics sidebar](modules/facilityStats/README.md) | site_statistics |
