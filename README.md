# Izzat Inks

Landing page and gallery for Izzat Inks, henna by appointment. Plain HTML, CSS and JavaScript, with no build step.

To preview it, run `python -m http.server` in this folder and open http://localhost:8000.

**Booking:** services, hours and locations come from Cal.com. The username and time zone are at the top of `booking.js`.

**Photos:** the gallery reads from Supabase, and the owner manages it at `/admin` with Google sign-in. The rules for who can change anything are in `supabase/migrations`. If Supabase can't be reached, the gallery shows the pictures in `index.html`.
