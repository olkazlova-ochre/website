insert into public.settings (key, value, is_public) values
('budget_ranges', '[
  {"id":"under_1k","label":"Under $1,000","points":5},
  {"id":"1k_3k","label":"$1,000–$3,000","points":12},
  {"id":"3k_5k","label":"$3,000–$5,000","points":18},
  {"id":"5k_10k","label":"$5,000–$10,000","points":24},
  {"id":"10k_25k","label":"$10,000–$25,000","points":28},
  {"id":"25k_plus","label":"$25,000+","points":30},
  {"id":"unsure","label":"Not sure yet","points":8}
]', true),
('scoring', '{
  "timeline_points": {"immediately":15,"2_weeks":13,"1_month":11,"3_months":7,"flexible":4},
  "core_services": ["brand_identity","website_design","website_development","ux_ui","digital_product","creative_direction","motion_3d","ai_solutions"],
  "thresholds": {"high":80,"qualified":60,"potential":40}
}', false),
('contact', '{
  "whatsapp_number": "",
  "telegram_username": "",
  "telegram_bot_username": "",
  "email": "",
  "booking_url": ""
}', true),
('automation', '{
  "follow_up_days": 7,
  "high_priority_follow_up_hours": 24,
  "send_confirmation_email": true,
  "notify_telegram": true
}', false),
('ctas', '{}', true)
on conflict (key) do nothing;
-- The server secret hash is set once per environment, never committed:
-- insert into private.config (key, value) values ('server_secret_sha256', encode(extensions.digest('<SERVER_RPC_SECRET>','sha256'),'hex'));
