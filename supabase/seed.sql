-- ============================================================================
-- PURITY HOMES — COMPREHENSIVE IDEMPOTENT SEED DATA
-- Matches: src/schema.sql (does not modify auth.users or public.profiles)
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. SITE SETTINGS (Singleton Brand, WhatsApp & Creator Handles)
-- ----------------------------------------------------------------------------
insert into public.site_settings (
  singleton,
  brand_name,
  brand_tagline,
  contact_email,
  whatsapp_number,
  booking_url,
  social_links
)
values (
  true,
  'Purity Homes',
  'Luxury Living',
  'concierge@purityhomes.co.ke',
  '+254700000000',
  'https://cal.com/purityhomes/private-viewing',
  '[
    {
      "platform": "tiktok",
      "handle": "@_purityhomes",
      "url": "https://www.tiktok.com/@_purityhomes?lang=en",
      "active": true
    },
    {
      "platform": "instagram",
      "handle": "@_purityhomes",
      "url": "https://www.instagram.com/_purityhomes/",
      "active": true
    },
    {
      "platform": "youtube",
      "handle": "@purityhomes",
      "url": "https://www.youtube.com/@purityhomes",
      "active": true
    }
  ]'::jsonb
)
on conflict (singleton) do update set
  brand_name = excluded.brand_name,
  brand_tagline = excluded.brand_tagline,
  contact_email = excluded.contact_email,
  whatsapp_number = excluded.whatsapp_number,
  booking_url = excluded.booking_url,
  social_links = excluded.social_links;

