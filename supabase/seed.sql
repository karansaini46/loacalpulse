-- Seed Data for LocalPulse
-- 2 orgs, 3 sites, 20 uptime checks, 5 keywords, 10 reviews, 5 appointments.

DO $$
DECLARE
    org1_id UUID := gen_random_uuid();
    org2_id UUID := gen_random_uuid();
    user1_id UUID := '00000000-0000-0000-0000-000000000001';
    user2_id UUID := '00000000-0000-0000-0000-000000000002';
    
    site1_id UUID := gen_random_uuid();
    site2_id UUID := gen_random_uuid();
    site3_id UUID := gen_random_uuid();
    
    business1_id UUID := gen_random_uuid();
    business2_id UUID := gen_random_uuid();
    
    keyword1_id UUID := gen_random_uuid();
    keyword2_id UUID := gen_random_uuid();
    keyword3_id UUID := gen_random_uuid();
    keyword4_id UUID := gen_random_uuid();
    keyword5_id UUID := gen_random_uuid();
    
    appointment1_id UUID := gen_random_uuid();
    appointment2_id UUID := gen_random_uuid();
    appointment3_id UUID := gen_random_uuid();
    appointment4_id UUID := gen_random_uuid();
    appointment5_id UUID := gen_random_uuid();
BEGIN
    -- ORGANIZATIONS
    INSERT INTO organizations (id, name, slug, owner_id, plan_tier) VALUES
        (org1_id, 'Acme Corp', 'acme-corp', user1_id, 'pro'),
        (org2_id, 'Stark Industries', 'stark-industries', user2_id, 'agency');

    -- ORGANIZATION MEMBERS
    INSERT INTO organization_members (organization_id, user_id, role) VALUES
        (org1_id, user1_id, 'owner'),
        (org2_id, user2_id, 'owner');

    -- SITES
    INSERT INTO sites (id, organization_id, name, url, is_active, last_status, last_checked_at) VALUES
        (site1_id, org1_id, 'Acme Main', 'https://acme.com', true, 'up', NOW()),
        (site2_id, org1_id, 'Acme Blog', 'https://blog.acme.com', true, 'up', NOW()),
        (site3_id, org2_id, 'Stark Main', 'https://stark.com', true, 'up', NOW());

    -- UPTIME CHECKS (20 checks)
    -- site 1
    FOR i IN 1..8 LOOP
        INSERT INTO uptime_checks (site_id, status, response_time_ms, status_code, checked_at)
        VALUES (site1_id, 'up', 150 + (random() * 100)::int, 200, NOW() - (i || ' hours')::interval);
    END LOOP;
    -- site 2
    FOR i IN 1..7 LOOP
        INSERT INTO uptime_checks (site_id, status, response_time_ms, status_code, checked_at)
        VALUES (site2_id, 'up', 200 + (random() * 50)::int, 200, NOW() - (i || ' hours')::interval);
    END LOOP;
    -- site 3
    FOR i IN 1..5 LOOP
        INSERT INTO uptime_checks (site_id, status, response_time_ms, status_code, checked_at)
        VALUES (site3_id, 'up', 180 + (random() * 70)::int, 200, NOW() - (i || ' hours')::interval);
    END LOOP;

    -- KEYWORDS (5 keywords)
    INSERT INTO keywords (id, organization_id, keyword, target_url) VALUES
        (keyword1_id, org1_id, 'best anvils', 'https://acme.com/anvils'),
        (keyword2_id, org1_id, 'buy rocket skates', 'https://acme.com/skates'),
        (keyword3_id, org2_id, 'arc reactor', 'https://stark.com/arc'),
        (keyword4_id, org2_id, 'stark expo tickets', 'https://stark.com/expo'),
        (keyword5_id, org2_id, 'iron man suit for sale', 'https://stark.com/suits');

    -- RANK HISTORY (Some mock data)
    INSERT INTO rank_history (keyword_id, position, url_found, page) VALUES
        (keyword1_id, 3, 'https://acme.com/anvils', 1),
        (keyword2_id, 1, 'https://acme.com/skates', 1),
        (keyword3_id, 1, 'https://stark.com/arc', 1),
        (keyword4_id, 5, 'https://stark.com/expo', 1),
        (keyword5_id, 12, 'https://stark.com/suits', 2);

    -- BUSINESSES
    INSERT INTO businesses (id, organization_id, name, google_place_id, average_rating, total_reviews) VALUES
        (business1_id, org1_id, 'Acme Corp HQ', 'ChIJa_123', 4.5, 5),
        (business2_id, org2_id, 'Stark Tower', 'ChIJb_456', 4.9, 5);

    -- REVIEWS (10 reviews)
    INSERT INTO reviews (business_id, platform, reviewer_name, rating, review_text, external_id) VALUES
        (business1_id, 'google', 'Wile E. Coyote', 5, 'Great anvils!', 'ext_g1'),
        (business1_id, 'google', 'Road Runner', 1, 'Beep beep.', 'ext_g2'),
        (business1_id, 'yelp', 'Bugs Bunny', 4, 'Doc says its good.', 'ext_y1'),
        (business1_id, 'facebook', 'Daffy Duck', 3, 'Despicable service.', 'ext_f1'),
        (business1_id, 'tripadvisor', 'Porky Pig', 5, 'Th-th-that is all folks!', 'ext_t1'),
        
        (business2_id, 'google', 'Peter Parker', 5, 'Mr. Stark is the best.', 'ext_g3'),
        (business2_id, 'google', 'Happy Hogan', 5, 'Secured.', 'ext_g4'),
        (business2_id, 'yelp', 'Pepper Potts', 5, 'Excellent facilities.', 'ext_y2'),
        (business2_id, 'facebook', 'Bruce Banner', 4, 'Calming environment.', 'ext_f2'),
        (business2_id, 'tripadvisor', 'Steve Rogers', 5, 'I understood that reference.', 'ext_t2');

    -- APPOINTMENTS (5 appointments)
    INSERT INTO appointments (id, organization_id, client_name, client_email, service_name, appointment_at, duration_minutes, status) VALUES
        (appointment1_id, org1_id, 'Elmer Fudd', 'elmer@fudd.com', 'Hunting Supplies Consultation', NOW() + interval '1 day', 60, 'scheduled'),
        (appointment2_id, org1_id, 'Marvin the Martian', 'marvin@mars.com', 'Space Modulator Tech Support', NOW() + interval '2 days', 30, 'scheduled'),
        (appointment3_id, org2_id, 'Nick Fury', 'nick@shield.gov', 'Avenger Initiative Meeting', NOW() - interval '1 day', 120, 'completed'),
        (appointment4_id, org2_id, 'Natasha Romanoff', 'natasha@shield.gov', 'Debriefing', NOW() + interval '3 days', 45, 'scheduled'),
        (appointment5_id, org2_id, 'Clint Barton', 'clint@shield.gov', 'Equipment Upgrade', NOW() + interval '4 days', 90, 'scheduled');

    -- REMINDERS
    INSERT INTO reminders (appointment_id, channel, scheduled_for, message_body) VALUES
        (appointment1_id, 'email', NOW() + interval '1 day' - interval '1 hour', 'Reminder: Consultation at Acme'),
        (appointment2_id, 'sms', NOW() + interval '2 days' - interval '1 hour', 'Reminder: Tech support meeting');

END $$;
