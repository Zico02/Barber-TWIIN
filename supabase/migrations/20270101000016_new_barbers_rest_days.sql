-- Nassim: phone number + rest day Friday (5). Fahd: rest day Wednesday (3).
-- A missing weekday = barber off that day. Safe to run twice.
update public.barbers set phone = '+212712848438' where slug = 'nassim';

delete from public.availability a
 using public.barbers b
 where a.barber_id = b.id
   and ((b.slug = 'nassim' and a.weekday = 5)
     or (b.slug = 'fahd'   and a.weekday = 3));