-- ----------------------------------------------------------------------------
-- 2. LISTINGS (8 Curated Residences Covering Every Category & Edge Case)
-- ----------------------------------------------------------------------------
insert into public.listings (
  id,
  slug,
  title,
  headline,
  category,
  property_type,
  price,
  currency,
  price_on_request,
  location_label,
  neighborhood,
  city,
  bedrooms,
  bathrooms,
  area_sqm,
  plot_size_label,
  description,
  highlights,
  specs,
  status,
  is_featured,
  published_at
)
values
  -- 1. Flagship Featured Villa (Full gallery + 2 reels + tagged photos)
  (
    '11111111-1111-4111-8111-000000000001',
    'the-karen-glass-pavilion',
    'The Karen Glass Pavilion',
    'Double-height architectural sanctuary framed by indigenous acacia gardens.',
    'buy',
    'Villa',
    165000000.00,
    'KES',
    false,
    'Karen, Nairobi',
    'Karen',
    'Nairobi',
    5,
    5.5,
    680.00,
    '0.5 Acre',
    E'Designed around stillness, proportion, and natural light, The Karen Glass Pavilion pairs board-formed concrete with floor-to-ceiling black steel glazing.\n\nThe main level flows effortlessly from a sculptural reception gallery into a bespoke chef''s kitchen outfitted in honed Nero Marquina marble and integrated European appliances. Pocket glass walls retract fully onto a heated lap pool and sunken fire lounge.\n\nUpstairs, five en-suite bedrooms include a private primary wing with dual dressing rooms, travertine spa bath, and cantilevered treetop terrace.',
    '["Heated 18m Saltwater Lap Pool", "Honed Marble Chef & Wet Kitchen", "Full Solar + Borehole Off-Grid Backup", "Private Cinema & Wine Vault", "2-Bedroom Detached DSQ"]'::jsonb,
    '{"year_built": 2025, "parking_spaces": 6, "security": "24/7 Perimeter + Guardhouse", "orientation": "North-East"}'::jsonb,
    'published',
    true,
    timezone('utc', now()) - interval '12 days'
  ),

  -- 2. Price Upon Request Penthouse (Long title + fractional bath + USD)
  (
    '11111111-1111-4111-8111-000000000002',
    'riverside-obsidian-sky-penthouse',
    'The Obsidian Sky Penthouse at Riverside Drive',
    'Private-elevator duplex residence spanning the entire crown floor with 270-degree skyline views.',
    'buy',
    'Penthouse',
    null,
    'USD',
    true,
    'Riverside, Nairobi',
    'Riverside',
    'Nairobi',
    4,
    4.5,
    510.00,
    null,
    E'Occupying the entire top two floors of an exclusive boutique address on Riverside Drive, this monochrome penthouse delivers gallery-grade minimalism above the canopy.\n\nPrivate biometric lift access opens directly into a double-volume salon wrapped in acoustic glazing. An expansive wrap-around entertaining terrace includes an outdoor teppanyaki bar, sculptural plunge pool, and uninterrupted sunset views across Westlands.',
    '["Private Biometric Elevator Lobby", "Rooftop Plunge Pool & Bar Terrace", "Smart Home Automation (KNX)", "Acoustic Floor-to-Ceiling Glazing"]'::jsonb,
    '{"floor": "14th & 15th Duplex", "parking_spaces": 4, "service_charge_monthly_kes": 45000}'::jsonb,
    'published',
    true,
    timezone('utc', now()) - interval '9 days'
  ),

  -- 3. Investment Residence A (Shared Reel with Listing 4 -> tests multi-listing switcher)
  (
    '11111111-1111-4111-8111-000000000003',
    'kilimani-atrium-signature-suites',
    'Kilimani Atrium Signature Residence',
    'Turnkey luxury duplex engineered for 11%+ executive rental yield.',
    'invest',
    'Duplex Apartment',
    420000.00,
    'USD',
    false,
    'Kilimani, Nairobi',
    'Kilimani',
    'Nairobi',
    3,
    3.5,
    245.00,
    null,
    E'Tailored for discerning investors and diplomatic tenants, this three-bedroom architectural duplex blends warm oak millwork with matte obsidian fixtures.\n\nStrong corporate demand along Yaya and State House corridors delivers resilient occupancy, backed by resident concierge services, rooftop wellness studio, and full backup power.',
    '["Projected 11.4% Annual Yield", "Furnished Turnkey Option Available", "Rooftop Wellness & Co-Working Lounge", "Full Backup Generator & Borehole"]'::jsonb,
    '{"estimated_yield": "11.4%", "completion": "Ready for Occupation", "parking_spaces": 2}'::jsonb,
    'published',
    true,
    timezone('utc', now()) - interval '7 days'
  ),

  -- 4. Investment Residence B (Shares Reel 3 with Listing 3)
  (
    '11111111-1111-4111-8111-000000000004',
    'lavington-courtyard-townhouse',
    'Lavington Courtyard Townhouse',
    'Gated boutique enclave of six minimalist townhouses with private atrium gardens.',
    'invest',
    'Townhouse',
    58000000.00,
    'KES',
    false,
    'Lavington, Nairobi',
    'Lavington',
    'Nairobi',
    4,
    4.5,
    390.00,
    '0.15 Acre',
    E'Tucked along a quiet tree-lined lane in Lavington, this four-bedroom contemporary townhouse pairs clean architectural lines with an internal sunlit courtyard.\n\nEach level enjoys generous ceiling heights, bespoke matte-black joinery, and private outdoor terraces designed for effortless Nairobi indoor-outdoor living.',
    '["Only 6 Units in Exclusive Compound", "Internal Skylit Courtyard", "Private Rooftop Entertainment Deck", "High Expatriate Rental Demand"]'::jsonb,
    '{"units_in_compound": 6, "parking_spaces": 3, "dsq": 1}'::jsonb,
    'published',
    false,
    timezone('utc', now()) - interval '6 days'
  ),

  -- 5. Coastal Luxury Villa (Non-Nairobi city + USD + Plot Size)
  (
    '11111111-1111-4111-8111-000000000005',
    'diani-coral-cliff-oceanfront-villa',
    'Diani Coral Cliff Oceanfront Villa',
    'Whitewashed coastal estate suspended above the Indian Ocean with private reef access.',
    'invest',
    'Coastal Villa',
    1250000.00,
    'USD',
    false,
    'Diani Beach, Kwale',
    'Diani',
    'Kwale',
    6,
    6.5,
    760.00,
    '0.75 Acre',
    E'Perched directly on an elevated coral bluff overlooking turquoise reef waters, this six-bedroom coastal sanctuary merges Swahili plaster minimalism with resort-caliber amenities.\n\nA 22-meter horizon infinity pool anchors the oceanfront pavilion, while proven short-stay luxury villa bookings generate exceptional seasonal USD revenue.',
    '["Direct Private Oceanfront Cliff Access", "22m Horizon Infinity Pool", "Proven High-Season USD Rental Track Record", "Staff Quarters & Full Desalination Plant"]'::jsonb,
    '{"title_type": "Freehold", "beach_frontage_m": 42, "parking_spaces": 5}'::jsonb,
    'published',
    false,
    timezone('utc', now()) - interval '5 days'
  ),

  -- 6. Sold Archive Trophy Estate (Tests Sold tab & badge)
  (
    '11111111-1111-4111-8111-000000000006',
    'muthaiga-monolith-heritage-estate',
    'Muthaiga Monolith Estate',
    'Represented buyer and seller in a discreet off-market acquisition.',
    'sold',
    'Estate Villa',
    210000000.00,
    'KES',
    false,
    'Old Muthaiga, Nairobi',
    'Old Muthaiga',
    'Nairobi',
    6,
    7.0,
    920.00,
    '1.0 Acre',
    E'Set on one manicured acre in Old Muthaiga, this landmark modernist residence was transacted privately through Purity Homes'' advisory desk.\n\nInquire with our team for confidential access to comparable off-market residences across Muthaiga, Runda, and Karen.',
    '["1.0 Acre Mature Diplomatic Enclave", "Closed Off-Market via Purity Homes", "Private Tennis Pavilion & Guest House"]'::jsonb,
    '{"transaction_type": "Private Off-Market", "closed_quarter": "Q4 2026"}'::jsonb,
    'published',
    false,
    timezone('utc', now()) - interval '18 days'
  ),

  -- 7. Sparse-Data Edge Case (1 photo, null baths & area_sqm -> tests layout resilience)
  (
    '11111111-1111-4111-8111-000000000007',
    'westlands-minimalist-gallery-loft',
    'Westlands Gallery Loft',
    'Pied-a-terre apartment in the diplomatic core.',
    'buy',
    'Apartment',
    38500000.00,
    'KES',
    false,
    'Westlands, Nairobi',
    'Westlands',
    'Nairobi',
    2,
    null,
    null,
    null,
    E'Clean architectural lines and curated monochrome finishes define this lock-and-leave two-bedroom loft minutes from GTC and Westgate.',
    '["Walkable Westlands Core", "Concierge & Heated Pool"]'::jsonb,
    '{}'::jsonb,
    'published',
    false,
    timezone('utc', now()) - interval '3 days'
  ),

  -- 8. Draft Listing (Admin-only via RLS — verifies zero public leak)
  (
    '11111111-1111-4111-8111-000000000008',
    'gigiri-diplomatic-courtyard-draft',
    'Gigiri Diplomatic Sanctuary (Draft)',
    'Upcoming exclusive instruction — photography in progress.',
    'buy',
    'Villa',
    142000000.00,
    'KES',
    false,
    'Gigiri, Nairobi',
    'Gigiri',
    'Nairobi',
    5,
    5.5,
    610.00,
    '0.5 Acre',
    E'Draft preview record used to verify that unpublished listings appear in /admin/listings while staying completely hidden from public routes.',
    '["UN Blue Zone Proximity"]'::jsonb,
    '{}'::jsonb,
    'draft',
    false,
    null
  )
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  headline = excluded.headline,
  category = excluded.category,
  property_type = excluded.property_type,
  price = excluded.price,
  currency = excluded.currency,
  price_on_request = excluded.price_on_request,
  location_label = excluded.location_label,
  neighborhood = excluded.neighborhood,
  city = excluded.city,
  bedrooms = excluded.bedrooms,
  bathrooms = excluded.bathrooms,
  area_sqm = excluded.area_sqm,
  plot_size_label = excluded.plot_size_label,
  description = excluded.description,
  highlights = excluded.highlights,
  specs = excluded.specs,
  status = excluded.status,
  is_featured = excluded.is_featured,
  published_at = excluded.published_at;

