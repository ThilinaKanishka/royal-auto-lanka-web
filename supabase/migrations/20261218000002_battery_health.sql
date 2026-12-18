-- ---------------------------------------------------------------------------
-- Hybrid and EV battery health (one check per hybrid or electric vehicle)
--
-- Electric (e.g. Nissan Leaf): capacity_bars (out of 12) and soh_percent.
-- Hybrid: hybrid_result, optional soh_percent (some testers give one) and notes.
-- photo: the tester / app screen.
-- ---------------------------------------------------------------------------

create table public.vehicle_battery_checks (
  vehicle_id     uuid primary key references public.vehicles (id) on delete cascade,
  checked_on     date not null,
  capacity_bars  int check (capacity_bars between 0 and 12),
  soh_percent    numeric(4, 1) check (soh_percent between 0 and 100),
  hybrid_result  text check (hybrid_result in ('excellent', 'good', 'fair', 'weak')),
  notes          jsonb not null default '{"en": ""}' check (public.is_localized(notes)),
  photo          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger vehicle_battery_checks_set_updated_at
  before update on public.vehicle_battery_checks
  for each row execute function public.set_updated_at();

alter table public.vehicle_battery_checks enable row level security;

create policy "vehicle_battery_checks: public reads published"
  on public.vehicle_battery_checks for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.published and v.fuel in ('hybrid', 'electric')
    )
    or (select public.is_admin())
  );

create policy "vehicle_battery_checks: admins insert"
  on public.vehicle_battery_checks for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "vehicle_battery_checks: admins update"
  on public.vehicle_battery_checks for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "vehicle_battery_checks: admins delete"
  on public.vehicle_battery_checks for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.vehicle_battery_checks to anon, authenticated;
grant insert, update, delete on public.vehicle_battery_checks to authenticated;

-- ---------------------------------------------------------------------------
-- Draft article for the owner to review (linked from the battery card once
-- it is published). Publishing needs a cover image, added in the admin.
-- ---------------------------------------------------------------------------

