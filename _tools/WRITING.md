# Writing for the knowledge hub

Readers: business owners and beginners anywhere in the world. Write like a senior marketer explaining to a friend.

Voice
- Say "we", "us" and "our", not "I", "me" and "my".
- Plain, short sentences. Say the useful thing in the first line. No em dashes, no emojis, no slogans, no "Here's the thing".
- No invented numbers, stories or client results. Made-up examples must be labelled.
- Never publish client spend, revenue or guest counts.
- Use examples from different countries. Prices in US dollars. Kenya can appear as one example among others.
- Deep hotel SEO goes in the Found newsletter. Keep it out of here.

Facts
- Check every fact on the company's own page (Google, Meta, OpenAI and so on) and link to it.
- Say who has the feature. If it is a test, or only in some countries, say which.

Each article
- File: `_posts/YYYY-MM-DD-short-name.md`, dated the day it goes live. 300 to 500 words.
- Front matter: `layout: post`, `title`, `description` (one line), `topic` (one from `_data/topics.yml`), optional `also` (second topic), `kind: news` or `kind: guide`.
- News also needs `order`, `image` and `alt`. `order: 1` is the big story, so push the older ones down by the number added.
- Guides need `step` (their place in Start here).
- Include exact steps: what to click, in order. End with what to do next.

Pictures
- Real screenshots taken that day from the official page. Leave out the mouse pointer, account pictures, names, notifications and any client data.
- Do not use photos of public figures.
- Save as webp in `assets/blog/`: `name.webp` for the article, `name-t.webp` at 960x600 for the hub.
- Caption with a link to the page and the date checked.

Check with `python3 _tools/preview.py`. Every line should end in `[0, 0] []`.
Add any new marketing word to `_data/words.yml`, in A to Z order.