-- ----------------------------------------------------------------------------
-- 3. SOCIAL POSTS (6 Reels: 4 Linked Tours + 1 Creator Journal + 1 Hidden)
-- Replace external_id & source_url with real @_purityhomes video IDs anytime.
-- ----------------------------------------------------------------------------
insert into public.social_posts (
  id,
  platform,
  external_id,
  source_url,
  title,
  caption,
  cached_thumbnail_path,
  fallback_video_path,
  duration_seconds,
  is_published,
  is_featured,
  display_order,
  posted_at
)
values
  (
    '22222222-2222-4222-8222-000000000001',
    'tiktok',
    '7440100000000000001',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000001',
    'Inside a KES 165M Glass Pavilion in Karen',
    'Step inside 680 sqm of pure architectural calm in Karen. Double-height glass, Nero Marquina marble kitchen, and an 18m heated lap pool. #PurityHomes #KarenNairobi #LuxuryRealEstate',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    58,
    true,
    true,
    1,
    timezone('utc', now()) - interval '10 days'
  ),
  (
    '22222222-2222-4222-8222-000000000002',
    'tiktok',
    '7440100000000000002',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000002',
    'Private-Elevator Sky Penthouse Tour | Riverside',
    'Taking the biometric elevator straight to the 15th floor on Riverside Drive. Wait until you see the rooftop plunge pool at golden hour. #NairobiLuxury #PenthouseTour',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    46,
    true,
    true,
    2,
    timezone('utc', now()) - interval '8 days'
  ),
  (
    '22222222-2222-4222-8222-000000000003',
    'tiktok',
    '7440100000000000003',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000003',
    '2 High-Yield Nairobi Investment Homes Compared',
    'Kilimani duplex apartment vs. Lavington courtyard townhouse—two standout luxury investment picks delivering strong executive yields. Tap the residence tabs to compare both.',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    64,
    true,
    false,
    3,
    timezone('utc', now()) - interval '6 days'
  ),
  (
    '22222222-2222-4222-8222-000000000004',
    'tiktok',
    '7440100000000000004',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000004',
    'Morning Coffee Over the Indian Ocean | Diani Villa',
    'Six bedrooms, a 22-meter horizon infinity pool, and private coral cliff access in Diani. Full USD investment breakdown available on request. #DianiBeach #CoastalLuxury',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    52,
    true,
    false,
    4,
    timezone('utc', now()) - interval '4 days'
  ),
  -- Standalone Creator Journal Reel (No linked listing -> tests Editorial fallback)
  (
    '22222222-2222-4222-8222-000000000005',
    'tiktok',
    '7440100000000000005',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000005',
    '3 Things Smart Luxury Buyers Check Before Making an Offer',
    'Beyond marble countertops: borehole yield reports, zoning covenants, and orientation light studies. Save this before your next viewing. #RealEstateInvesting #PurityHomes',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    41,
    true,
    false,
    5,
    timezone('utc', now()) - interval '2 days'
  ),
  -- Hidden / Unpublished Reel (Admin-only -> verifies public filtering)
  (
    '22222222-2222-4222-8222-000000000006',
    'tiktok',
    '7440100000000000006',
    'https://www.tiktok.com/@_purityhomes/video/7440100000000000006',
    'Karen Pavilion Twilight Kitchen Cut (Hidden Draft)',
    'Secondary twilight walkthrough clip kept hidden for admin testing.',
    'https://images.unsplash.com/photo-1600086827875-a63b01f1335c?auto=format&fit=crop&w=900&h=1600&q=80',
    null,
    34,
    false,
    false,
    6,
    timezone('utc', now()) - interval '1 day'
  )