insert into public.articles (slug, title, excerpt, content, category_id, seo_title, seo_description, status)
values (
  'check-used-aqua-prius-leaf-battery',
  jsonb_build_object(
    'en', $t$How to check the battery of a used Aqua, Prius or Leaf before you buy$t$,
    'si', $t$පාවිච්චි කළ Aqua, Prius හෝ Leaf එකක බැටරිය මිලදී ගැනීමට පෙර පරීක්ෂා කරන්නේ කෙසේද$t$,
    'ta', $t$பயன்படுத்திய Aqua, Prius அல்லது Leaf வாங்கும் முன் பேட்டரியை எப்படிச் சரிபார்ப்பது$t$
  ),
  jsonb_build_object(
    'en', $t$The battery is the most expensive part of a hybrid or electric car. Here is how to check it in a few minutes, what the numbers mean and when to walk away.$t$,
    'si', $t$හයිබ්‍රිඩ් හෝ විදුලි වාහනයක වඩාත්ම මිල අධික කොටස බැටරියයි. මිනිත්තු කිහිපයකින් එය පරීක්ෂා කරන ආකාරය, අංකවල තේරුම සහ ඉවත් විය යුතු අවස්ථා මෙන්න.$t$,
    'ta', $t$ஹைப்ரிட் அல்லது மின்சார வாகனத்தின் மிக விலையுயர்ந்த பகுதி பேட்டரி. சில நிமிடங்களில் அதை எப்படிச் சரிபார்ப்பது, எண்கள் எதைக் குறிக்கின்றன, எப்போது விலகுவது என்பது இங்கே.$t$
  ),
  jsonb_build_object(
    'en', $c$<p>On a used Toyota Aqua, Toyota Prius or Nissan Leaf, the battery decides how much you will spend in the coming years. A healthy battery can last many more years; a tired one can cost a large part of the car's value to replace. These checks take a few minutes.</p>
<h2>Hybrids: Toyota Aqua and Prius</h2>
<h3>1. Warning lights and messages</h3>
<p>Switch on the car and watch the dashboard. A "Check Hybrid System" message or a warning light that stays on is a reason to stop and have the car scanned before going further.</p>
<h3>2. Watch the battery gauge on a test drive</h3>
<p>Open the energy monitor. On a normal drive the battery bars should go up and down slowly. If they drop from full to almost empty in a minute, or jump up and down, the battery may be weak.</p>
<h3>3. Listen to the engine at idle</h3>
<p>With the car warm and the battery charged, the engine should stop often at idle. If it keeps running all the time, even with the air conditioning off, ask why.</p>
<h3>4. Scan the battery with an app</h3>
<p>A Bluetooth OBD2 adapter and a hybrid app (for example Dr. Prius or Hybrid Assistant) show the voltage of each battery block. Healthy blocks have very similar voltages; a large difference between blocks points to weak cells.</p>
<h3>5. Check the battery cooling fan</h3>
<p>The battery is cooled by a small fan near the rear seat. A fan and filter full of dust make the battery hot, which shortens its life. Ask when it was last cleaned.</p>
<h2>Electric: Nissan Leaf</h2>
<h3>1. Count the capacity bars</h3>
<p>Next to the charge gauge, the Leaf shows up to 12 capacity bars. 12 bars is best. The first bar goes at about 85% health, and each next bar is roughly 6 to 7 percentage points less.</p>
<h3>2. Read the state of health (SOH)</h3>
<p>With an OBD2 adapter and the LeafSpy app you can see the exact state of health in percent, the number of quick charges and the cell voltages. Many quick charges in a hot climate wear the battery faster.</p>
<h3>3. Test the real range</h3>
<p>The range shown on the dashboard is only an estimate. If you can, drive a known distance and see how much charge it used.</p>
<h2>When to walk away</h2>
<ul>
<li>A hybrid system warning that comes back after clearing</li>
<li>Battery bars that fall or jump quickly while driving</li>
<li>A Leaf with few capacity bars for its price</li>
<li>A seller who does not allow a battery scan</li>
</ul>
<h2>How we help</h2>
<p>At Royal Auto Lanka we test the battery of every hybrid and electric vehicle we sell and show the result on the vehicle page, with a photo of the test screen. Ask us on WhatsApp if you have questions about a battery.</p>$c$,
    'si', $c$<p>පාවිච්චි කළ Toyota Aqua, Toyota Prius හෝ Nissan Leaf එකක, ඉදිරි වසරවල ඔබට වැය වන මුදල තීරණය කරන්නේ බැටරියයි. හොඳ තත්ත්වයේ බැටරියක් තවත් වසර ගණනාවක් පවතී; දුර්වල බැටරියක් මාරු කිරීමට වාහනයේ වටිනාකමෙන් විශාල කොටසක් වැය විය හැක. මෙම පරීක්ෂණ සඳහා ගත වන්නේ මිනිත්තු කිහිපයක් පමණි.</p>
<h2>හයිබ්‍රිඩ්: Toyota Aqua සහ Prius</h2>
<h3>1. අනතුරු ඇඟවීමේ ලාම්පු සහ පණිවිඩ</h3>
<p>වාහනය ආරම්භ කර ඩෑෂ්බෝඩ් එක බලන්න. "Check Hybrid System" පණිවිඩයක් හෝ නොනිවී දැල්වෙන අනතුරු ඇඟවීමේ ලාම්පුවක් තිබේ නම්, ඉදිරියට යාමට පෙර වාහනය ස්කෑන් කරවන්න.</p>
<h3>2. ධාවන පරීක්ෂණයේදී බැටරි මීටරය බලන්න</h3>
<p>Energy monitor එක විවෘත කරන්න. සාමාන්‍ය ධාවනයේදී බැටරි තීරු සෙමින් ඉහළ පහළ යා යුතුය. මිනිත්තුවකින් පිරුණු තත්ත්වයේ සිට හිස් වීමට ආසන්න වුවහොත් හෝ ඉහළ පහළ පනිනවා නම්, බැටරිය දුර්වල විය හැක.</p>
<h3>3. නිෂ්ක්‍රීයව තිබියදී එන්ජිමට සවන් දෙන්න</h3>
<p>වාහනය උණුසුම් වී බැටරිය ආරෝපිතව ඇති විට, නිශ්චලව සිටියදී එන්ජිම නිතර නතර විය යුතුය. AC නිවා තිබියදීත් එය නොනවත්වා ක්‍රියා කරයි නම්, හේතුව විමසන්න.</p>
<h3>4. ඇප් එකකින් බැටරිය ස්කෑන් කරන්න</h3>
<p>Bluetooth OBD2 ඇඩැප්ටරයක් සහ හයිබ්‍රිඩ් ඇප් එකක් (උදා: Dr. Prius හෝ Hybrid Assistant) මඟින් එක් එක් බැටරි කොටසේ වෝල්ටීයතාව පෙන්වයි. හොඳ කොටස්වල වෝල්ටීයතා බොහෝ දුරට සමානයි; කොටස් අතර විශාල වෙනසක් දුර්වල සෛල පෙන්නුම් කරයි.</p>
<h3>5. බැටරි සිසිලන පංකාව පරීක්ෂා කරන්න</h3>
<p>බැටරිය සිසිල් කරන්නේ පසු ආසනය අසල ඇති කුඩා පංකාවකිනි. දූවිලි පිරුණු පංකාවක් සහ පෙරනයක් බැටරිය රත් කරයි; එය බැටරියේ ආයු කාලය අඩු කරයි. අවසන් වරට පිරිසිදු කළේ කවදාදැයි විමසන්න.</p>
<h2>විදුලි: Nissan Leaf</h2>
<h3>1. ධාරිතා තීරු ගණන් කරන්න</h3>
<p>ආරෝපණ මීටරය අසල Leaf එක ධාරිතා තීරු 12ක් දක්වා පෙන්වයි. තීරු 12 හොඳම තත්ත්වයයි. පළමු තීරුව නැති වන්නේ සෞඛ්‍යය 85% පමණ වූ විටය; ඉන්පසු සෑම තීරුවක්ම ආසන්න වශයෙන් ප්‍රතිශත ඒකක 6–7ක් අඩුවීමකි.</p>
<h3>2. බැටරි සෞඛ්‍යය (SOH) කියවන්න</h3>
<p>OBD2 ඇඩැප්ටරයක් සහ LeafSpy ඇප් එක මඟින් නිවැරදි සෞඛ්‍ය ප්‍රතිශතය, ඉක්මන් ආරෝපණ (quick charge) ගණන සහ සෛල වෝල්ටීයතා බැලිය හැක. උණුසුම් දේශගුණයක බොහෝ ඉක්මන් ආරෝපණ බැටරිය ඉක්මනින් ගෙවා දමයි.</p>
<h3>3. සැබෑ ධාවන දුර පරීක්ෂා කරන්න</h3>
<p>ඩෑෂ්බෝඩ් එකේ පෙන්වන දුර ඇස්තමේන්තුවක් පමණි. හැකි නම්, දන්නා දුරක් ධාවනය කර ආරෝපණය කොපමණ වැය වූයේදැයි බලන්න.</p>
<h2>ඉවත් විය යුත්තේ කවදාද</h2>
<ul>
<li>ඉවත් කළ පසුත් නැවත එන හයිබ්‍රිඩ් පද්ධති අනතුරු ඇඟවීමක්</li>
<li>ධාවනයේදී ඉක්මනින් වැටෙන හෝ පනින බැටරි තීරු</li>
<li>මිලට සාපේක්ෂව ධාරිතා තීරු අඩු Leaf එකක්</li>
<li>බැටරි ස්කෑන් කිරීමට ඉඩ නොදෙන විකුණුම්කරුවෙක්</li>
</ul>
<h2>අපි උදව් කරන්නේ කෙසේද</h2>
<p>Royal Auto Lanka හි අප විකුණන සෑම හයිබ්‍රිඩ් සහ විදුලි වාහනයකම බැටරිය පරීක්ෂා කර, පරීක්ෂණ තිරයේ ඡායාරූපයක් සමඟ ප්‍රතිඵලය වාහන පිටුවේ පෙන්වමු. බැටරියක් ගැන ප්‍රශ්න ඇත්නම් WhatsApp මඟින් අපෙන් විමසන්න.</p>$c$,
    'ta', $c$<p>பயன்படுத்திய Toyota Aqua, Toyota Prius அல்லது Nissan Leaf வாகனத்தில், வரும் ஆண்டுகளில் நீங்கள் எவ்வளவு செலவழிப்பீர்கள் என்பதை பேட்டரியே தீர்மானிக்கிறது. நல்ல நிலையில் உள்ள பேட்டரி இன்னும் பல ஆண்டுகள் நீடிக்கும்; சோர்ந்த பேட்டரியை மாற்ற வாகனத்தின் மதிப்பில் பெரும் பகுதி செலவாகலாம். இந்தச் சோதனைகளுக்குச் சில நிமிடங்களே ஆகும்.</p>
<h2>ஹைப்ரிட்: Toyota Aqua மற்றும் Prius</h2>
<h3>1. எச்சரிக்கை விளக்குகள் மற்றும் செய்திகள்</h3>
<p>வாகனத்தை இயக்கி டாஷ்போர்டைக் கவனியுங்கள். "Check Hybrid System" செய்தி அல்லது அணையாமல் எரியும் எச்சரிக்கை விளக்கு இருந்தால், மேலும் தொடர்வதற்கு முன் வாகனத்தை ஸ்கேன் செய்யுங்கள்.</p>
<h3>2. ஓட்டிப் பார்க்கும்போது பேட்டரி அளவைக் கவனியுங்கள்</h3>
<p>Energy monitor ஐத் திறக்கவும். சாதாரண ஓட்டத்தில் பேட்டரி கம்பிகள் மெதுவாக ஏறி இறங்க வேண்டும். ஒரு நிமிடத்தில் முழுவதிலிருந்து ஏறக்குறைய காலியாகக் குறைந்தால் அல்லது ஏறி இறங்கித் தாவினால், பேட்டரி பலவீனமாக இருக்கலாம்.</p>
<h3>3. நின்றிருக்கும்போது எஞ்சினைக் கேளுங்கள்</h3>
<p>வாகனம் சூடாகி பேட்டரி சார்ஜ் ஆகியிருக்கும்போது, நின்றிருக்கையில் எஞ்சின் அடிக்கடி நிற்க வேண்டும். AC அணைத்திருந்தும் அது தொடர்ந்து இயங்கினால், காரணத்தைக் கேளுங்கள்.</p>
<h3>4. ஆப் மூலம் பேட்டரியை ஸ்கேன் செய்யுங்கள்</h3>
<p>Bluetooth OBD2 அடாப்டர் மற்றும் ஹைப்ரிட் ஆப் (எ.கா. Dr. Prius அல்லது Hybrid Assistant) ஒவ்வொரு பேட்டரி பிளாக்கின் மின்னழுத்தத்தையும் காட்டும். நல்ல பிளாக்குகளின் மின்னழுத்தம் ஏறக்குறைய சமமாக இருக்கும்; பிளாக்குகளுக்கிடையே பெரிய வேறுபாடு பலவீனமான செல்களைக் குறிக்கும்.</p>
<h3>5. பேட்டரி குளிரூட்டும் விசிறியைச் சரிபாருங்கள்</h3>
<p>பின் இருக்கைக்கு அருகிலுள்ள சிறிய விசிறி பேட்டரியைக் குளிர்விக்கிறது. தூசு நிறைந்த விசிறியும் வடிகட்டியும் பேட்டரியைச் சூடாக்கி அதன் ஆயுளைக் குறைக்கும். கடைசியாக எப்போது சுத்தம் செய்யப்பட்டது என்று கேளுங்கள்.</p>
<h2>மின்சாரம்: Nissan Leaf</h2>
<h3>1. கொள்ளளவு கம்பிகளை எண்ணுங்கள்</h3>
<p>சார்ஜ் அளவுக்கு அருகில் Leaf அதிகபட்சம் 12 கொள்ளளவு கம்பிகளைக் காட்டும். 12 கம்பிகள் சிறந்தது. முதல் கம்பி ஏறக்குறைய 85% ஆரோக்கியத்தில் மறையும்; அதன் பிறகு ஒவ்வொரு கம்பியும் சுமார் 6–7 சதவீதப் புள்ளிகள் குறைவைக் குறிக்கும்.</p>
<h3>2. பேட்டரி ஆரோக்கியத்தை (SOH) பாருங்கள்</h3>
<p>OBD2 அடாப்டர் மற்றும் LeafSpy ஆப் மூலம் சரியான ஆரோக்கிய சதவீதம், விரைவு சார்ஜ் (quick charge) எண்ணிக்கை மற்றும் செல் மின்னழுத்தங்களைப் பார்க்கலாம். வெப்பமான காலநிலையில் அதிக விரைவு சார்ஜ்கள் பேட்டரியை வேகமாகத் தேய்க்கும்.</p>
<h3>3. உண்மையான ஓட்டத் தூரத்தைச் சோதியுங்கள்</h3>
<p>டாஷ்போர்டில் காட்டப்படும் தூரம் ஒரு மதிப்பீடு மட்டுமே. முடிந்தால், தெரிந்த தூரம் ஓட்டி எவ்வளவு சார்ஜ் செலவானது என்று பாருங்கள்.</p>
<h2>எப்போது விலக வேண்டும்</h2>
<ul>
<li>அழித்த பிறகும் மீண்டும் வரும் ஹைப்ரிட் அமைப்பு எச்சரிக்கை</li>
<li>ஓட்டும்போது வேகமாகக் குறையும் அல்லது தாவும் பேட்டரி கம்பிகள்</li>
<li>விலைக்கு ஏற்ப குறைந்த கொள்ளளவு கம்பிகள் கொண்ட Leaf</li>
<li>பேட்டரி ஸ்கேனுக்கு அனுமதிக்காத விற்பனையாளர்</li>
</ul>
<h2>நாங்கள் எப்படி உதவுகிறோம்</h2>
<p>Royal Auto Lanka இல் நாங்கள் விற்கும் ஒவ்வொரு ஹைப்ரிட் மற்றும் மின்சார வாகனத்தின் பேட்டரியையும் சோதித்து, சோதனைத் திரையின் புகைப்படத்துடன் முடிவை வாகனப் பக்கத்தில் காட்டுகிறோம். பேட்டரி பற்றிக் கேள்விகள் இருந்தால் WhatsApp மூலம் எங்களிடம் கேளுங்கள்.</p>$c$
  ),
  (select id from public.article_categories where slug = 'vehicle-guides'),
  jsonb_build_object(
    'en', $t$Check a used Aqua, Prius or Leaf battery before you buy$t$,
    'si', $t$පාවිච්චි කළ Aqua, Prius, Leaf බැටරිය පරීක්ෂා කිරීම$t$,
    'ta', $t$பயன்படுத்திய Aqua, Prius, Leaf பேட்டரி சோதனை$t$
  ),
  jsonb_build_object(
    'en', $t$Simple checks for the hybrid battery of a Toyota Aqua or Prius and the battery of a Nissan Leaf: warning lights, capacity bars, state of health and when to walk away.$t$,
    'si', $t$Toyota Aqua, Prius හයිබ්‍රිඩ් බැටරිය සහ Nissan Leaf බැටරිය සඳහා සරල පරීක්ෂණ: අනතුරු ඇඟවීම්, ධාරිතා තීරු, බැටරි සෞඛ්‍යය සහ ඉවත් විය යුතු අවස්ථා.$t$,
    'ta', $t$Toyota Aqua, Prius ஹைப்ரிட் பேட்டரி மற்றும் Nissan Leaf பேட்டரிக்கான எளிய சோதனைகள்: எச்சரிக்கை விளக்குகள், கொள்ளளவு கம்பிகள், பேட்டரி ஆரோக்கியம் மற்றும் எப்போது விலகுவது.$t$
  ),
  'draft'
)
on conflict (slug) do nothing;
