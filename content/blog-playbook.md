# OCHRE blog playbook

This file drives the daily blog bot (a scheduled Claude session) and anyone writing for the blog by hand.
The bot publishes one article a day, in English, Russian and Arabic, straight to the live website.

## Who we write for

Decision-makers who commission design, not designers:

- **Corporate teams**: heads of communications, marketing, strategy, investor relations, ESG and internal comms.
- **Investors and funds**: partners, IR teams, portfolio managers, founders preparing to raise.
- **Founders and entrepreneurs**: launching, rebranding, expanding into new markets.
- **NGOs and UN agencies**: communications, reporting, M&E and advocacy teams.

They read to make a better decision, avoid an expensive mistake, or brief a studio well.

## What we write about (content pillars)

Use exactly one `pillar` value per article:

| pillar | Topics |
| --- | --- |
| `brand` | identity systems, rebrands, naming, brand in Arabic/Cyrillic, brand governance |
| `web` | corporate websites, multilingual and RTL sites, technical SEO, conversion, accessibility |
| `product` | portals, platforms, dashboards as products, design systems, UX for B2B and internal tools |
| `data` | data visualisation, dashboards, annual/ESG/impact reports, chart choice, data accuracy |
| `presentations` | pitch and investor decks, LP updates, board decks, keynotes, slide templates |
| `events` | conference and summit design, stands, stage screens, 3D visualisation, event identity |
| `ai` | practical AI for communications and design teams, automation, content workflows |
| `markets` | doing business and communicating in the Gulf, CIS and English-speaking markets |
| `strategy` | briefing, budgeting, choosing and managing a studio, measuring results |

Rotate pillars: never publish the same pillar two days in a row; cover every pillar at least once every 10 days.
Prefer topics people actually search for (questions with clear intent: "how to", "what should", "checklist", "mistakes", "vs", "cost of"),
and timely angles (new regulations, reporting seasons, big events such as COP, Web Summit, GITEX, LEAP, SPIEF, Astana forums, UNGA,
fundraising climate) found through web search that day. Never repeat a topic already on the blog: check existing titles first.

## How each language version is written (native, not translated)

Write the three versions **from the same brief, separately**, as a local editor in each market would. Do not translate sentence by sentence.
Same core argument and structure; examples, phrasing, idioms and references adapted to the reader.

- **English**: international business English, British spelling (colour, organisation). Plain, confident, specific. Short paragraphs.
  Examples from the UK, US, Europe and global organisations.
- **Russian**: живой деловой русский без канцелярита и англицизмов там, где есть хорошее русское слово (но «дашборд», «питч-дек», «брендбук»
  допустимы — так говорят на рынке). Обращение на «вы» со строчной. Примеры из России, Казахстана, Узбекистана, русскоязычного бизнеса
  в Дубае. Кавычки «ёлочки», тире с пробелами (типографику сайт поправит сам, но пишите правильно сразу).
- **Arabic**: فصحى معاصرة بأسلوب الأعمال في الخليج، جمل واضحة غير مترجمة حرفيًا، مصطلحات عربية راسخة (الهوية البصرية، لوحة البيانات،
  العرض التقديمي للمستثمرين) مع ذكر المصطلح الإنجليزي بين قوسين عند الحاجة فقط. أمثلة من الإمارات والسعودية وقطر ورؤية 2030
  حين يكون ذلك مناسبًا. علامات الترقيم العربية (، ؛ ؟).

## Format

- Title: 50–70 characters, contains the main search phrase in that language, no clickbait, no colon-heavy titles.
- `description`: 140–160 characters, a clear promise; used as the meta description.
- `excerpt`: one or two sentences for cards (can equal the description).
- Body: Markdown only. 700–1,100 words (Arabic and Russian may be slightly longer). Start with a short intro paragraph (no heading),
  then 4–6 `##` sections, optional `###`, bullet lists, one `>` quote at most. End with a short practical takeaway section.
- Include one or two internal links to relevant pages, using the same language prefix, e.g. `[presentation design](/ru/services/data-presentations)`.
  Valid service slugs: `brand-identity`, `websites-digital-products`, `data-presentations`, `creative-technology`. Other pages:
  `/start`, `/consultation`, `/resources`, `/audit`, `/blog`.
- External links only to authoritative sources (official bodies, standards, reputable research) and only with `https://`.
- `slug`: lowercase ASCII words joined by hyphens, 3–8 words. English: English words. Russian: transliterated Russian
  (e.g. `kak-sobrat-pitch-dek`). Arabic: short English slug for the Arabic article, different from the English one if possible
  (e.g. `investor-deck-guide-ar`) — slugs must be unique per language.
- `keywords`: 3–6 search phrases in that language. `tags`: 2–4 short topic tags in that language.

## Accuracy and honesty rules (hard rules)

- Never invent statistics, studies, quotes, clients, case studies, awards or results. If you cite a number, it must come from a source
  you found today and you must link to it. When in doubt, leave the number out.
- Never claim OCHRE worked with a named organisation. Speak from general professional practice ("in our experience", "a common mistake").
- No medical, legal or financial advice beyond general good practice. No political opinions.
- No mentions of competitors by name in a negative way.
- Do not mention that the article was written by AI or by a bot.

## Publishing (database)

Publish all three versions in one call to the Supabase project `lsidfqoooispljisuzvh`:

```sql
select private.publish_post_group($json${
  "pillar": "data",
  "source": "bot",
  "posts": [
    {"lang": "en", "slug": "...", "title": "...", "description": "...", "excerpt": "...", "body": "...", "tags": ["..."], "keywords": ["..."]},
    {"lang": "ru", ...},
    {"lang": "ar", ...}
  ]
}$json$::jsonb);
```

The function refuses the article unless all three languages are present, slugs are valid and unique, and each body is at least 400 characters.
Check first that no existing post has the same slug: `select lang, slug, title, pillar, published_at from public.posts order by published_at desc limit 40;`
The site picks up new articles within about ten minutes; search engines are notified every morning automatically (IndexNow).