on conflict (id) do update set
  platform = excluded.platform,
  external_id = excluded.external_id,
  source_url = excluded.source_url,
  title = excluded.title,
  caption = excluded.caption,
  cached_thumbnail_path = excluded.cached_thumbnail_path,
  duration_seconds = excluded.duration_seconds,
  is_published = excluded.is_published,
  is_featured = excluded.is_featured,
  display_order = excluded.display_order,
  posted_at = excluded.posted_at;

-- ----------------------------------------------------------------------------
-- 4. LISTING <-> SOCIAL LINKS (1-to-1, 1-to-Many & Many-to-1 Switcher Test)
-- ----------------------------------------------------------------------------
insert into public.listing_social_links (
  listing_id,
  social_post_id,
  is_primary_tour,
  sort_order
)
values
  -- Karen Glass Pavilion -> Reel 1 (primary) + Reel 6 (hidden draft test)
  ('11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000001', true, 0),
  ('11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000006', false, 1),
  -- Riverside Sky Penthouse -> Reel 2
  ('11111111-1111-4111-8111-000000000002', '22222222-2222-4222-8222-000000000002', true, 0),
  -- Reel 3 shared across BOTH Kilimani & Lavington (tests Residence 01 / 02 switcher in /tours)
  ('11111111-1111-4111-8111-000000000003', '22222222-2222-4222-8222-000000000003', true, 0),
  ('11111111-1111-4111-8111-000000000004', '22222222-2222-4222-8222-000000000003', false, 1),
  -- Diani Coral Cliff Villa -> Reel 4
  ('11111111-1111-4111-8111-000000000005', '22222222-2222-4222-8222-000000000004', true, 0)
