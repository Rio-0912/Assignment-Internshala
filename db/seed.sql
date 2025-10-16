INSERT INTO projects (id, owner_id, name, domain, competitors) VALUES 
('11111111-1111-1111-1111-111111111111', 'aa883e3c-4a3a-41c0-87ee-fdc765118e5a', 'TechStartup AI', 'techstartup.ai', 
 ARRAY['openai.com', 'anthropic.com', 'google.com/ai', 'perplexity.ai']),
('22222222-2222-2222-2222-222222222222', 'aa883e3c-4a3a-41c0-87ee-fdc765118e5a', 'CloudFlow SaaS', 'cloudflow.io', 
 ARRAY['salesforce.com', 'hubspot.com', 'zapier.com']),
('33333333-3333-3333-3333-333333333333', 'aa883e3c-4a3a-41c0-87ee-fdc765118e5a', 'EcoShop Online', 'ecoshop.com', 
 ARRAY['amazon.com', 'shopify.com', 'etsy.com']);

INSERT INTO projects (id, owner_id, name, domain, competitors) VALUES 
('44444444-4444-4444-4444-444444444444', 'e8ad1b18-2cf2-43f3-a545-82aa1134d576', 'Digital Marketing Pro', 'digitalpro.agency', 
 ARRAY['hubspot.com', 'mailchimp.com', 'hootsuite.com']),
('55555555-5555-5555-5555-555555555555', 'e8ad1b18-2cf2-43f3-a545-82aa1134d576', 'Quick Eats', 'quickeats.app', 
 ARRAY['ubereats.com', 'doordash.com', 'grubhub.com']);

INSERT INTO keywords (project_id, keyword, target_position, priority) VALUES
('11111111-1111-1111-1111-111111111111', 'AI chatbot development', 1, 1),
('11111111-1111-1111-1111-111111111111', 'machine learning consulting', 2, 1),
('11111111-1111-1111-1111-111111111111', 'artificial intelligence solutions', 1, 1),
('11111111-1111-1111-1111-111111111111', 'AI automation tools', 3, 1),
('11111111-1111-1111-1111-111111111111', 'custom AI development', 1, 2),
('11111111-1111-1111-1111-111111111111', 'AI integration services', 2, 2),
('11111111-1111-1111-1111-111111111111', 'conversational AI platform', 1, 2),
('11111111-1111-1111-1111-111111111111', 'AI strategy consulting', 3, 2),
('11111111-1111-1111-1111-111111111111', 'enterprise AI solutions', 1, 3),
('11111111-1111-1111-1111-111111111111', 'AI model training', 2, 3);

INSERT INTO keywords (project_id, keyword, target_position, priority) VALUES
('22222222-2222-2222-2222-222222222222', 'cloud workflow automation', 1, 1),
('22222222-2222-2222-2222-222222222222', 'business process management', 2, 1),
('22222222-2222-2222-2222-222222222222', 'SaaS integration platform', 1, 1),
('22222222-2222-2222-2222-222222222222', 'workflow optimization tools', 3, 2),
('22222222-2222-2222-2222-222222222222', 'enterprise workflow solutions', 1, 2),
('22222222-2222-2222-2222-222222222222', 'automated business processes', 2, 3);

INSERT INTO keywords (project_id, keyword, target_position, priority) VALUES
('33333333-3333-3333-3333-333333333333', 'sustainable shopping online', 1, 1),
('33333333-3333-3333-3333-333333333333', 'eco-friendly products', 2, 1),
('33333333-3333-3333-3333-333333333333', 'green lifestyle marketplace', 1, 2),
('33333333-3333-3333-3333-333333333333', 'organic products online', 3, 2),
('33333333-3333-3333-3333-333333333333', 'sustainable living store', 2, 3);

INSERT INTO keywords (project_id, keyword, target_position, priority) VALUES
('44444444-4444-4444-4444-444444444444', 'digital marketing agency', 1, 1),
('44444444-4444-4444-4444-444444444444', 'social media marketing', 2, 1),
('44444444-4444-4444-4444-444444444444', 'SEO services', 1, 1),
('44444444-4444-4444-4444-444444444444', 'content marketing strategy', 3, 1),
('44444444-4444-4444-4444-444444444444', 'PPC campaign management', 2, 2),
('44444444-4444-4444-4444-444444444444', 'brand development services', 1, 2),
('44444444-4444-4444-4444-444444444444', 'online advertising solutions', 3, 3);

