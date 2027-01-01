# Referral links (non-monetary attribution)

Referral links are implemented as account attribution only. They do not issue
FRC, cash, prizes, payouts or any other monetary benefit.

## Flow

1. The `20270101000100_referral_links.sql` migration creates one immutable UUID
   code per Auth user in `public.referral_codes`.
2. `public.my_referrals()` returns only the signed-in user's code and referrals.
3. A registration link carries `?ref=<uuid>` into Supabase signup metadata.
4. An Auth trigger records the new account in `public.referrals` after signup.
5. `referred_id` is unique and `referrer_id <> referred_id` is enforced by the
   database, preventing duplicate attribution and self-referral.
6. RLS allows a member to read only their own code and referrals. Clients cannot
   insert, update or delete attribution records.

The UI provides copy, a WhatsApp `wa.me` share link and the native Web Share API
when supported. Referral history is read from the database, not derived from
client counters.

## Activation and verification boundary

The migration must be applied to the intended Supabase project before links can
be generated. It intentionally does not alter the existing loyalty programme,
FRC ledger or reward release controls. Two-account hosted verification remains
required before advertising the feature as active:

- create or use an approved referring test account;
- copy/share its generated link;
- register a separate test account through the link and confirm the email;
- verify one `public.referrals` row with the correct referrer/referred UUIDs;
- retry the same link and a self-link to confirm both are rejected/no-op;
- verify the referring account sees the recorded status and no fabricated count.