on conflict (listing_id, social_post_id) do update set
  is_primary_tour = excluded.is_primary_tour,
  sort_order = excluded.sort_order;

-- ----------------------------------------------------------------------------
-- 5. LISTING MEDIA (Clean Replace for Seeded Listings to Honor uq_listing_single_cover)
-- ----------------------------------------------------------------------------
delete from public.listing_media
where listing_id in (
  '11111111-1111-4111-8111-000000000001',
  '11111111-1111-4111-8111-000000000002',
  '11111111-1111-4111-8111-000000000003',
  '11111111-1111-4111-8111-000000000004',
  '11111111-1111-4111-8111-000000000005',
  '11111111-1111-4111-8111-000000000006',
  '11111111-1111-4111-8111-000000000007',
  '11111111-1111-4111-8111-000000000008'
);

insert into public.listing_media (
  id,
  listing_id,
  storage_path,
  alt_text,
  caption,
  width,
  height,
  sort_order,
  is_cover,
  linked_social_post_id
)
values
  -- Listing 1: The Karen Glass Pavilion (6 photos -> tests "+3 More Photos" lightbox + Reel tags)
  (
    '33333333-3333-4333-8333-000000000001',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85',
    'The Karen Glass Pavilion illuminated facade at twilight',
    'South-west twilight elevation with cantilevered roof',
    1600, 1067, 0, true,
    '22222222-2222-4222-8222-000000000001'
  ),
  (
    '33333333-3333-4333-8333-000000000002',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1600086827875-a63b01f1335c?auto=format&fit=crop&w=1600&q=85',
    'Indoor-outdoor living pavilion and marble kitchen',
    'Retractable glass walls opening onto terrace',
    1600, 1067, 1, false,
    '22222222-2222-4222-8222-000000000001'
  ),
  (
    '33333333-3333-4333-8333-000000000003',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=85',
    'Minimalist double-height living salon',
    'Bespoke monochrome seating and gallery wall',
    1600, 1067, 2, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000004',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1600&q=85',
    'Architectural garden pavilion and stone walkway',
    'Landscaped private courtyard',
    1600, 1067, 3, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000005',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1600&q=85',
    'Sunlit glass dining gallery',
    'Views over indigenous acacia canopy',
    1600, 1067, 4, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000006',
    '11111111-1111-4111-8111-000000000001',
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
    'Primary suite lounge and dressing corridor',
    'Warm timber accents against gallery alabaster walls',
    1600, 1067, 5, false,
    null
  ),

  -- Listing 2: The Obsidian Sky Penthouse (4 photos)
  (
    '33333333-3333-4333-8333-000000000007',
    '11111111-1111-4111-8111-000000000002',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=85',
    'Obsidian Sky Penthouse panoramic reception room',
    'Crown-floor reception space with skyline views',
    1600, 1067, 0, true,
    '22222222-2222-4222-8222-000000000002'
  ),
  (
    '33333333-3333-4333-8333-000000000008',
    '11111111-1111-4111-8111-000000000002',
    'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1600&q=85',
    'Dark walnut and monochrome evening lounge',
    'Private cocktail salon',
    1600, 1067, 1, false,
    '22222222-2222-4222-8222-000000000002'
  ),
  (
    '33333333-3333-4333-8333-000000000009',
    '11111111-1111-4111-8111-000000000002',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1600&q=85',
    'Minimalist entertaining terrace lounge',
    null,
    1600, 1067, 2, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000010',
    '11111111-1111-4111-8111-000000000002',
    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1600&q=85',
    'Acoustic floor-to-ceiling glazing detail',
    null,
    1600, 1067, 3, false,
    null
  ),

  -- Listing 3: Kilimani Atrium Signature Residence (3 photos)
  (
    '33333333-3333-4333-8333-000000000011',
    '11111111-1111-4111-8111-000000000003',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=85',
    'Kilimani Atrium duplex living space',
    null,
    1600, 1067, 0, true,
    '22222222-2222-4222-8222-000000000003'
  ),
  (
    '33333333-3333-4333-8333-000000000012',
    '11111111-1111-4111-8111-000000000003',
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
    'Bespoke open-plan lounge and dining zone',
    null,
    1600, 1067, 1, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000013',
    '11111111-1111-4111-8111-000000000003',
    'https://images.unsplash.com/photo-1600086827875-a63b01f1335c?auto=format&fit=crop&w=1600&q=85',
    'Minimalist kitchen with matte black cabinetry',
    null,
    1600, 1067, 2, false,
    null
  ),

  -- Listing 4: Lavington Courtyard Townhouse (3 photos)
  (
    '33333333-3333-4333-8333-000000000014',
    '11111111-1111-4111-8111-000000000004',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=85',
    'Lavington Courtyard Townhouse modern facade',
    null,
    1600, 1067, 0, true,
    '22222222-2222-4222-8222-000000000003'
  ),
  (
    '33333333-3333-4333-8333-000000000015',
    '11111111-1111-4111-8111-000000000004',
    'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1600&q=85',
    'Private landscaped garden terrace',
    null,
    1600, 1067, 1, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000016',
    '11111111-1111-4111-8111-000000000004',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1600&q=85',
    'Sunlit family reception room',
    null,
    1600, 1067, 2, false,
    null
  ),

  -- Listing 5: Diani Coral Cliff Oceanfront Villa (3 photos)
  (
    '33333333-3333-4333-8333-000000000017',
    '11111111-1111-4111-8111-000000000005',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1600&q=85',
    'Diani Coral Cliff Villa pool and whitewashed pavilion',
    '22-meter horizon pool overlooking the reef',
    1600, 1067, 0, true,
    '22222222-2222-4222-8222-000000000004'
  ),
  (
    '33333333-3333-4333-8333-000000000018',
    '11111111-1111-4111-8111-000000000005',
    'https://images.unsplash.com/photo-1602343168117-bb8ffe3e2e9f?auto=format&fit=crop&w=1600&q=85',
    'Coastal courtyard terrace and loungers',
    null,
    1600, 1067, 1, false,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000019',
    '11111111-1111-4111-8111-000000000005',
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=85',
    'Resort-grade evening pool deck illumination',
    null,
    1600, 1067, 2, false,
    null
  ),

  -- Listing 6: Muthaiga Monolith Estate (Sold Archive, 2 photos)
  (
    '33333333-3333-4333-8333-000000000020',
    '11111111-1111-4111-8111-000000000006',
    'https://images.unsplash.com/photo-1605146769289-440113cc3d00?auto=format&fit=crop&w=1600&q=85',
    'Muthaiga Monolith Estate driveway and entrance facade',
    null,
    1600, 1067, 0, true,
    null
  ),
  (
    '33333333-3333-4333-8333-000000000021',
    '11111111-1111-4111-8111-000000000006',
    'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=85',
    'Manicured estate gardens and pavilion',
    null,
    1600, 1067, 1, false,
    null
  ),

  -- Listing 7: Westlands Gallery Loft (1-photo sparse edge case)
  (
    '33333333-3333-4333-8333-000000000022',
    '11111111-1111-4111-8111-000000000007',
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
    'Westlands Gallery Loft monochrome living room',
    null,
    1600, 1067, 0, true,
    null
  ),

  -- Listing 8: Gigiri Draft (Admin preview only)
  (
    '33333333-3333-4333-8333-000000000023',
    '11111111-1111-4111-8111-000000000008',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=85',
    'Gigiri Diplomatic Sanctuary draft preview',
    null,
    1600, 1067, 0, true,
    null
  );

