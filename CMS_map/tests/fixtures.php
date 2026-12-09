<?php

declare(strict_types=1);

use App\Models\Article;
use App\Models\Book;
use App\Modules\TourGuides\Models\TourGuide;
use App\Modules\Tourism\Models\TourPackage;
use App\Modules\Tourism\Models\TourPackageGuideAssignment;
use App\Modules\Tourism\Models\TourPackageSlot;
use App\Models\SupportSetting;
use App\Models\SystemContent;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

[$program, $backend, $mode, $uuid] = $argv;
$date = $argv[4] ?? null;
require $backend.'/vendor/autoload.php';
$app = require $backend.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$config = config('database.connections.mysql');
if (! $app->environment('local') || config('database.default') !== 'mysql'
    || $config['host'] !== '127.0.0.1' || (int) $config['port'] <= 3306
    || $config['database'] !== 'cms_clean_install' || $config['username'] !== 'cms_clean_install_app'
    || DB::selectOne('select @@server_uuid as uuid')->uuid !== $uuid) {
    throw new RuntimeException('Fixtures require the disposable clean-install MySQL server');
}
$settings = static fn (string $key, string $value) => SupportSetting::updateOrCreate(['key' => $key], ['value' => $value]);

switch ($mode) {
    case 'support-whatsapp-omitted':
        $request = \App\Models\InstitutionalSupportRequest::where('request_number', $date)->firstOrFail();
        if ($request->whatsapp_number !== null) {
            throw new RuntimeException('Omitted Bahrain WhatsApp must persist as NULL');
        }
        break;
    case 'legacy-issue-ids':
        $cases = ['draft' => ['draft', null], 'archived' => ['archived', now()->subDay()],
            'unscheduled' => ['published', null], 'scheduled' => ['published', now()->addDay()]];
        $ids = [];
        foreach ($cases as $label => [$status, $publishedAt]) {
            $issue = \App\Models\Issue::updateOrCreate(['slug' => 'cms-map-legacy-issue-'.$label], [
                'title' => 'Synthetic issue '.$label, 'status' => $status, 'published_at' => $publishedAt,
            ]);
            $ids[$label] = $issue->id;
        }
        echo json_encode($ids, JSON_THROW_ON_ERROR);
        break;
    case 'independent-http-journey':
        $cache = config('cache.stores.database');
        if (config('cache.default') !== 'database' || $cache['connection'] !== null || $cache['table'] !== 'cache') {
            throw new RuntimeException('Contract journeys require the disposable database cache');
        }
        // Independent synthetic clients share the loopback IP. Retain rate
        // limits within each journey and reset the fixture cache between them.
        \Illuminate\Support\Facades\Cache::store('database')->flush();
        break;
    case 'seed':
        foreach (['cms-map-news', 'cms-map-related'] as $slug) {
            Article::updateOrCreate(['slug' => $slug], [
                'user_id' => User::query()->firstOrFail()->id,
                'content_type' => 'news',
                'title' => 'Synthetic CMS Map '.$slug,
                'content' => '<p>Synthetic editorial fixture.</p>',
                'status' => 'published',
                'published_at' => now()->subDay(),
            ]);
        }
        break;
    case 'library':
        foreach (['cms-map-book' => true, 'cms-map-unpublished-book' => false] as $slug => $public) {
            Book::create([
                'title' => 'Synthetic '.$slug, 'slug' => $slug, 'author_name' => 'Synthetic Author',
                'description' => 'Synthetic library fixture.', 'source_type' => 'link',
                'source_link' => 'https://books.example.test/fixture.pdf', 'cover_type' => 'auto',
                'type' => 'single', 'is_published' => $public, 'pages_count' => 248, 'edition' => 'Synthetic edition',
            ]);
        }
        break;
    case 'system-public':
        SystemContent::updateOrCreate(['key' => 'about_waqf'], ['content' => '<p>Synthetic overview.</p>']);
        break;
    case 'tourism':
        $staff = User::query()->where('role', 'developer')->firstOrFail();
        $guide = TourGuide::create([
            'slug' => 'cms-map-guide', 'name' => 'Synthetic Guide', 'title' => 'Guide',
            'languages' => ['Arabic'], 'tour_routes' => ['Synthetic route'],
            'is_active' => true, 'user_id' => $staff->id, 'tourism_status' => 'approved',
        ]);
        $package = TourPackage::create([
            'name' => 'Synthetic Package', 'starts_on' => now()->toDateString(),
            'ends_on' => now()->addDays(5)->toDateString(), 'adult_price' => 100,
            'child_price' => 25, 'created_by' => $staff->id, 'status' => 'published',
        ]);
        $assignment = TourPackageGuideAssignment::create([
            'package_id' => $package->id, 'guide_id' => $guide->id, 'status' => 'accepted',
            'invited_at' => now(), 'responded_at' => now(),
        ]);
        TourPackageSlot::create([
            'package_id' => $package->id, 'guide_assignment_id' => $assignment->id, 'guide_id' => $guide->id,
            'starts_at' => now()->addDay(), 'ends_at' => now()->addDay()->addHours(2),
            'capacity' => 2, 'booked_seats' => 0, 'status' => 'approved',
        ]);
        break;



    case 'public-pages':
        $actor = User::query()->where('role', 'developer')->firstOrFail();
        $page = \App\Modules\Pages\Models\Page::where('path', 'cms-map-public-page')->first();
        if ($page === null) {
            $page = app(\App\Modules\Pages\Services\PageCreationService::class)->create([
                'title' => 'Synthetic published page', 'slug' => 'cms-map-public-page', 'created_by' => $actor->id,
                'content' => ['schema_version' => 1, 'sections' => [[
                    'id' => (string) \Illuminate\Support\Str::uuid(), 'type' => 'rich_content', 'version' => 1,
                    'is_visible' => true, 'data' => ['html' => '<p>Synthetic content.</p>'],
                    'settings' => ['theme' => 'default', 'spacing' => 'medium'],
                ]]], 'seo_data' => ['title' => 'Synthetic page title'],
            ]);
            $page = app(\App\Modules\Pages\Services\PagePublishingService::class)->publish($page, $actor->id);
        }
        $token = app(\App\Modules\Pages\Services\PagePreviewTokenService::class)->create($page, $actor->id);
        echo $token['token'];
        break;
    case 'legacy-public':
        $account = User::updateOrCreate(['email' => 'cms-map-legacy@example.test'], [
            'name' => 'Synthetic Legacy Account', 'password' => 'SyntheticLegacyPassword!47', 'role' => 'user', 'is_active' => true,
        ]);
        Article::updateOrCreate(['slug' => 'cms-map-legacy-article'], [
            'user_id' => $account->id, 'content_type' => 'news', 'title' => 'Synthetic Legacy Article',
            'content' => '<p>Synthetic editorial fixture.</p>', 'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        $publication = app(\App\Services\PublicationMedia::class)->store(
            \Illuminate\Http\UploadedFile::fake()->createWithContent('example.pdf', "%PDF-1.4\n%%EOF\n"),
            'articles', $account->id,
        );
        Article::where('slug', 'cms-map-legacy-article')->firstOrFail()
            ->forceFill(['featured_image' => $publication])->save();
        foreach (['testimonial' => 'articles', 'activity' => 'activities'] as $type => $module) {
            $editorial = \App\Models\Section::updateOrCreate(['slug' => 'cms-map-'.$type], [
                'name' => 'Synthetic '.$type, 'module' => $module, 'is_active' => true,
            ]);
            Article::updateOrCreate(['slug' => 'cms-map-'.$type], [
                'user_id' => $account->id, 'section_id' => $editorial->id, 'content_type' => $type,
                'title' => 'Synthetic '.$type, 'content' => '<p>Synthetic publication.</p>',
                'status' => 'published', 'published_at' => now()->subDay(),
            ]);
        }
        $name = 'Synthetic CMS Map legacy fixture';
        $section = \App\Models\Section::updateOrCreate(['slug' => 'cms-map-legacy'], [
            'name' => $name, 'is_active' => true, 'module' => 'visuals',
        ]);
        $properties = ['section_id' => $section->id, 'user_id' => $account->id, 'type' => 'link',
            'url' => 'https://media.example.test/example.mp4',
        ];
        \App\Models\Audio::updateOrCreate(['title' => $name], $properties);
        \App\Models\Visual::updateOrCreate(['title' => $name], [...$properties, 'media_type' => 'video']);
        \App\Models\Gallery::updateOrCreate(['name' => $name], [
            'section_id' => $section->id, 'user_id' => $account->id,
        ]);
        \App\Models\Issue::updateOrCreate(['slug' => 'cms-map-legacy-issue'], [
            'title' => $name, 'status' => 'published', 'published_at' => now()->subDay(), 'issue_number' => 1,
        ]);
        \App\Models\Document::updateOrCreate(['title' => $name], [
            'source_type' => 'link', 'source_link' => 'https://media.example.test/example.pdf',
        ]);
        break;
    case 'guide-portal':
        foreach (['portal' => true, 'unlinked' => false] as $handle => $approved) {
            $account = User::updateOrCreate(['email' => 'cms-map-guide-'.$handle.'@example.test'], [
                'name' => 'Synthetic Guide '.$handle, 'password' => 'SyntheticGuidePassword!47',
                'is_active' => true, 'role' => 'user',
            ]);
            if ($approved) {
                $guide = TourGuide::updateOrCreate(['slug' => 'cms-map-guide-'.$handle], [
                    'name' => $account->name, 'title' => 'Synthetic Guide', 'languages' => ['Arabic'],
                    'tour_routes' => ['Synthetic route'], 'is_active' => true, 'user_id' => $account->id,
                    'tourism_status' => 'approved',
                ]);
                \App\Models\AdminNotification::updateOrCreate(['title' => 'Synthetic CMS Map guide notice'], [
                    'category' => 'tourism', 'type' => 'tourism_guide_application_accepted',
                    'message' => 'Synthetic guide notice', 'priority' => 'medium',
                    'data' => ['recipient_user_id' => $account->id], 'is_read' => false,
                ]);
                $package = TourPackage::updateOrCreate(['name' => 'Synthetic CMS Map invitation'], [
                    'created_by' => $account->id, 'starts_on' => now()->addDays(7)->toDateString(),
                    'ends_on' => now()->addDays(9)->toDateString(), 'adult_price' => 10, 'child_price' => 5, 'status' => 'draft',
                ]);
                TourPackageGuideAssignment::updateOrCreate(['guide_id' => $guide->id, 'package_id' => $package->id], [
                    'status' => 'pending', 'invited_at' => now(), 'responded_at' => null, 'guide_note' => null,
                ]);
                \App\Modules\Tourism\Models\TourBooking::updateOrCreate(['booking_number' => 'CMS-MAP-GUIDE-BOOKING'], [
                    'booking_type' => 'package', 'guide_id' => $guide->id, 'package_id' => $package->id,
                    'name' => 'Synthetic attendee', 'age' => 40, 'gender' => 'female', 'phone' => '2025550115',
                    'adults_count' => 1, 'children_count' => 0, 'has_health_condition' => false, 'terms_accepted' => true,
                    'adult_price_snapshot' => 10, 'child_price_snapshot' => 5, 'total_amount' => 10,
                    'status' => 'confirmed', 'booked_at' => now(),
                ]);
            }
        }
        break;
    case 'science-content':
        $published = ['is_published' => true, 'published_at' => now()->subDay()];
        $slug = 'cms-map-science';
        $title = ['title' => 'Synthetic research record'];
        $disk = \Illuminate\Support\Facades\Storage::disk('local');
        $disk->put('cms-map/science.pdf', "%PDF-1.4\n%%EOF\n");
        $disk->put('cms-map/science.mp4', hex2bin('00000018667479706D703432000000006D70343269736F6D'));
        \App\Models\Dissertation::updateOrCreate(['slug' => $slug], [
            ...$published, ...$title, 'researcher_name' => 'Synthetic Researcher', 'university' => 'Synthetic University',
            'year' => 2025, 'specialization' => 'Synthetic science field', 'participation_type' => 'Researcher', 'degree' => 'PhD',
            'source_type' => 'file', 'file_path' => 'cms-map/science.pdf', 'views_count' => 0,
        ]);
        $series = \App\Models\ListeningSeries::updateOrCreate(['slug' => $slug], [
            ...$published, ...$title, 'short_title' => 'Synthetic audio', 'category' => 'Synthetic category',
            'description' => 'Synthetic listening series', 'period_label' => '2025', 'visual_variant' => 'gold',
        ]);
        foreach (['first', 'hidden', 'second'] as $order => $session) {
            $series->sessions()->updateOrCreate(['slug' => $session], [
                ...$published, ...$title, 'sequence_number' => $order + 1, 'date_label' => '2025',
                'duration_minutes' => 3, 'description' => 'Synthetic listening session',
                'audio_source_type' => 'link', 'audio_source_link' => 'https://media.example.test/synthetic.mp3',
                'is_published' => $session !== 'hidden',
            ]);
        }
        $category = \App\Models\ScientificFatwaCategory::updateOrCreate(['slug' => $slug], [
            'name' => 'Synthetic category', 'is_active' => true, 'sort_order' => 0,
        ]);
        foreach ([$slug, 'cms-map-unlisted'] as $record) {
            \App\Models\ScientificFatwaItem::updateOrCreate(['slug' => $record], [
                ...$published, ...$title, 'category' => $category->name, 'category_id' => $category->id,
                'question' => 'Synthetic question', 'answer' => 'Synthetic answer',
                'date_label' => '2025', 'is_listed' => $record === $slug, 'is_featured' => $record === $slug,
            ]);
        }
        foreach ([$slug, 'cms-map-read-only'] as $record) {
            \App\Models\ScientificLibraryItem::updateOrCreate(['slug' => $record], [
                ...$published, ...$title, 'author_name' => 'Synthetic Author', 'description' => 'Synthetic book',
                'content_type' => 'Synthetic format', 'scientific_field' => 'Synthetic science field', 'pages_count' => 10,
                'edition' => 'Synthetic edition', 'source_type' => 'file', 'file_path' => 'cms-map/science.pdf',
                'download_allowed' => $record === $slug, 'is_featured' => $record === $slug,
            ]);
        }
        foreach ([$slug, 'cms-map-video-link'] as $record) {
            \App\Models\ScientificVideoItem::updateOrCreate(['slug' => $record], [
                ...$published, ...$title, 'category' => 'Synthetic category', 'description' => 'Synthetic video',
                'duration_minutes' => 3, 'date_label' => '2025', 'source_type' => $record === $slug ? 'file' : 'link',
                'source_link' => $record === $slug ? null : 'https://media.example.test/example.mp4',
                'video_path' => $record === $slug ? 'cms-map/science.mp4' : null, 'download_allowed' => true,
            ]);
        }
        $project = \App\Modules\HadithCards\Models\HadithCardProject::updateOrCreate(['slug' => $slug], [
            ...$published, ...$title, 'eyebrow' => 'Synthetic collection', 'description' => 'Synthetic gallery', 'accent' => 'brown',
        ]);
        $project->cards()->updateOrCreate(['slug' => $slug], [
            ...$published, ...$title, 'alt_text' => 'Synthetic card', 'image_source_type' => 'link',
            'image_url' => 'https://media.example.test/synthetic.webp',
        ]);
        break;
    case 'store-catalog':
        $governorate = \App\Models\Governorate::firstOrCreate(['code' => 'cms-map'], [
            'name_ar' => 'محافظة تجريبية', 'name_en' => 'Synthetic Governorate', 'is_active' => true,
        ]);
        $city = $governorate->cities()->firstOrCreate(['code' => 'cms-map'], [
            'name_ar' => 'مدينة تجريبية', 'name_en' => 'Synthetic City', 'is_active' => true,
        ]);
        $city->areas()->firstOrCreate(['code' => 'cms-map'], [
            'name_ar' => 'منطقة تجريبية', 'name_en' => 'Synthetic Area', 'is_active' => true,
        ]);
        \App\Models\DeliveryZone::firstOrCreate(['name' => 'Synthetic CMS Map Delivery'], [
            'governorate_id' => $governorate->id, 'city_id' => $city->id, 'delivery_fee' => '5.00', 'is_active' => true,
        ]);
        $city->areas()->firstOrCreate(['code' => 'inactive-cms-map'], [
            'name_ar' => 'منطقة غير نشطة', 'name_en' => 'Disabled Area', 'is_active' => false,
        ]);
        \App\Models\Product::updateOrCreate(['slug' => 'cms-map-product'], [
            'name' => 'Synthetic CMS Map Product', 'sku' => 'CMS-MAP-CATALOG', 'product_type' => 'simple',
            'description' => 'Synthetic catalogue fixture.',
            'status' => 'active', 'stock_quantity' => 8, 'price' => '12.00', 'stock_status' => 'in_stock',
        ]);
        break;
    case 'store-notices':
    case 'store-reset-code':
        if (! preg_match('/^cms-map-store-[a-f0-9]{16}(?:-changed)?@example\\.test$/D', (string) $date)) {
            throw new InvalidArgumentException('Expected a synthetic Store fixture address');
        }
        $buyer = User::query()->where('email', $date)->where('role', User::ROLE_USER)->firstOrFail();
        if ($mode === 'store-notices') {
            foreach (['one', 'two'] as $event) {
                \App\Models\StoreCustomerNotification::create([
                    'user_id' => $buyer->id, 'event_key' => 'fixture-'.$buyer->id.'-'.$event,
                    'type' => 'order', 'title' => 'Synthetic order notice', 'message' => 'Synthetic notice body.',
                    'action_path' => '/account/orders',
                ]);
            }
        } else {
            \App\Models\StorePasswordResetOtp::query()->where('user_id', $buyer->id)
                ->whereNull('consumed_at')->latest('id')->firstOrFail()
                ->update(['code_hash' => \Illuminate\Support\Facades\Hash::make('000000')]);
        }
        break;
    case 'store-delivered':
        $order = \App\Models\Order::query()->with('user')->findOrFail((int) $date);
        if (! str_starts_with((string) $order->user?->email, 'cms-map-store-') || $order->status !== 'pending') {
            throw new InvalidArgumentException('Expected a synthetic pending Store order');
        }
        $order->update(['status' => 'delivered', 'payment_status' => 'paid']);
        $order->statusLogs()->create(['from_status' => 'out_for_delivery', 'to_status' => 'delivered']);
        break;
    case 'support-open':
        $settings('site_status', 'open');
        $settings('individual_support_enabled', 'true');
        $settings('institutional_support_enabled', 'true');
        break;
    case 'support-close':
        $settings('site_status', 'closed');
        $settings('individual_support_enabled', 'false');
        $settings('institutional_support_enabled', 'false');
        break;
    case 'support-receipt':
    case 'support-waiting':
        $phone = $argv[5] ?? null;
        $record = \App\Models\IndividualSupportRequest::query()
            ->where('request_number', $date)->where('phone_number', $phone)->firstOrFail();
        if (! str_starts_with($record->full_name, 'Synthetic ')) {
            throw new InvalidArgumentException('Expected a synthetic support record');
        }
        if ($mode === 'support-waiting') {
            $record->update(['status' => 'waiting_for_documents']);
            break;
        }
        if (config('support.management.delivery_enabled')) {
            throw new RuntimeException('Receipt fixtures require disabled delivery');
        }
        $image = tempnam(sys_get_temp_dir(), 'cms-map-receipt');
        try {
            file_put_contents($image, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aekAAAAAASUVORK5CYII=', true));
            $upload = new \Illuminate\Http\UploadedFile($image, 'synthetic.png', 'image/png', null, true);
            $actor = User::query()->where('role', 'developer')->firstOrFail()->id;
            app(\App\Services\SupportOperationReceiptService::class)->store('individual', $record->id, $upload, $actor, null);
        } finally {
            unlink($image);
        }
        break;
    case 'donation-project':
        $project = \App\Modules\Donations\Models\DonationProject::firstOrCreate(['reference' => 'CMS-MAP-DONATION'], [
            'uuid' => (string) \Illuminate\Support\Str::uuid(), 'title' => 'Synthetic CMS Map Project',
            'target_amount_minor' => 100000, 'currency' => 'EGP', 'status' => 'published',
            'acceptance_starts_at' => now()->subDay(), 'acceptance_ends_at' => now()->addDay(),
        ]);
        $author = User::query()->where('role', 'developer')->firstOrFail()->id;
        foreach (['published', 'draft'] as $state) {
            $project->updates()->firstOrCreate(['title' => 'Synthetic '.$state.' update'], [
                'uuid' => (string) \Illuminate\Support\Str::uuid(), 'body' => 'Synthetic project update fixtures.',
                'publication_state' => $state, 'update_type' => 'progress', 'occurred_at' => now()->subHour(),
                'published_at' => $state === 'published' ? now() : null, 'author_id' => $author,
            ]);
        }
        $assetPath = 'gallery/images/cms-map-synthetic.png';
        \Illuminate\Support\Facades\Storage::disk('public')->put($assetPath, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aekAAAAAASUVORK5CYII=', true));
        $project->media()->firstOrCreate(['path' => $assetPath], [
            'uuid' => (string) \Illuminate\Support\Str::uuid(), 'media_type' => 'image', 'disk' => 'public',
            'mime_type' => 'image/png', 'sort_order' => 0,
        ]);
        break;
    case 'booking':
        $slotDate = \Carbon\CarbonImmutable::createFromFormat('!Y-m-d', $date, 'Africa/Cairo');
        if (! $slotDate->isFuture()) {
            throw new InvalidArgumentException('Fixture date must be in the future');
        }
        $setting = \App\Modules\Bookings\Models\BookingSetting::create(['is_enabled' => true]);
        $setting->availabilitySchedules()->create([
            'day_of_week' => $slotDate->dayOfWeek,
            'start_time' => '10:00:00',
            'end_time' => '11:00:00',
            'slot_duration_minutes' => 60,
            'capacity' => 4,
        ]);
        break;
    case 'close':
        $settings('site_status', 'closed');
        $settings('individual_support_enabled', 'false');
        break;
    case 'disable':
        $settings('dashboard_module:articles', 'false');
        break;
    case 'fallback':
        SystemContent::where('key', 'site_identity')->delete();
        break;
    default:
        throw new InvalidArgumentException('Unknown fixture phase');
}