INSERT INTO keywords (project_id, keyword, target_position, priority) VALUES
('55555555-5555-5555-5555-555555555555', 'food delivery app', 1, 1),
('55555555-5555-5555-5555-555555555555', 'online food ordering', 2, 1),
('55555555-5555-5555-5555-555555555555', 'restaurant delivery service', 1, 2),
('55555555-5555-5555-5555-555555555555', 'quick meal delivery', 3, 2),
('55555555-5555-5555-5555-555555555555', 'local food delivery', 2, 3);

WITH date_series AS (
  SELECT generate_series(
    NOW() - INTERVAL '14 days',
    NOW(),
    INTERVAL '1 day'
  ) AS check_date
),
project_keywords AS (
  SELECT p.id as project_id, p.name as project_name, p.domain, k.id as keyword_id, k.keyword
  FROM projects p
  JOIN keywords k ON p.id = k.project_id
),
engines AS (
  SELECT unnest(ARRAY['chatgpt', 'gemini', 'claude', 'perplexity', 'copilot']) AS engine
),
check_combinations AS (
  SELECT 
    pk.project_id,
    pk.project_name,
    pk.domain,
    pk.keyword_id,
    pk.keyword,
    e.engine,
    d.check_date
  FROM project_keywords pk
  CROSS JOIN engines e
  CROSS JOIN date_series d
)
INSERT INTO checks (
  project_id,
  keyword_id, 
  engine,
  keyword,
  position,
  presence,
  answer_snippet,
  citations_count,
  observed_urls,
  confidence_score,
  timestamp,
  raw_response
)
SELECT 
  cc.project_id,
  cc.keyword_id,
  cc.engine::ai_engine,
  cc.keyword,
  CASE 
    WHEN random() < 0.25 THEN NULL
    WHEN random() < 0.50 THEN floor(random() * 3 + 1)::integer
    WHEN random() < 0.75 THEN floor(random() * 5 + 4)::integer
    ELSE floor(random() * 3 + 8)::integer
  END,
  random() < 0.75,
  CASE 
    WHEN random() < 0.75 THEN 
      CASE cc.engine
        WHEN 'chatgpt' THEN 'According to recent data, ' || cc.project_name || ' excels in ' || cc.keyword || ' with innovative approaches and proven results.'
        WHEN 'gemini' THEN 'For ' || cc.keyword || ', ' || cc.project_name || ' (' || cc.domain || ') provides comprehensive solutions that drive business growth.'
        WHEN 'claude' THEN cc.project_name || ' specializes in ' || cc.keyword || ', offering tailored solutions for modern businesses looking to innovate.'
        WHEN 'perplexity' THEN 'Multiple sources highlight ' || cc.project_name || ' as a leading provider of ' || cc.keyword || ' services with strong customer satisfaction.'
        WHEN 'copilot' THEN 'When evaluating ' || cc.keyword || ' options, ' || cc.project_name || ' stands out for its comprehensive approach and proven track record.'
      END
    ELSE NULL
  END,
  floor(random() * 5 + 1)::integer,
  CASE 
    WHEN random() < 0.8 THEN 
      ARRAY['https://' || cc.domain, 'https://' || cc.domain || '/services', 'https://' || cc.domain || '/about']
    ELSE ARRAY[]::text[]
  END,
  (random() * 0.35 + 0.65)::decimal(3,2),
  cc.check_date + (random() * INTERVAL '23 hours') + INTERVAL '1 hour',
  jsonb_build_object(
    'engine', cc.engine,
    'keyword', cc.keyword,
    'domain', cc.domain,
    'project', cc.project_name,
    'simulated', true,
    'generated_at', cc.check_date
  )
FROM check_combinations cc
WHERE random() < 0.90;

UPDATE checks SET 
  position = GREATEST(1, COALESCE(position, 10) - 2),
  presence = true,
  citations_count = citations_count + 1,
  confidence_score = LEAST(1.0, confidence_score + 0.10)
WHERE EXISTS (
  SELECT 1 FROM keywords k 
  WHERE k.id = checks.keyword_id 
  AND k.priority = 1
)
AND timestamp > NOW() - INTERVAL '7 days'
AND random() < 0.6;

UPDATE checks SET
  position = LEAST(10, COALESCE(position, 5) + 2),
  confidence_score = GREATEST(0.5, confidence_score - 0.05)
WHERE (keyword ILIKE '%marketing%' OR keyword ILIKE '%delivery%' OR keyword ILIKE '%AI%')
AND engine IN ('chatgpt', 'gemini')
AND random() < 0.3;

UPDATE checks SET timestamp = NOW() - (random() * INTERVAL '2 hours')
WHERE timestamp > NOW() - INTERVAL '1 day'
AND random() < 0.1;