-- ----------------------------------------------------------------------------
-- 6. SAMPLE INQUIRIES (Covers All inquiry_intent & inquiry_status Enums)
-- ----------------------------------------------------------------------------
insert into public.inquiries (
  id,
  listing_id,
  source_social_post_id,
  full_name,
  email,
  phone,
  intent,
  preferred_date,
  message,
  status,
  admin_notes
)
values
  (
    '44444444-4444-4444-8444-000000000001',
    '11111111-1111-4111-8111-000000000001',
    '22222222-2222-4222-8222-000000000001',
    'Amina Kamau',
    'amina.kamau@example.com',
    '+254712345001',
    'viewing',
    current_date + 3,
    'Saw the TikTok walkthrough of The Karen Glass Pavilion—could we schedule a private morning viewing this week?',
    'new',
    null
  ),
  (
    '44444444-4444-4444-8444-000000000002',
    '11111111-1111-4111-8111-000000000002',
    '22222222-2222-4222-8222-000000000002',
    'David Ochieng',
    'david.ochieng@example.com',
    '+254722345002',
    'buy',
    current_date + 5,
    'Requesting the private price dossier and floor plans for The Obsidian Sky Penthouse.',
    'contacted',
    'Sent PDF brochure via WhatsApp; awaiting confirmation for Friday 11 AM.'
  ),
  (
    '44444444-4444-4444-8444-000000000003',
    '11111111-1111-4111-8111-000000000003',
    '22222222-2222-4222-8222-000000000003',
    'Grace Wanjiku',
    'grace.wanjiku@example.com',
    '+447700900123',
    'invest',
    current_date + 7,
    'Diaspora investor interested in comparing net rental yields between the Kilimani duplex and Diani villa.',
    'scheduled',
    'Zoom portfolio walk-through booked for next Tuesday.'
  ),
  (
    '44444444-4444-4444-8444-000000000004',
    null,
    '22222222-2222-4222-8222-000000000005',
    'Samuel Njoroge',
    's.njoroge@example.com',
    '+254733345004',
    'sell',
    null,
    'Looking to list a 5-bedroom contemporary villa in Runda with full video marketing.',
    'new',
    null
  ),
  (
    '44444444-4444-4444-8444-000000000005',
    '11111111-1111-4111-8111-000000000006',
    null,
    'Claire Mutua',
    'claire.mutua@example.com',
    '+254711345005',
    'general',
    null,
    'Interested in similar off-market 1-acre residences in Old Muthaiga.',
    'closed',
    'Added to private buyer registry.'
  )
on conflict (id) do update set
  listing_id = excluded.listing_id,
  source_social_post_id = excluded.source_social_post_id,
  full_name = excluded.full_name,
  email = excluded.email,
  phone = excluded.phone,
  intent = excluded.intent,
  preferred_date = excluded.preferred_date,
  message = excluded.message,
  status = excluded.status,
  admin_notes = excluded.admin_notes;

commit;