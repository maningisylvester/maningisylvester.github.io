---
layout: post
title: Why your emails go to spam
description: Three settings and a few habits decide whether people ever see your email.
topic: Email
kind: guide
step: 4
---
If you send emails from your own domain, like info@yourbusiness.co.ke, Gmail wants proof that they really come from you. Without it, they can go to spam or be refused.

<figure><img src="/assets/blog/gmail-rules.webp" width="735" height="255" alt="Gmail's email authentication requirements" loading="lazy"/><figcaption>From <a href="https://support.google.com/mail/answer/81126">Gmail's rules for senders</a>.</figcaption></figure>

## The three settings

They have ugly names. You only need to know what each one does.

- **SPF** is a list of who may send email for you.
- **DKIM** is a signature that shows the email wasn't changed on the way.
- **DMARC** tells Gmail what to do with emails that fail the first two.

Gmail asks every sender for SPF or DKIM. If you send 5,000 or more a day to Gmail addresses, you need all three. Set up all three anyway.

You add them where you bought your domain. If you use Mailchimp or something similar, look for **Domains** in its settings. It gives you the records to copy.

## Check yours in one minute

Send an email from your business address to your own Gmail. Open it on a computer, click the three dots, then **Show original**. Next to SPF, DKIM and DMARC you should see PASS.

## The habits

- Email people who asked to hear from you. Don't buy lists.
- Make it easy to unsubscribe. Someone who can't find the link will press "Report spam", and that hurts you more.
- Remove addresses that bounce.
- Send regularly. A list you ignore for a year forgets who you are.
- Write a subject line that says what is inside.
