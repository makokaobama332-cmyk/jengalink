'use strict';

(() => {
  const translations = {
    sw: {
      'JengaLink | Kenya Construction Marketplace': 'JengaLink | Soko la Ujenzi Kenya',
      'JengaLink | Tanzania Construction Marketplace': 'JengaLink | Soko la Ujenzi Tanzania',
      'JengaLink home': 'Mwanzo wa JengaLink',
      'Toggle navigation': 'Fungua au funga menyu',
      'Solutions': 'Huduma',
      'Workflow': 'Jinsi inavyofanya kazi',
      'Trades': 'Taaluma',
      'Verification': 'Uthibitishaji',
      'Professionals': 'Wataalamu',
      'Suppliers': 'Wasambazaji',
      'FAQ': 'Maswali',
      'Contact': 'Wasiliana nasi',
      'Sign in': 'Ingia',
      'Show password': 'Onyesha nenosiri',
      'Hide password': 'Ficha nenosiri',
      'Request a team': 'Omba timu',
      'Why clients stay': 'Kwa nini wateja wanabaki',
      'People today': 'Watu wa leo',
      'Loading the visitor count…': 'Inapakia idadi ya watu wa leo…',
      'The visitor count could not be loaded.': 'Idadi ya watu wa leo haikuweza kupakiwa.',
      '1 person opened JengaLink today': 'Mtu mmoja amefungua JengaLink leo',
      'No one has opened JengaLink today': 'Hakuna mtu aliyefungua JengaLink leo',
      'Each person is counted once after they open a page today. The count uses Kenya time and does not store a name or address. Sign-in times below are for accounts that signed in today.': 'Kila mtu anahesabiwa mara moja baada ya kufungua ukurasa leo. Hesabu inatumia saa ya Kenya na haihifadhi jina wala anwani. Muda wa kuingia hapa chini ni wa akaunti zilizoingia leo.',
      'Signed in today': 'Waliingia leo',
      'Loading sign-in times…': 'Inapakia muda wa kuingia…',
      'No one has signed in today': 'Hakuna aliyeingia leo',
      'Sign-in times could not be loaded.': 'Muda wa kuingia haukuweza kupakiwa.',
      'One workspace for the people, the prices, and the payment record.': 'Sehemu moja kwa watu, bei, na kumbukumbu ya malipo.',
      'People and materials together': 'Watu na vifaa pamoja',
      'Pay only the stage you approve': 'Lipa hatua uliyoidhinisha pekee',
      'Before you pay': 'Kabla ya kulipa',
      'Check the work before you pay.': 'Kagua kazi kabla ya kulipa.',
      'JengaLink introduces you to verified people and keeps the written quotes and the payment record. JengaLink does not hold your money, and it does not own the quarries, shops, or trucks.': 'JengaLink inakuunganisha na watu waliothibitishwa na huhifadhi bei zilizoandikwa na kumbukumbu ya malipo. JengaLink haishiki pesa yako, na haimiliki machimbo, maduka, wala malori.',
      'Do not pay a deposit first': 'Usilipe amana kwanza',
      'On a protected build, a stage stays blocked until the professional marks it ready, you accept a written labour quote, and you confirm that you inspected the stage. A retention stage has to stay unpaid until the other stages are finished. No other stage can be paid while a problem is open.': 'Kwenye mradi unaolindwa, hatua inabaki imezuiwa hadi mtaalamu aiweke kuwa tayari, ukubali bei ya kazi iliyoandikwa, na uthibitishe kuwa umekagua hatua hiyo. Hatua ya uhifadhi inabaki bila kulipwa hadi hatua nyingine zimalizike. Hakuna hatua nyingine inayoweza kulipwa tatizo likiwa wazi.',
      'Permits stay with the county': 'Vibali hubaki kwa kaunti',
      'On a new house or commercial build, stage payments stay blocked until you save the county approval reference. You still collect that reference from the county. JengaLink does not submit the application.': 'Kwenye nyumba mpya au jengo la biashara, malipo ya hatua yanabaki yamezuiwa hadi uhifadhi rejea ya idhini ya kaunti. Bado unaichukua rejea hiyo kutoka kaunti. JengaLink haiwasilishi maombi.',
      'Resolve the open problem on another stage before paying this one.': 'Tatua tatizo lililo wazi kwenye hatua nyingine kabla ya kulipa hii.',
      'Finish and pay the work stages, and clear every recorded problem, before you pay the retention.': 'Maliza na ulipe hatua za kazi, na utatue kila tatizo lililorekodiwa, kabla ya kulipa uhifadhi.',
      'Add a retention stage and leave it unpaid until defects are finished.': 'Ongeza hatua ya uhifadhi na uiache bila kulipwa hadi kasoro zimalizike.',
      'Enter the county approval reference before paying a stage.': 'Weka rejea ya idhini ya kaunti kabla ya kulipa hatua.',
      'A main contractor, mason, or structural engineer on this build needs an NCA number before a stage can be paid.': 'Mkandarasi mkuu, fundi uashi, au mhandisi wa miundo kwenye ujenzi huu anahitaji namba ya NCA kabla ya hatua kulipwa.',
      'A main contractor, mason, or structural engineer needs an NCA number on their profile before they can join this build.': 'Mkandarasi mkuu, fundi uashi, au mhandisi wa miundo anahitaji namba ya NCA kwenye wasifu kabla ya kujiunga na ujenzi huu.',
      'This professional needs an NCA number on the profile before they can be verified for structural work.': 'Mtaalamu huyu anahitaji namba ya NCA kwenye wasifu kabla ya kuthibitishwa kwa kazi ya miundo.',
      'Enter the county approval reference, at least 4 characters.': 'Weka rejea ya idhini ya kaunti, angalau herufi 4.',
      'Say whether these goods are still in stock.': 'Sema kama bidhaa hizi bado zipo dukani.',
      'This stock check is more than 48 hours old. The client has to ask again.': 'Ukaguzi huu wa bidhaa una zaidi ya masaa 48. Mteja lazima aombe tena.',
      'That quote is not waiting for a stock confirmation.': 'Bei hiyo haisubirii uthibitisho wa bidhaa dukani.',
      'County approval': 'Idhini ya kaunti',
      'Stage payments stay blocked until you save the county approval reference. You still collect it from the county. JengaLink does not submit the application.': 'Malipo ya hatua yanabaki yamezuiwa hadi uhifadhi rejea ya idhini ya kaunti. Bado unaichukua kutoka kaunti. JengaLink haiwasilishi maombi.',
      'County approval reference': 'Rejea ya idhini ya kaunti',
      'Save county approval reference': 'Hifadhi rejea ya idhini ya kaunti',
      'Waiting for stock confirmation': 'Inasubiri uthibitisho wa bidhaa dukani',
      'Not in stock': 'Haipo dukani',
      'Ask the supplier to confirm these goods are still in stock. The quote stays unaccepted until they do.': 'Muombe msambazaji athibitishe kuwa bidhaa hizi bado zipo dukani. Bei inabaki bila kukubaliwa hadi afanye hivyo.',
      'One tap asks the supplier to confirm stock. The quote stays unaccepted until they answer.': 'Gusa mara moja kuuliza msambazaji athibitishe bidhaa dukani. Bei inabaki bila kukubaliwa hadi ajibu.',
      'These goods are in stock': 'Bidhaa hizi zipo dukani',
      'These goods are not in stock': 'Bidhaa hizi hazipo dukani',
      'You already accepted a labour quote for this project. That choice stays locked.': 'Tayari umekubali bei ya kazi kwa mradi huu. Chaguo hilo linabaki limefungwa.',
      'Ask the client to approve extra work and cost without leaving this project.': 'Muombe mteja aidhinishe kazi ya ziada na gharama bila kuondoka kwenye mradi huu.',
      'Ask the client to approve extra work and cost without leaving this project. You can edit or withdraw a request until they answer.': 'Muombe mteja aidhinishe kazi ya ziada na gharama bila kuondoka kwenye mradi huu. Unaweza kuhariri au kuondoa ombi hadi ajibu.',
      'What extra work is needed': 'Kazi gani ya ziada inahitajika',
      'Extra cost (KES)': 'Gharama ya ziada (KES)',
      'Why costs are changing': 'Kwa nini gharama zinabadilika',
      'e.g. Additional wiring for kitchen island': 'mf. Wiring ya ziada kwa kisiwa cha jikoni',
      'e.g. 15000': 'mf. 15000',
      'e.g. Client requested upgraded tile grade after the first quote was accepted': 'mf. Mteja aliomba daraja la juu la tiles baada ya bei ya kwanza kukubaliwa',
      'Your proposed changes': 'Mabadiliko uliyopendekeza',
      '⏳ Waiting for client approval': '⏳ Inasubiri idhini ya mteja',
      'Withdrawn': 'Imeondolewa',
      'Edit change': 'Hariri mabadiliko',
      'Withdraw change': 'Ondoa mabadiliko',
      'Save changes': 'Hifadhi mabadiliko',
      'Withdraw this proposed change?': 'Unataka kuondoa ombi hili la mabadiliko?',
      'The client will no longer see this request. You can propose a new one later.': 'Mteja hataona tena ombi hili. Unaweza kupendekeza jingine baadaye.',
      'Yes, withdraw': 'Ndiyo, ondoa',
      'Keep request': 'Weka ombi',
      'That change can no longer be withdrawn.': 'Mabadiliko hayo hayawezi kuondolewa tena.',
      'That change can no longer be edited.': 'Mabadiliko hayo hayawezi kuhaririwa tena.',
      'Add a clear work title (at least 8 characters), a reason of at least 15 characters, and the extra amount in Kenyan shillings.': 'Ongeza kichwa wazi cha kazi (angalau herufi 8), sababu ya angalau herufi 15, na kiasi cha ziada kwa shilingi za Kenya.',
      'Extra work title': 'Kichwa cha kazi ya ziada',
      'Extra amount in Kenyan shillings': 'Kiasi cha ziada kwa shilingi za Kenya',
      'Why the work changed': 'Kwa nini kazi ilibadilika',
      'No NCA number is entered. For a slab or a multi-storey building, check the register before this person starts.': 'Hakuna namba ya NCA iliyowekwa. Kwa slabu au jengo la orofa, kagua daftari kabla ya mtu huyu kuanza.',
      'JengaLink cannot refund a payment already sent. Keep one retention stage unpaid until defects are finished. County approvals, surveying, and project permits are still done at the county offices.': 'JengaLink haiwezi kurejesha malipo ambayo tayari yametumwa. Acha hatua moja ya uhifadhi bila kulipa hadi kasoro zimalizike. Idhini za kaunti, upimaji, na vibali vya mradi bado hufanywa katika ofisi za kaunti.',
      'Poor work is recorded on this paid stage. JengaLink cannot refund it.': 'Kazi mbaya imerekodiwa kwenye hatua hii iliyolipwa. JengaLink haiwezi kurejesha malipo.',
      'Record poor work. This does not refund the payment.': 'Rekodi kazi mbaya. Hii hairudishi malipo.',
      'Record the problem': 'Rekodi tatizo',
      'I understand JengaLink cannot refund money already sent. This only blocks this unpaid stage.': 'Naelewa kuwa JengaLink haiwezi kurejesha pesa ambayo tayari imetumwa. Hii inazuia hatua hii ambayo haijalipwa tu.',
      'I will ask the supplier if these goods are still in stock. This quote is not a live stock count.': 'Nitauliza msambazaji kama bidhaa hizi bado zipo dukani. Bei hii si idadi ya bidhaa kwa wakati halisi.',
      'Describe the poor work in a few words. JengaLink cannot refund money already sent.': 'Eleza kazi mbaya kwa maneno machache. JengaLink haiwezi kurejesha pesa ambayo tayari imetumwa.',
      'Confirm you will ask the supplier whether these goods are still in stock. A quote is not a live stock count.': 'Thibitisha kuwa utauliza msambazaji kama bidhaa hizi bado zipo dukani. Bei iliyoandikwa si idadi ya bidhaa kwa wakati halisi.',
      'Count the delivery before you pay': 'Hesabu mzigo kabla ya kulipa',
      'Every materials quote includes delivery and offloading, even when that cost is zero because you will collect the goods. The supplier has to confirm the goods are still in stock before the quote can be accepted. Pay only after you count the items at the site.': 'Kila bei ya vifaa inajumuisha usafirishaji na upakuaji, hata kama gharama hiyo ni sifuri kwa sababu utachukua vifaa mwenyewe. Msambazaji lazima athibitishe kuwa bidhaa bado zipo dukani kabla ya bei kukubaliwa. Lipa baada tu ya kuhesabu vitu kwenye eneo la ujenzi.',
      'Check the NCA register before major work': 'Kagua daftari la NCA kabla ya kazi kubwa',
      'A main contractor, mason, or structural engineer cannot join a house, commercial build, or renovation until an NCA number is on that profile. A stage cannot be paid while that number is missing. Open the National Construction Authority register and check the number yourself.': 'Mkandarasi mkuu, fundi uashi, au mhandisi wa miundo hawezi kujiunga na nyumba, jengo la biashara, au ukarabati hadi namba ya NCA iwe kwenye wasifu huo. Hatua haiwezi kulipwa namba hiyo ikikosekana. Fungua daftari la National Construction Authority na ukague namba mwenyewe.',
      'Photos and video here were uploaded by this professional. JengaLink has not visited the site.': 'Picha na video hapa zilipakiwa na mtaalamu huyu. JengaLink haijatembelea eneo la kazi.',
      'Photos and video here were uploaded by this supplier. JengaLink has not visited the site.': 'Picha na video hapa zilipakiwa na msambazaji huyu. JengaLink haijatembelea eneo la kazi.',
      'Pay only after you count the goods at the site. Do not send fuel money in advance. The total includes delivery and offloading.': 'Lipa baada tu ya kuhesabu vifaa kwenye eneo la ujenzi. Usitume pesa ya mafuta mapema. Jumla inajumuisha usafirishaji na upakuaji.',
      'This quote is more than 7 days old. Ask for a fresh price before you accept. A quote is not a live stock count.': 'Bei hii ina zaidi ya siku 7. Omba bei mpya kabla ya kukubali. Bei iliyoandikwa si idadi ya bidhaa dukani kwa wakati halisi.',
      'I inspected this stage at the site. I am paying only after that check, not as a deposit.': 'Nimekagua hatua hii kwenye eneo la ujenzi. Ninalipa baada ya ukaguzi huo tu, si kama amana.',
      'Record payment after inspection': 'Rekodi malipo baada ya ukaguzi',
      'I counted the delivery and it matches the quote': 'Nimehesabu mzigo na unalingana na bei',
      'Do not pay. The delivery has a problem.': 'Usilipe. Usafirishaji una tatizo.',
      'Client counted the delivery and it matched': 'Mteja amehesabu mzigo na umelingana',
      'Delivery and offloading in KES. Use 0 if the client collects': 'Usafirishaji na upakuaji kwa KES. Weka 0 ikiwa mteja atachukua mwenyewe',
      'Delivery and offloading cost in Kenyan shillings': 'Gharama ya usafirishaji na upakuaji kwa shilingi za Kenya',
      'Confirm that you inspected this stage at the site before you pay. Do not send a deposit first.': 'Thibitisha kuwa umekagua hatua hii kwenye eneo la ujenzi kabla ya kulipa. Usitume amana kwanza.',
      'Add each material with a quantity and unit price, the delivery time in days, and the delivery and offloading cost. Use 0 if the client will collect the goods.': 'Ongeza kila kifaa pamoja na idadi na bei ya kipimo, muda wa usafirishaji kwa siku, na gharama ya usafirishaji na upakuaji. Weka 0 ikiwa mteja atachukua vifaa mwenyewe.',
      'Small jobs stay simple': 'Kazi ndogo hubaki rahisi',
      'A clearer way to build in Tanzania': 'Njia rahisi zaidi ya kujenga Tanzania',
      'Good builds start with the right people.': 'Ujenzi bora huanza na watu sahihi.',
      'Tell us what you are building and where. JengaLink helps you find verified local professionals and suppliers, choose your team, and keep every project request in one place.': 'Tuambie unajenga nini na wapi. JengaLink hukusaidia kupata wataalamu na wasambazaji wa karibu waliothibitishwa, kuchagua timu yako, na kuweka maombi yote ya miradi sehemu moja.',
      'Start your project': 'Anza mradi wako',
      'See how it works': 'Angalia jinsi inavyofanya kazi',
      'Recommended nearby': 'Waliopendekezwa walio karibu',
      'See other verified professionals': 'Ona wataalamu wengine waliothibitishwa',
      'Search by name or location': 'Tafuta kwa jina au eneo',
      'Search other verified professionals by name or location': 'Tafuta wataalamu wengine waliothibitishwa kwa jina au eneo',
      'Choose other verified professionals': 'Chagua wataalamu wengine waliothibitishwa',
      'Choose a different professional': 'Chagua mtaalamu mwingine',
      'Choose or add professionals': 'Chagua au ongeza wataalamu',
      'Choose one or more recommended professionals for each trade. Expand the list to add more active, verified professionals.': 'Chagua wataalamu waliopendekezwa, mmoja au zaidi, kwa kila taaluma. Panua orodha ili kuongeza wataalamu walio hai na waliothibitishwa.',
      'Choose at least one verified professional. You can add people for the other trades now or later. Trades with nobody yet stay on your project until a professional joins.': 'Chagua angalau mtaalamu mmoja aliyethibitishwa. Unaweza kuongeza watu wa taaluma nyingine sasa au baadaye. Taaluma ambazo bado hazina mtu zitabaki kwenye mradi hadi mtaalamu ajiunge.',
      'No professionals to confirm yet': 'Hakuna wataalamu wa kuthibitisha bado',
      'No verified professionals are available for the trades you requested yet. Check back later or contact hello@getjengalink.co.ke.': 'Hakuna wataalamu waliothibitishwa wa taaluma ulizoziomba kwa sasa. Rudi baadaye au wasiliana nasi: hello@getjengalink.co.ke.',
      'Choose a professional': 'Chagua mtaalamu',
      'Choose at least one verified professional.': 'Chagua angalau mtaalamu mmoja aliyethibitishwa.',
      'Choose at least one verified professional. You can add other trades later.': 'Chagua angalau mtaalamu mmoja aliyethibitishwa. Unaweza kuongeza taaluma nyingine baadaye.',
      'Choose one or more active, verified professionals for each requested trade. You can add or remove choices as the project progresses.': 'Chagua wataalamu walio hai na waliothibitishwa, mmoja au zaidi, kwa kila taaluma. Unaweza kuongeza au kuondoa chaguo kadiri mradi unavyoendelea.',
      'Your professional team is confirmed. You can add or change professionals as the project progresses.': 'Timu yako ya wataalamu imethibitishwa. Unaweza kuongeza au kubadilisha wataalamu kadiri mradi unavyoendelea.',
      'Keep checked professionals, add more for any requested trade, or uncheck someone to remove them. Removing an accepted professional ends their project access.': 'Acha wataalamu waliochaguliwa, ongeza wengine kwa taaluma yoyote, au ondoa alama ili kumwondoa mtu. Kumwondoa mtaalamu aliyekubali husitisha ufikiaji wake wa mradi.',
      'Every verified professional is listed by trade. Check anyone you need, or uncheck someone to remove them. One professional is enough, and you can add other trades later.': 'Kila mtaalamu aliyethibitishwa ameorodheshwa kwa taaluma. Weka alama kwa yeyote unayemhitaji, au ondoa alama ili kumwondoa. Mtaalamu mmoja anatosha, na unaweza kuongeza taaluma nyingine baadaye.',
      'Every verified supplier is listed by category. Check a supplier to include them, or uncheck to remove them.': 'Kila msambazaji aliyethibitishwa ameorodheshwa kwa aina ya vifaa. Weka alama kumjumuisha, au ondoa alama kumwondoa.',
      'Every supply category you requested is listed. Check a verified supplier where one is available, or continue without suppliers.': 'Kila aina ya vifaa uliyoomba imeonyeshwa. Weka alama kwa msambazaji aliyethibitishwa anayepatikana, au endelea bila wasambazaji.',
      'You can check or uncheck any supplier, including one who has already accepted.': 'Unaweza kuweka au kuondoa alama kwa msambazaji yeyote, ikiwemo aliyekubali tayari.',
      'Choose or change suppliers': 'Chagua au badilisha wasambazaji',
      'Checked suppliers will be removed, including anyone who has accepted. You can choose suppliers again later.': 'Wasambazaji waliowekewa alama wataondolewa, ikiwemo waliokubali. Unaweza kuwachagua tena baadaye.',
      'View profile': 'Angalia wasifu',
      'Close profile': 'Funga wasifu',
      'No past work photos or video have been added yet.': 'Bado hakuna picha au video za kazi za awali.',
      'Past work': 'Kazi za awali',
      'Add photos and one video of work you have done. Clients can open your profile to read your summary and view them.': 'Ongeza picha na video moja ya kazi ulizofanya. Wateja wanaweza kufungua wasifu wako kusoma muhtasari na kuziona.',
      'Add photos and one video of supplies or completed jobs. Clients can open your profile to read your description and view them.': 'Ongeza picha na video moja ya vifaa au kazi zilizokamilika. Wateja wanaweza kufungua wasifu wako kusoma maelezo na kuziona.',
      'Past work photo or video': 'Picha au video ya kazi ya awali',
      'JPEG, PNG, or WebP photos up to 8 MB. One MP4 or WebM video up to 50 MB. You can keep up to 6 files.': 'Picha za JPEG, PNG au WebP hadi MB 8. Video moja ya MP4 au WebM hadi MB 50. Unaweza kuweka faili hadi 6.',
      'Add to my profile': 'Ongeza kwenye wasifu wangu',
      'Choose a JPEG, PNG, or WebP photo, or an MP4 or WebM video.': 'Chagua picha ya JPEG, PNG au WebP, au video ya MP4 au WebM.',
      'Past work photos must be 8 MB or smaller, and videos must be 50 MB or smaller.': 'Picha za kazi za awali ziwe MB 8 au chini, na video ziwe MB 50 au chini.',
      'Uploading your past work…': 'Inapakia kazi yako ya awali…',
      'Past work added. Clients can view it from your profile.': 'Kazi ya awali imeongezwa. Wateja wanaweza kuiona kwenye wasifu wako.',
      'Remove this past work file?': 'Unataka kuondoa faili hii ya kazi ya awali?',
      'Clients will no longer see it on your profile.': 'Wateja hawataiona tena kwenye wasifu wako.',
      'Remove': 'Ondoa',
      'Your past work video': 'Video yako ya kazi ya awali',
      'Your past work photo': 'Picha yako ya kazi ya awali',
      'Upload a JPEG, PNG, or WebP photo, or an MP4 or WebM video, with a valid filename.': 'Pakia picha ya JPEG, PNG au WebP, au video ya MP4 au WebM, yenye jina sahihi la faili.',
      'The uploaded file content does not match its photo or video type.': 'Maudhui ya faili yaliyopakiwa hayalingani na aina ya picha au video.',
      'You can add up to 6 past work files.': 'Unaweza kuongeza faili za kazi za awali hadi 6.',
      'You can add one video. Remove the current video before uploading another.': 'Unaweza kuongeza video moja. Ondoa video ya sasa kabla ya kupakia nyingine.',
      'That past work file could not be found.': 'Faili hiyo ya kazi ya awali haikupatikana.',
      'Past work file not found.': 'Faili ya kazi ya awali haikupatikana.',
      'Past work could not be saved.': 'Kazi ya awali haikuweza kuhifadhiwa.',
      'Your team includes an accepted professional. Keep them, add more professionals, or remove an accepted assignment after confirmation.': 'Timu yako ina mtaalamu aliyekubali. Unaweza kumhifadhi, kuongeza wataalamu wengine, au kumwondoa baada ya kuthibitisha.',
      'Choose at least one professional for every requested trade.': 'Chagua angalau mtaalamu mmoja kwa kila taaluma uliyoomba.',
      'Save professional team': 'Hifadhi timu ya wataalamu',
      'Remove accepted professional(s)? They will lose project access, and any new professionals must accept the request.': 'Unataka kuwaondoa wataalamu waliokubali? Watapoteza ufikiaji wa mradi, na wataalamu wapya lazima wakubali ombi.',
      'Review verified recommendations and choose one or more professionals for each requested trade. After confirmation, track their responses here.': 'Kagua mapendekezo ya wataalamu waliothibitishwa na uchague wataalamu, mmoja au zaidi, kwa kila taaluma. Baada ya kuthibitisha, fuatilia majibu yao hapa.',
      'A professional has accepted this project. You can still request a different professional; replacing them removes their assignment.': 'Mtaalamu amekubali mradi huu. Bado unaweza kuomba mtaalamu mwingine; ukibadilisha, mtaalamu huyo ataondolewa kwenye mradi.',
      'Select a replacement for the accepted professional. Their project access will end and the new professional will receive the request.': 'Chagua mbadala wa mtaalamu aliyekubali. Ufikiaji wake wa mradi utaondolewa na mtaalamu mpya atapokea ombi.',
      'Choose any active, verified professional for each trade. You can change your choices until a professional accepts.': 'Chagua mtaalamu yeyote aliye hai na aliyethibitishwa kwa kila taaluma. Unaweza kubadilisha chaguzi hadi mtaalamu akubali.',
      'Replace the accepted professional? They will be removed from this project, and the new professional must accept the request.': 'Unataka kubadilisha mtaalamu aliyekubali? Ataondolewa kwenye mradi huu na mtaalamu mpya atalazimika kukubali ombi.',
      'Choose different suppliers': 'Chagua wasambazaji wengine',
      'Choose any active, verified professional for each trade. You can replace a recommendation until a professional accepts.': 'Chagua mtaalamu yeyote aliye hai na aliyethibitishwa kwa kila taaluma. Unaweza kubadilisha pendekezo hadi mtaalamu akubali.',
      'Choose a recommended match or expand the list to see other active, verified professionals for each trade.': 'Chagua mtaalamu aliyependekezwa au panua orodha ili kuona wataalamu wengine walio hai na waliothibitishwa kwa kila taaluma.',
      'Only categories with available verified suppliers are shown. Compare the options and choose any supplier you prefer, or continue without suppliers.': 'Aina zenye wasambazaji waliothibitishwa wanaopatikana ndizo pekee zinazoonyeshwa. Linganisha chaguzi na uchague msambazaji unayempendelea, au endelea bila wasambazaji.',
      'Every supply category you requested is listed. Choose a verified supplier where one is available, or continue without suppliers.': 'Kila aina ya vifaa uliyoomba imeonyeshwa. Chagua msambazaji aliyethibitishwa anapopatikana, au endelea bila wasambazaji.',
      'No professionals match your search.': 'Hakuna wataalamu wanaolingana na utafutaji wako.',
      'No verified professionals are available for this trade yet. Check back later or contact us: ': 'Hakuna wataalamu waliothibitishwa wa taaluma hii kwa sasa. Rudi baadaye au wasiliana nasi: ',
      'Available suppliers for your project': 'Wasambazaji wanaopatikana kwa mradi wako',
      'Choose from the available verified suppliers. You can change these choices until a supplier accepts.': 'Chagua kati ya wasambazaji waliothibitishwa wanaopatikana. Unaweza kubadilisha chaguzi hizi hadi msambazaji akubali.',
      'Only categories with available verified suppliers are shown. Choose the suppliers you need, or continue without suppliers.': 'Aina zenye wasambazaji waliothibitishwa wanaopatikana ndizo pekee zinazoonyeshwa. Chagua wasambazaji unaowahitaji, au endelea bila wasambazaji.',
      'No verified suppliers are available near this project yet. You can continue without suppliers.': 'Hakuna wasambazaji waliothibitishwa karibu na mradi huu kwa sasa. Unaweza kuendelea bila wasambazaji.',
      'Message your project team': 'Tuma ujumbe kwa timu ya mradi',
      'Messages are shared with the client and everyone assigned to this project.': 'Ujumbe unaonekana kwa mteja na kila mtu aliyepangiwa mradi huu.',
      'Send a message to the whole team or choose one professional or supplier.': 'Tuma ujumbe kwa timu nzima au uchague mtaalamu au msambazaji mmoja.',
      'Send to': 'Tuma kwa',
      'Everyone on my team': 'Kila mtu kwenye timu yangu',
      'Whole project team': 'Timu nzima ya mradi',
      'Private message to client': 'Ujumbe binafsi kwa mteja',
      'New messages:': 'Ujumbe mpya:',
      'Direct message': 'Ujumbe binafsi',
      'Refresh messages': 'Onyesha ujumbe mpya',
      'Search messages': 'Tafuta ujumbe',
      'Search instructions, delivery times, agreements…': 'Tafuta maelekezo, muda wa uwasilishaji, makubaliano…',
      'Pinned': 'Imepachikwa',
      'Pin': 'Pachika',
      'Unpin': 'Ondoa upachikaji',
      'Message pinned to the top.': 'Ujumbe umepachikwa juu.',
      'Message unpinned.': 'Upachikaji wa ujumbe umeondolewa.',
      'No messages match your search in this conversation.': 'Hakuna ujumbe unaolingana na utafutaji wako katika mazungumzo haya.',
      'No messages in this conversation yet.': 'Bado hakuna ujumbe katika mazungumzo haya.',
      'Attachment': 'Kiambatisho',
      'Pinned message': 'Ujumbe uliopachikwa',
      'Your message': 'Ujumbe wako',
      'Write a message to your project team': 'Andika ujumbe kwa timu ya mradi',
      'Send message': 'Tuma ujumbe',
      'No messages yet. Start the project conversation.': 'Hakuna ujumbe bado. Anzisha mazungumzo ya mradi.',
      'Conversation is up to date.': 'Mazungumzo yamesasishwa.',
      'Accepted suppliers stay on your project. You can add more suppliers, but cannot remove one who has accepted.': 'Wasambazaji waliokubali wataendelea kubaki kwenye mradi wako. Unaweza kuongeza wasambazaji wengine lakini huwezi kumwondoa aliyekubali.',
      'Add more suppliers': 'Ongeza wasambazaji wengine',
      'Choose different or additional suppliers': 'Chagua au ongeza wasambazaji wengine',
      'Save additional suppliers': 'Hifadhi wasambazaji wa ziada',
      'Keep accepted suppliers': 'Hifadhi wasambazaji waliokubali',
      'Recommended suppliers': 'Wasambazaji wanaopendekezwa',
      'Choose one or more available suppliers now. Your supplier requests will be sent after you confirm your professional team. You can change these choices later.': 'Chagua wasambazaji wanaopatikana, mmoja au zaidi, sasa. Maombi ya vifaa yatatumwa baada ya kuthibitisha timu yako ya wataalamu. Unaweza kubadilisha chaguzi hizi baadaye.',
      'Confirm team and supplier choices': 'Thibitisha timu na chaguzi za wasambazaji',
      'Confirm your team?': 'Thibitisha timu yako?',
      'Selected professionals and suppliers will be asked to accept this project.': 'Wataalamu na wasambazaji uliochagua wataombwa kukubali mradi huu.',
      'Yes, confirm my team': 'Ndiyo, thibitisha timu yangu',
      'Not yet': 'Bado',
      'No suppliers selected. You can add them later.': 'Hujachagua wasambazaji. Unaweza kuwaongeza baadaye.',
      'Team confirmed': 'Timu imethibitishwa',
      'Your choices have been sent. You can track their responses on this page.': 'Chaguzi zako zimetumwa. Unaweza kufuatilia majibu yao kwenye ukurasa huu.',
      'Continue': 'Endelea',
      'Remove accepted professionals?': 'Waondoe wataalamu waliokubali?',
      'They will lose project access, and any new professionals must accept the request.': 'Watapoteza ufikiaji wa mradi, na wataalamu wapya lazima wakubali ombi.',
      'Yes, update team': 'Ndiyo, sasisha timu',
      'Keep current team': 'Usibadilishe timu ya sasa',
      'Professional team updated': 'Timu ya wataalamu imesasishwa',
      'Your professional choices have been saved.': 'Chaguzi zako za wataalamu zimehifadhiwa.',
      'Remove all suppliers?': 'Waondoe wasambazaji wote?',
      'Suppliers who have not accepted will be removed. You can choose suppliers again later.': 'Wasambazaji ambao hawajakubali wataondolewa. Unaweza kuwachagua tena baadaye.',
      'Yes, remove suppliers': 'Ndiyo, waondoe wasambazaji',
      'Continue without suppliers?': 'Endelea bila wasambazaji?',
      'You can choose verified suppliers later from this project.': 'Unaweza kuchagua wasambazaji waliothibitishwa baadaye kutoka kwenye mradi huu.',
      'Supplier choices saved': 'Chaguzi za wasambazaji zimehifadhiwa',
      'Your supplier choices have been saved.': 'Chaguzi zako za wasambazaji zimehifadhiwa.',
      'Continuing without suppliers': 'Unaendelea bila wasambazaji',
      'You can choose suppliers later from this project.': 'Unaweza kuwachagua wasambazaji baadaye kutoka kwenye mradi huu.',
      'Feedback submitted': 'Maoni yamewasilishwa',
      'Project request received': 'Ombi la mradi limepokelewa',
      'Your request was received. Create a password next so you can open it from any device.': 'Ombi lako limepokelewa. Unda nenosiri sasa ili uweze kulifungua kutoka kifaa chochote.',
      'Your request was received and saved to your account.': 'Ombi lako limepokelewa na kuhifadhiwa kwenye akaunti yako.',
      'Account ready': 'Akaunti iko tayari',
      'Project updated': 'Mradi umesasishwa',
      'Cancel this project request?': 'Ungependa kughairi ombi hili la mradi?',
      'You will no longer be able to edit it.': 'Hutaweza kulihariri tena.',
      'Yes, cancel request': 'Ndiyo, ghairi ombi',
      'Keep request': 'Usighairi ombi',
      'Project cancelled': 'Mradi umeghairiwa',
      'Delete this account?': 'Ungependa kufuta akaunti hii?',
      'Yes, delete account': 'Ndiyo, futa akaunti',
      'Keep account': 'Usifute akaunti',
      'Account deleted': 'Akaunti imefutwa',
      'This account and its stored data have been erased.': 'Akaunti hii na data iliyohifadhiwa zimefutwa.',
      'Delete this project?': 'Ungependa kufuta mradi huu?',
      'This permanently deletes the project request and its ratings.': 'Hii inafuta kabisa ombi la mradi na tathmini zake.',
      'Yes, delete project': 'Ndiyo, futa mradi',
      'Keep project': 'Usifute mradi',
      'Project deleted': 'Mradi umefutwa',
      'This project request and its ratings have been deleted.': 'Ombi hili la mradi na tathmini zake zimefutwa.',
      'Documents uploaded': 'Hati zimepakiwa',
      'Your document was uploaded and is awaiting administrator review.': 'Hati yako imepakiwa na inasubiri ukaguzi wa msimamizi.',
      'Your documents were uploaded and are awaiting administrator review.': 'Hati zako zimepakiwa na zinasubiri ukaguzi wa msimamizi.',
      'No verified suppliers are available near this project yet. You can choose suppliers later.': 'Hakuna wasambazaji waliothibitishwa karibu na mradi huu kwa sasa. Unaweza kuwachagua baadaye.',
      'No verified suppliers are available for this category yet. Check back later or contact us:': 'Hakuna wasambazaji waliothibitishwa wa aina hii kwa sasa. Rudi baadaye au wasiliana nasi:',
      'No verified suppliers are available for this category yet. Check back later or contact us: ': 'Hakuna wasambazaji waliothibitishwa wa aina hii kwa sasa. Rudi baadaye au wasiliana nasi: ',
      'This project conversation is closed.': 'Mazungumzo ya mradi huu yamefungwa.',
      'You have sent several messages. Please wait before sending another.': 'Umetuma ujumbe mwingi. Tafadhali subiri kabla ya kutuma mwingine.',
      'Enter a message of 1 to 2,000 characters.': 'Andika ujumbe wenye herufi 1 hadi 2,000.',
      'Keep accepted supplier assignments. You can add suppliers, but cannot remove a supplier who has accepted.': 'Hifadhi wasambazaji waliokubali. Unaweza kuongeza wengine lakini huwezi kumwondoa aliyekubali.',
      'Already have an account?': 'Tayari una akaunti?',
      'Your projects, all in one place.': 'Miradi yako yote, sehemu moja.',
      'Create a client account to keep project requests and feedback together, or sign in to your existing JengaLink workspace.': 'Fungua akaunti ya mteja ili kuweka maombi na maoni ya miradi pamoja, au ingia kwenye akaunti yako ya JengaLink.',
      'Professional or supplier? Sign in with your JengaLink account.': 'Wewe ni mtaalamu au msambazaji? Ingia kwenye akaunti yako ya JengaLink.',
      'Join as supplier/professional': 'Jiunge kama msambazaji/mtaalamu',
      'Grow with JengaLink': 'Kua pamoja na JengaLink',
      'Bring your skills or building supplies to more projects.': 'Fikisha ujuzi au vifaa vyako vya ujenzi kwenye miradi mingi zaidi.',
      'Create a supplier/professional account. Our team reviews your credentials or trading license before your listing is recommended to clients.': 'Fungua akaunti ya msambazaji/mtaalamu. Timu yetu itakagua vyeti au leseni yako kabla ya kukupendekeza kwa wateja.',
      'Choose your account type': 'Chagua aina ya akaunti',
      'Supplier or professional account type': 'Aina ya akaunti ya msambazaji au mtaalamu',
      'Professional profile': 'Wasifu wa kitaalamu',
      'Share your trade, experience, and work area. Upload a credential for review.': 'Weka taaluma, uzoefu na eneo lako la kazi. Pakia cheti ili kili ikaguliwe.',
      'Supplier business profile': 'Wasifu wa biashara ya usambazaji',
      'List your business and upload a trading license for administrator review.': 'Orodhesha biashara yako na upakie leseni ya biashara ili ikaguliwe na msimamizi.',
      'Create professional account': 'Fungua akaunti ya mtaalamu',
      'Create supplier account': 'Fungua akaunti ya msambazaji',
      'Already have a supplier/professional account?': 'Tayari una akaunti ya msambazaji/mtaalamu?',
      'Your professional account is ready. Your credential is waiting for administrator review.': 'Akaunti yako ya kitaalamu iko tayari. Cheti chako kinasubiri ukaguzi wa msimamizi.',
      'Your supplier account is ready. Your trading license is waiting for administrator review.': 'Akaunti yako ya msambazaji iko tayari. Leseni yako ya biashara inasubiri ukaguzi wa msimamizi.',
      'Open your workspace': 'Fungua eneo lako la kazi',
      'Core trade roles': 'Taaluma kuu za ujenzi',
      'Supply categories': 'Aina za vifaa',
      'Guest': 'Mgeni',
      'or client account': 'au akaunti ya mteja',
      'workspace per project': 'eneo moja kwa kila mradi',
      'Project Match': 'Ulinganishaji wa mradi',
      'Project': 'Mradi',
      'Verified matches': 'Wataalamu waliothibitishwa',
      'Architect': 'Mbunifu wa majengo',
      'Engineer': 'Mhandisi',
      'Electrician': 'Fundi umeme',
      'Plumber': 'Fundi bomba',
      'Your next step': 'Hatua yako inayofuata',
      'Choose your team': 'Chagua timu yako',
      'Review verified matches': 'Kagua waliothibitishwa',
      'Local matching': 'Ulinganishaji wa karibu',
      'Start nearby': 'Anza na walio karibu',
      'Then expand by sub-county and county': 'Kisha panua utafutaji kwa kaunti ndogo na kaunti',
      'Designed for the people who make a build happen': 'Imeundwa kwa ajili ya watu wanaowezesha ujenzi',
      'Clients': 'Wateja',
      'Project teams': 'Timu za mradi',
      'Why JengaLink': 'Kwa nini JengaLink',
      'From the first brief to a team you can trust.': 'Kuanzia maelezo ya mradi hadi timu unayoweza kuiamini.',
      'Build My Team': 'Unda timu yangu',
      'Share your project, budget, and location. Review verified professionals matched to the trades you need, then choose who joins your team.': 'Shiriki maelezo ya mradi, bajeti na eneo. Kagua wataalamu waliothibitishwa kulingana na taaluma unazohitaji, kisha chagua watakaojiunga na timu yako.',
      'Nearby suppliers': 'Wasambazaji wa karibu',
      'After confirming your professional team, browse verified suppliers by category and choose who should receive each supply request.': 'Baada ya kuthibitisha timu yako ya wataalamu, angalia wasambazaji waliothibitishwa kwa kila aina ya kifaa na uchague watakaopokea ombi la vifaa.',
      'Credential review': 'Ukaguzi wa nyaraka',
      'Professionals and suppliers submit supporting documents. Administrators review them before listings are recommended to clients.': 'Wataalamu na wasambazaji huwasilisha nyaraka za uthibitisho. Wasimamizi huzikagua kabla ya kuwaonyesha wateja huduma zao.',
      'One project workspace': 'Eneo moja la kusimamia mradi',
      'Keep requests and team responses together. Clients can return to their projects and review completed work from their account.': 'Hifadhi maombi na majibu ya timu sehemu moja. Wateja wanaweza kurejea kwenye miradi yao na kukagua kazi zilizokamilika kupitia akaunti zao.',
      'End-to-end workflow': 'Hatua zote za mradi',
      'From project request to a responsive team.': 'Kuanzia ombi la mradi hadi timu inayojibu.',
      'Send your project brief': 'Tuma maelezo ya mradi wako',
      'Share the project type, location, budget, trades, and details. Create a client password right after submitting so you can return anytime.': 'Shiriki aina ya mradi, eneo, bajeti, taaluma na maelezo. Unda nenosiri la mteja mara tu baada ya kutuma ili uweze kurejea wakati wowote.',
      'Choose your professionals': 'Chagua wataalamu wako',
      'Review verified matches for each trade. You can select the recommendations or browse other verified professionals nearby.': 'Kagua wataalamu waliothibitishwa kwa kila taaluma. Unaweza kuchagua waliopendekezwa au kutafuta wataalamu wengine waliothibitishwa walio karibu.',
      'Add suppliers if needed': 'Ongeza wasambazaji ukihitaji',
      'After confirming your team, compare verified suppliers by category. Choose your own or continue without suppliers.': 'Baada ya kuthibitisha timu yako, linganisha wasambazaji waliothibitishwa kwa aina ya kifaa. Chagua wasambazaji unaowataka, au endelea bila wasambazaji.',
      'Ask nearby suppliers for the materials and hired machines you need. Compare the totals and delivery time, then accept one quote or continue without materials.': 'Waombe wasambazaji wa karibu vifaa na mashine unazohitaji. Linganisha jumla na muda wa usafirishaji, kisha ukubali bei moja au uendelee bila vifaa.',
      'Track every response': 'Fuatilia kila jibu',
      'Sign in to update your project and follow professional and supplier responses from one workspace.': 'Ingia ili kusasisha mradi wako na kufuatilia majibu ya wataalamu na wasambazaji sehemu moja.',
      'Reserve each milestone only when you are ready, and release it after you approve that part of the work. A small repair can skip milestones and stay a direct conversation.': 'Weka kiasi cha kila hatua ukiwa tayari, kisha utoe baada ya kuidhinisha kazi hiyo. Matengenezo madogo yanaweza kuendelea kama mazungumzo bila hatua za malipo.',
      '12 essential construction roles': 'Taaluma 12 muhimu za ujenzi',
      'The people and skills behind a better build.': 'Watu na ujuzi unaowezesha ujenzi bora.',
      'Structural Engineer': 'Mhandisi wa miundo',
      'Quantity Surveyor': 'Mkadiriaji wa gharama za ujenzi',
      'Land Surveyor': 'Mpima ardhi',
      'Main Contractor': 'Mkandarasi mkuu',
      'Mason': 'Fundi uashi',
      'Roofer': 'Fundi paa',
      'Carpenter': 'Fundi seremala',
      'Tiler': 'Fundi vigae',
      'Cabinet Maker': 'Fundi kabati',
      'Built with trust': 'Imejengwa kwa uaminifu',
      'Verification that protects the platform and the people using it.': 'Uthibitishaji unaolinda jukwaa na watu wanaolitumia.',
      'JengaLink gives administrators the tools to review and validate professional credentials, review submitted credentials and licenses before professionals and suppliers are shown as verified in client recommendations.': 'JengaLink huwapa wasimamizi zana za kukagua na kuthibitisha vyeti na leseni kabla ya kuwaonyesha wateja wataalamu na wasambazaji kuwa wamethibitishwa.',
      'Admin verification queue for documents and licenses': 'Foleni ya msimamizi kukagua nyaraka na leseni',
      'Provider listings stay out of recommendations until approved': 'Huduma hazionekani kwa wateja kabla ya kuidhinishwa',
      'Verified recommendations are matched to project location': 'Wataalamu waliothibitishwa hulinganishwa na eneo la mradi',
      'Documents reviewed': 'Nyaraka zimekaguliwa',
      'Administrators review credentials submitted by professionals before approving a listing.': 'Wasimamizi hukagua vyeti vya wataalamu kabla ya kuidhinisha huduma zao.',
      'Supplier licenses': 'Leseni za wasambazaji',
      'Supplier accounts submit a trading license for review before they can be recommended.': 'Wasambazaji huwasilisha leseni ya biashara ili ikaguliwe kabla ya kupendekezwa kwa wateja.',
      'Clear status': 'Hali iliyo wazi',
      'Clients can see which providers have completed JengaLink’s review process.': 'Wateja wanaweza kuona watoa huduma waliokamilisha ukaguzi wa JengaLink.',
      'construction trades': 'taaluma za ujenzi',
      'Nearby first': 'Walio karibu kwanza',
      'location-based matches': 'ulinganishaji kulingana na eneo',
      'Reviewed': 'Zimekaguliwa',
      'credentials and licenses': 'vyeti na leseni',
      'building supply categories': 'aina za vifaa vya ujenzi',
      'JengaLink accounts': 'Akaunti za JengaLink',
      'Professionals manage their trade. Admins manage the marketplace.': 'Wataalamu husimamia taaluma zao. Wasimamizi husimamia soko.',
      'Clients can describe the project they need below. Professionals create a profile with their profession and work location; suppliers can list their business and upload a trading license for review.': 'Wateja wanaweza kueleza mradi wanaohitaji hapa chini. Wataalamu huunda wasifu wenye taaluma na eneo la kazi; wasambazaji huorodhesha biashara zao na kupakia leseni ya biashara ili ikaguliwe.',
      'Access your client projects, professional profile, or supplier workspace.': 'Fikia miradi yako, wasifu wa kitaalamu, au eneo la biashara yako.',
      'Email': 'Barua pepe',
      'Password': 'Nenosiri',
      'Join as a client': 'Jisajili kama mteja',
      'Create an account to see your project requests and submit feedback when your projects are complete. If you send a request first, JengaLink will ask you to create your password right after submission.': 'Fungua akaunti ili kuona maombi ya miradi na kutoa maoni kazi zikikamilika. Ukituma ombi kwanza, JengaLink itakuomba uunde nenosiri mara tu baada ya kulituma.',
      'Your name': 'Jina lako',
      'Password (8 characters minimum)': 'Nenosiri (angalau herufi 8)',
      'Use uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.': 'Tumia herufi kubwa na ndogo na namba. Ongeza alama maalum, au tumia nenosiri lililopendekezwa na Google lenye herufi 12 au zaidi.',
      'Use 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.': 'Tumia herufi 8–128 zenye herufi kubwa na ndogo na namba. Ongeza alama maalum, au tumia nenosiri lililopendekezwa na Google lenye herufi 12 au zaidi.',
      'Create client account': 'Fungua akaunti ya mteja',
      'Join as a professional': 'Jisajili kama mtaalamu',
      'Create your listing, upload a professional credential, then add a passport-style profile photo from your signed-in workspace. Your listing appears to clients after verification.': 'Tengeneza tangazo lako na upakie cheti cha taaluma. Baada ya kuingia, ongeza picha ya wasifu. Tangazo litaonekana kwa wateja baada ya kuthibitishwa.',
      'Public contact phone (optional)': 'Namba ya simu ya umma (si lazima)',
      'Your email is shared with clients only after your professional profile is verified.': 'Barua pepe yako itaonekana kwa wateja baada ya wasifu wako kuthibitishwa.',
      'Clients can contact you using this number after your profile is verified.': 'Wateja wanaweza kutumia namba hii kuwasiliana nawe baada ya wasifu kuthibitishwa.',
      'Project notifications': 'Arifa za mradi',
      'Choose how JengaLink may notify you when a client assigns you a project. You can change these choices later.': 'Chagua jinsi JengaLink itakavyokuarifu mteja akikupangia mradi. Unaweza kubadilisha chaguzi hizi baadaye.',
      'SMS text message': 'Ujumbe wa SMS',
      'SMS and WhatsApp require a phone number in international format, such as +254712345678. Messages are sent only through configured services.': 'SMS na WhatsApp zinahitaji namba ya simu ya kimataifa, kama +254712345678. Ujumbe hutumwa kupitia huduma zilizosanidiwa pekee.',
      'Your profession': 'Taaluma yako',
      'Years of professional experience': 'Miaka ya uzoefu wa kazi',
      'Enter whole years, from 0 to 60.': 'Weka idadi kamili ya miaka, kuanzia 0 hadi 60.',
      'Your current work location': 'Eneo lako la sasa la kazi',
      'County': 'Kaunti',
      'Sub-county': 'Kaunti ndogo',
      'Region': 'Mkoa',
      'District': 'Wilaya',
      'Ward': 'Wadi',
      'Clients will see your region, district, and ward to find professionals nearby.': 'Wateja wataona mkoa, wilaya na kata yako ili kupata wataalamu wa karibu.',
      'Professional registration or credential document': 'Cheti au nyaraka za usajili wa kitaalamu',
      'Upload your professional registration, license, or credential. PDF, JPEG, or PNG; maximum 5 MB.': 'Pakia usajili, leseni au cheti chako cha taaluma. PDF, JPEG au PNG; hadi MB 5.',
      'Create professional profile': 'Fungua wasifu wa kitaalamu',
      'Join as a supplier': 'Jisajili kama msambazaji',
      'Add your business details, trading license, and a clear photo from your signed-in workspace so clients can recognize you. Supplier accounts and documents must be verified by an administrator.': 'Weka maelezo ya biashara na leseni. Baada ya kuingia, ongeza picha inayoonekana vizuri ili wateja wakutambue. Akaunti na nyaraka za wasambazaji lazima zithibitishwe na msimamizi.',
      'Business name': 'Jina la biashara',
      'Contact person': 'Mtu wa kuwasiliana naye',
      'Phone': 'Simu',
      'Business description': 'Maelezo ya biashara',
      'Signed-in workspace': 'Eneo la kazi la akaunti',
      'Sign out': 'Toka',
      'Your project requests': 'Maombi yako ya miradi',
      'Each project below shows the professionals and suppliers you chose, their bio, and whether they have accepted.': 'Kila mradi hapa chini unaonyesha wataalamu na wasambazaji uliowachagua, wasifu wao, na kama wamekubali.',
      'Open a project': 'Fungua mradi',
      'Your chosen team': 'Timu uliyochagua',
      'No written bio yet.': 'Bado hakuna wasifu ulioandikwa.',
      'Your chosen team is shown on each project, with their bio and response. Open a section to add or change professionals and suppliers.': 'Timu uliyochagua inaonekana kwenye kila mradi, pamoja na wasifu na majibu yao. Fungua sehemu ili kuongeza au kubadilisha wataalamu na wasambazaji.',
      'You can review project status here and leave feedback once an administrator marks a project complete.': 'Unaweza kuona hali ya mradi hapa na kutoa maoni baada ya msimamizi kuuweka kuwa umekamilika.',
      'Your professional profile': 'Wasifu wako wa kitaalamu',
      'Your supplier profile': 'Wasifu wa biashara yako',
      'Client project offers': 'Ofa za miradi kutoka kwa wateja',
      'Review projects that have chosen your business, respond to each offer, and message the client from its project card.': 'Kagua miradi iliyochagua biashara yako, jibu kila ofa, na umtumie mteja ujumbe kupitia kadi ya mradi.',
      'Your projects and reviews': 'Miradi na tathmini zako',
      'Refresh project updates': 'Sasisha taarifa za miradi',
      'Project request received': 'Ombi la mradi limepokelewa',
      'Secure your project access': 'Linda ufikiaji wa mradi wako',
      'Create a client password now to save this project to your account and access it whenever you sign in.': 'Unda nenosiri la mteja sasa ili kuhifadhi mradi huu kwenye akaunti yako na kuufikia kila utakapoingia.',
      'Email used for your project': 'Barua pepe uliyotumia kwenye mradi',
      'Use 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.': 'Tumia herufi 8–128 zenye herufi kubwa na ndogo na namba. Ongeza alama maalum, au tumia nenosiri lililopendekezwa na Google lenye herufi 12 au zaidi.',
      'Suggest a strong password': 'Pendekeza nenosiri imara',
      'Create password': 'Unda nenosiri',
      'Confirm password': 'Thibitisha nenosiri',
      'Create password and save project': 'Unda nenosiri na uhifadhi mradi',
      'Already have a client account? Sign in': 'Tayari una akaunti ya mteja? Ingia',
      'Professional listings': 'Orodha ya wataalamu',
      'Update profiles and locations, enable listings, and verify professions before recommending them to clients.': 'Sasisha wasifu na maeneo, washa matangazo, na thibitisha taaluma kabla ya kuwapendekeza kwa wateja.',
      'Supplier listings': 'Orodha ya wasambazaji',
      'Review supplier details, trading-license status, marketplace verification, and account access.': 'Kagua maelezo ya wasambazaji, leseni, uthibitishaji na ufikiaji wa akaunti.',
      'Verification documents': 'Nyaraka za uthibitishaji',
      'Privately review uploaded professional credentials and supplier trading licenses.': 'Kagua kwa faragha vyeti vya wataalamu na leseni za wasambazaji zilizopakiwa.',
      'Project requests': 'Maombi ya miradi',
      'Review incoming client briefs and update their progress.': 'Kagua maelezo ya miradi ya wateja na sasisha maendeleo yake.',
      'All accounts': 'Akaunti zote',
      'Review role, verification, and access across the marketplace.': 'Kagua majukumu, uthibitishaji na ufikiaji kwenye soko.',
      'Client feedback moderation': 'Usimamizi wa maoni ya wateja',
      'Review ratings, comments, photos, and videos. Only feedback you approve is displayed to future clients.': 'Kagua alama, maoni, picha na video. Maoni utakayoidhinisha pekee ndiyo yataonyeshwa kwa wateja.',
      'Client help': 'Msaada kwa wateja',
      'Frequently asked questions': 'Maswali yanayoulizwa mara kwa mara',
      'Learn how project requests, matching, suppliers, and client feedback work on JengaLink.': 'Jifunze jinsi JengaLink inavyoshughulikia maombi ya miradi, ulinganishaji, wasambazaji, na maoni ya wateja.',
      'How do I request help with a construction project?': 'Ninaombaje msaada wa mradi wa ujenzi?',
      'Enter your project type, location down to the ward, requested professions, and project details. After submitting, create a client password if you are signed out, choose your professionals, then add suppliers if needed.': 'Weka aina ya mradi, eneo hadi wadi, taaluma unazohitaji na maelezo ya mradi. Baada ya kutuma, unda nenosiri la mteja ikiwa hujaingia, chagua wataalamu wako, kisha ongeza wasambazaji ukihitaji.',
      'How are professionals recommended?': 'Wataalamu wanapendekezwaje?',
      'JengaLink recommends active, verified professionals for each requested trade, ordering by location proximity and then client star scores. You can review the recommendations and choose your team.': 'JengaLink hupendekeza wataalamu walio hai na waliothibitishwa kwa kila taaluma, kuanzia na walio karibu, kisha kwa alama za nyota za wateja. Unaweza kukagua mapendekezo na kuchagua timu yako.',
      'Can I choose suppliers myself?': 'Je, ninaweza kuchagua wasambazaji mwenyewe?',
      'After you confirm your professional team, choose supply categories to compare nearby verified suppliers and select who should receive each supply request.': 'Baada ya kuthibitisha timu yako ya wataalamu, chagua aina za vifaa ili kulinganisha wasambazaji waliothibitishwa walio karibu na uchague watakaopokea kila ombi la vifaa.',
      'When can I leave a rating or feedback?': 'Ninaweza kutoa tathmini lini?',
      'After the project is marked complete, your star score, written comment, and photos appear for other clients as soon as you send them. Your name and contact details are not shown.': 'Mradi ukishakamilika, alama za nyota, maoni yaliyoandikwa, na picha zinaonekana kwa wateja wengine mara tu unapoyatuma. Jina lako na mawasiliano hayaonyeshwi.',
      'Can I include project photos or videos with my feedback?': 'Je, ninaweza kuweka picha au video kwenye maoni yangu?',
      'Yes. Attach up to five JPEG, PNG, or WebP photos, or MP4 or WebM videos. The photos and videos appear with your comment. Your name and contact details are not shown.': 'Ndiyo. Ambatisha hadi picha tano za JPEG, PNG, au WebP, au video za MP4 au WebM. Picha na video zinaonekana pamoja na maoni yako. Jina lako na mawasiliano hayaonyeshwi.',
      'Why can’t I find my project review link?': 'Kwa nini sipati kiungo cha tathmini ya mradi wangu?',
      'Open the private project link from your confirmation page, or sign in to the client account that saved the project. A guest project can be saved to any email from that private link.': 'Fungua kiungo cha faragha cha mradi kutoka ukurasa wa uthibitisho, au ingia kwenye akaunti ya mteja iliyohifadhi mradi. Mradi wa mgeni unaweza kuhifadhiwa kwa barua pepe yoyote kupitia kiungo hicho.',
      'Client experiences': 'Uzoefu wa wateja',
      'What clients say about finished work.': 'Wateja wanasema nini kuhusu kazi iliyokamilika.',
      'Shown to future clients': 'Inaonyeshwa kwa wateja wajao',
      'Hidden from future clients': 'Imefichwa kwa wateja wajao',
      'Comments, photos, and videos appear when a client sends them after the project is complete. Names and contact details are not shown.': 'Maoni, picha, na video huonekana mteja anapotuma baada ya mradi kukamilika. Majina na mawasiliano hayaonyeshwi.',
      'Start your project request': 'Anza ombi la mradi wako',
      'Share your project details and choose the trades you need. After submitting, select verified professionals for each trade. If you are signed out, create a client password immediately afterward.': 'Shiriki maelezo ya mradi na uchague taaluma unazohitaji. Baada ya kutuma, chagua wataalamu waliothibitishwa kwa kila taaluma. Ikiwa hujaingia, unda nenosiri la mteja mara tu baada ya kutuma.',
      'Project location': 'Eneo la mradi',
      'Project type': 'Aina ya mradi',
      'Estimated budget (KES, optional)': 'Bajeti inayokadiriwa (KES, si lazima)',
      'Estimated budget (TZS, optional)': 'Bajeti inayokadiriwa (TZS, si lazima)',
      'Budget must be a positive whole number of Kenyan shillings.': 'Bajeti lazima iwe nambari kamili chanya ya shilingi za Kenya.',
      'Available professions you need': 'Taaluma unazohitaji',
      'Search or filter professions': 'Tafuta au chuja taaluma',
      'Type to filter professions': 'Andika ili kuchuja taaluma',
      'Search, then check or uncheck as many professions as you need. Choose at least one.': 'Tafuta, kisha chagua taaluma unazohitaji. Lazima uchague angalau moja.',
      'Available supply categories (optional)': 'Aina za vifaa (si lazima)',
      'Search or filter supplies': 'Tafuta au chuja vifaa',
      'Type to filter supplies': 'Andika ili kuchuja vifaa',
      'Search and check any number of categories to compare nearby verified suppliers.': 'Tafuta na uchague aina zozote za vifaa ili kulinganisha wasambazaji waliothibitishwa walio karibu.',
      'Available suppliers near your project': 'Wasambazaji wanaopatikana karibu na mradi wako',
      'Choose supply categories above and set your project location to see verified suppliers. Select any suppliers you want included in your request.': 'Chagua aina za vifaa hapo juu na uweke eneo la mradi ili kuona wasambazaji waliothibitishwa. Chagua wale unaotaka wajumuishwe kwenye ombi lako.',
      'Set your project location and choose supply categories above to view available verified suppliers nearby.': 'Weka eneo la mradi na uchague aina za vifaa hapo juu ili kuona wasambazaji waliothibitishwa wanaopatikana karibu.',
      'Project details': 'Maelezo ya mradi',
      'Send project request': 'Tuma ombi la mradi',
      'Recommended professionals': 'Wataalamu waliopendekezwa',
      'Choose your project location and professions to preview verified professionals and their ratings.': 'Chagua eneo la mradi na taaluma ili kuona wataalamu waliothibitishwa na tathmini zao.',
      'Supply requests sent to your business': 'Maombi ya vifaa yaliyotumwa kwa biashara yako',
      'Prefer email?': 'Unapendelea barua pepe?',
      'Change language': 'Badilisha lugha',
      'English': 'Kiingereza',
      'Kiswahili': 'Kiswahili',
      'Welcome back': 'Karibu tena',
      'Account sign in': 'Kuingia kwenye akaunti',
      'Accepted': 'Amekubali',
      'Declined': 'Amekataa',
      'Awaiting response': 'Inasubiri jibu',
      'Your professional team has been confirmed. You can track each response here; this team cannot be submitted again.': 'Timu yako ya wataalamu imethibitishwa. Unaweza kufuatilia majibu yao hapa; timu hii haiwezi kutumwa tena.',
      'Sign in to manage your client projects, professional profile, or supplier business.': 'Ingia ili kusimamia miradi yako, wasifu wa kitaalamu, au biashara yako ya usambazaji.',
      'New client?': 'Mteja mpya?',
      'Start a project request and create your account after sending it': 'Anza ombi la mradi na uunde akaunti baada ya kulituma',
      'New supplier or professional?': 'Msambazaji au mtaalamu mpya?',
      'Create a supplier/professional account': 'Fungua akaunti ya msambazaji/mtaalamu',
      'Create a client account': 'Fungua akaunti ya mteja',
      'You have signed out.': 'Umetoka kwenye akaunti.',
      'New professional?': 'Mtaalamu mpya?',
      'Create a professional account': 'Fungua akaunti ya mtaalamu',
      'Supplier?': 'Wewe ni msambazaji?',
      'Register your business': 'Sajili biashara yako',
      'No matching options.': 'Hakuna chaguo linalolingana.',
      'selected': 'zimechaguliwa',
      'Choose a project location and professions to preview verified professionals and their ratings.': 'Chagua eneo la mradi na taaluma ili kuona wataalamu waliothibitishwa na tathmini zao.',
      'Choose your project location and professions to see nearby professionals and their ratings.': 'Chagua eneo la mradi na taaluma ili kuona wataalamu wa karibu na tathmini zao.',
      'Choose your project location and supply categories to see nearby suppliers.': 'Chagua eneo la mradi na vifaa ili kuona wasambazaji wa karibu.',
      'Finding professionals near your project…': 'Tunatafuta wataalamu karibu na mradi wako…',
      'Finding verified suppliers near your project…': 'Tunatafuta wasambazaji waliothibitishwa karibu na mradi wako…',
      'No professionals are listed for those trades yet. Please try again later.': 'Bado hakuna wataalamu walioorodheshwa kwa taaluma hizo. Jaribu tena baadaye.',
      'No suppliers have registered yet.': 'Bado hakuna wasambazaji waliojisajili.',
      'No project requests have been submitted yet.': 'Bado hakuna maombi ya miradi yaliyotumwa.',
      'No verification documents have been uploaded.': 'Hakuna nyaraka za uthibitishaji zilizopakiwa.',
      'Save my profile': 'Hifadhi wasifu wangu',
      'Save supplier profile': 'Hifadhi wasifu wa biashara',
      'Trading license verification': 'Uthibitishaji wa leseni ya biashara',
      'Upload trading license': 'Pakia leseni ya biashara',
      'Upload for verification': 'Pakia kwa ajili ya uthibitishaji',
      'Requests assigned to you': 'Maombi uliyopangiwa',
      'Review projects assigned to you, respond to each request, and message the client from its project card.': 'Kagua miradi uliyopangiwa, jibu kila ombi, na umtumie mteja ujumbe kupitia kadi ya mradi.',
      'Verification documents': 'Nyaraka za uthibitishaji',
      'Your project was updated.': 'Ombi lako la mradi limesasishwa.',
      'Your project request was updated.': 'Ombi lako la mradi limesasishwa.',
      'Your project request was cancelled.': 'Ombi lako la mradi limeghairiwa.',
      'Cancel request': 'Ghairi ombi',
      'Update request details': 'Sasisha maelezo ya ombi',
      'Save request changes': 'Hifadhi mabadiliko ya ombi',
      'Already have an account? Sign in': 'Tayari una akaunti? Ingia',
      'Choose a valid county, sub-county, and ward.': 'Chagua kaunti, kaunti ndogo na wadi sahihi.',
      'Choose a valid region, district, and ward.': 'Chagua mkoa, wilaya na kata sahihi.',
      'Enter your project type, location down to the ward, requested professions, project details, and any supply categories. If you are not signed in, create a client password immediately after sending your request so it is saved to your account.': 'Weka aina ya mradi, eneo hadi wadi, taaluma unazohitaji, maelezo ya mradi na vifaa unavyohitaji. Ikiwa hujaingia, unda nenosiri la mteja mara tu baada ya kutuma ombi ili lihifadhiwe kwenye akaunti yako.',
      'Create your password now to finish saving this request to your account.': 'Unda nenosiri sasa ili kukamilisha kuhifadhi ombi hili kwenye akaunti yako.',
      'The passwords do not match.': 'Manenosiri hayalingani.',
      'Create your client account and save your project.': 'Fungua akaunti ya mteja na uhifadhi mradi wako.',
      'Secure password suggestions are unavailable in this browser. Use 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.': 'Pendekezo salama la nenosiri halipatikani kwenye kivinjari hiki. Tumia herufi 8–128 zenye herufi kubwa na ndogo na namba. Ongeza alama maalum, au tumia nenosiri lililopendekezwa na Google lenye herufi 12 au zaidi.',
      'Choose a project type': 'Chagua aina ya mradi',
      'Choose your profession': 'Chagua taaluma yako',
      'Choose a supply category': 'Chagua aina ya vifaa',
      'Choose a county': 'Chagua kaunti',
      'Choose a sub-county': 'Chagua kaunti ndogo',
      'Choose a region': 'Chagua mkoa',
      'Choose a district': 'Chagua wilaya',
      'Choose a ward': 'Chagua wadi',
      'Search professions': 'Tafuta taaluma',
      'Search supply categories': 'Tafuta aina za vifaa',
      'Residential construction': 'Ujenzi wa makazi',
      'Commercial construction': 'Ujenzi wa biashara',
      'Renovation or extension': 'Ukarabati au upanuzi',
      'Other': 'Nyingine',
      'Architect': 'Mbunifu wa majengo',
      'Structural Engineer': 'Mhandisi wa miundo',
      'Quantity Surveyor': 'Mkadiriaji wa gharama za ujenzi',
      'Land Surveyor': 'Mpima ardhi',
      'Main Contractor': 'Mkandarasi mkuu',
      'Mason': 'Fundi uashi',
      'Electrician': 'Fundi umeme',
      'Plumber': 'Fundi bomba',
      'Roofer': 'Fundi paa',
      'Carpenter': 'Fundi seremala',
      'Tiler': 'Fundi vigae',
      'Cabinet Maker': 'Fundi kabati',
      'Cement and concrete': 'Saruji na zege',
      'Steel and reinforcement': 'Chuma na nondo',
      'Timber and wood products': 'Mbao na bidhaa za mbao',
      'Roofing materials': 'Vifaa vya kuezekea',
      'Electrical supplies': 'Vifaa vya umeme',
      'Plumbing supplies': 'Vifaa vya mabomba',
      'Tiles and finishes': 'Vigae na mapambo ya mwisho',
      'Paint and coatings': 'Rangi na mipako',
      'Sand, stone, and aggregates': 'Mchanga, mawe na kokoto',
      'Hardware and general building materials': 'Zana na vifaa vya ujenzi vya jumla',
      'Equipment and machinery hire': 'Ukodi wa vifaa na mashine',
      'mason': 'Fundi uashi',
      'architect': 'Mbunifu wa majengo',
      'structural-engineer': 'Mhandisi wa miundo',
      'quantity-surveyor': 'Mhakiki wa gharama za ujenzi',
      'land-surveyor': 'Mhakiki wa ardhi',
      'main-contractor': 'Mkandarasi mkuu',
      'electrician': 'Fundi umeme',
      'plumber': 'Fundi bomba',
      'roofer': 'Fundi paa',
      'carpenter': 'Fundi seremala',
      'tiler': 'Fundi vigae',
      'cabinet-maker': 'Fundi kabati',
      'Please sign in to continue.': 'Tafadhali ingia ili kuendelea.',
      'Email or password is incorrect.': 'Barua pepe au nenosiri si sahihi.',
      'An account with this email already exists.': 'Akaunti yenye barua pepe hii tayari ipo.',
      'The request could not be completed.': 'Ombi halikuweza kukamilishwa.',
      'How it works': 'Jinsi inavyofanya kazi',
      'Trust': 'Uaminifu',
      'Built for Kenya': 'Imeundwa kwa ajili ya Kenya',
      'Built for Tanzania': 'Imeundwa kwa Tanzania',
      'Find the right people before you pour the foundation.': 'Pata watu sahihi kabla ya kuanza ujenzi.',
      'Describe the job, pick your ward, and JengaLink matches you with verified local professionals and suppliers. One workspace keeps the brief, the team, and the replies together.': 'Eleza kazi, chagua wadi yako, na JengaLink itakupatia wataalamu na wasambazaji wa karibu waliothibitishwa. Eneo moja huhifadhi maelezo, timu na majibu pamoja.',
      'JengaLink key metrics': 'Takwimu kuu za JengaLink',
      'JengaLink platform preview': 'Muonekano wa jukwaa la JengaLink',
      'JengaLink marketplace participants': 'Washiriki wa soko la JengaLink',
      'JengaLink verified': 'Imethibitishwa na JengaLink',
      'One marketplace for the people who make a build happen': 'Soko moja kwa watu wanaowezesha ujenzi',
      'Choose your path': 'Chagua njia yako',
      'Start as a client, or join as a builder of the marketplace.': 'Anza kama mteja, au jiunge kama mjenzi wa soko.',
      'Share the brief, confirm verified professionals, then add suppliers if you need materials.': 'Shiriki maelezo, thibitisha wataalamu waliothibitishwa, kisha ongeza wasambazaji ukihitaji vifaa.',
      'Share the brief, confirm verified people nearby, then compare written labour quotes and material prices before you commit.': 'Shiriki maelezo, thibitisha watu wa karibu waliothibitishwa, kisha linganisha bei za kazi na vifaa kabla ya kukubali.',
      'Get matched to nearby jobs': 'Pata kazi za karibu',
      'List your trade, upload a credential, and respond to projects assigned to you.': 'Orodhesha taaluma yako, pakia cheti, na ujibu miradi unayopangiwa.',
      'Reach active building sites': 'Fikia maeneo ya ujenzi yanayoendelea',
      'Register your category and trading license, then accept supply requests from clients.': 'Sajili aina ya vifaa na leseni yako, kisha kubali maombi ya vifaa kutoka kwa wateja.',
      'Clients connect with trusted, qualified experts verified by JengaLink.': 'Wateja huungana na wataalamu wanaoaminika na waliohitimu waliothibitishwa na JengaLink.',
      'Helping clients, professionals, and suppliers find each other and move building projects forward.': 'Inawasaidia wateja, wataalamu, na wasambazaji kukutana na kuendeleza miradi ya ujenzi.',
      'Ready to build?': 'Uko tayari kujenga?',
      'Send a project brief, or join as a verified professional or supplier.': 'Tuma maelezo ya mradi, au jiunge kama mtaalamu au msambazaji aliyethibitishwa.',
      'Join the marketplace': 'Jiunge na soko',
      'Start a project': 'Anza mradi',
      'Start another project': 'Anza mradi mwingine',
      'New project': 'Mradi mpya',
      'Workspace': 'Eneo la kazi',
      'My projects': 'Miradi yangu',
      'Go to my projects': 'Nenda kwenye miradi yangu',
      'Go to your workspace': 'Nenda kwenye eneo lako la kazi',
      'Back to my projects': 'Rudi kwenye miradi yangu',
      'Open this project': 'Fungua mradi huu',
      'Join as a supplier or professional': 'Jiunge kama msambazaji au mtaalamu',
      'Your name, email, and phone are filled in. Add the site, the people you need, and a short description.': 'Jina, barua pepe, na simu vimejazwa. Ongeza eneo la kazi, watu unaowahitaji, na maelezo mafupi.',
      'This page is for a new project. Your current projects, team, and messages stay in your workspace.': 'Ukurasa huu ni wa mradi mpya. Miradi, timu, na ujumbe wako viko kwenye eneo lako la kazi.',
      'Back': 'Rudi',
      'Continue': 'Endelea',
      'Name': 'Jina',
      'Profession': 'Taaluma',
      'Experience': 'Uzoefu',
      'Rating': 'Tathmini',
      'Choose 1 to 5 stars': 'Chagua nyota 1 hadi 5',
      'Submitted': 'Imewasilishwa',
      'Completed': 'Umekamilika',
      'Archived': 'Umehifadhiwa',
      'Cancelled': 'Umeghairiwa',
      'Received': 'Umepokelewa',
      'Reviewing': 'Unakaguliwa',
      'Under review': 'Unakaguliwa',
      'Team matched': 'Timu imelinganishwa',
      'Team confirmed': 'Timu imethibitishwa',
      'Verified': 'Imethibitishwa',
      'Professional': 'Mtaalamu',
      'Supplier': 'Msambazaji',
      'Client': 'Mteja',
      'Project': 'Mradi',
      'client': 'mteja',
      'professional': 'mtaalamu',
      'supplier': 'msambazaji',
      'admin': 'msimamizi',
      'pending': 'inasubiri',
      'accepted': 'amekubali',
      'declined': 'amekataa',
      'approved': 'imeidhinishwa',
      'rejected': 'imekataliwa',
      'Same ward': 'Wadi ileile',
      'Same sub-county': 'Kaunti ndogo ileile',
      'Same county': 'Kaunti ileile',
      'Other county': 'Kaunti nyingine',
      'Same district': 'Wilaya ileile',
      'Same region': 'Mkoa huohuo',
      'Other region': 'Mkoa mwingine',
      'Waiting for your professional choices': 'Inasubiri uchague wataalamu',
      'Professionals selected; awaiting their responses': 'Wataalamu wamechaguliwa; inasubiri majibu yao',
      'View project and feedback': 'Angalia mradi na maoni',
      'Client project request': 'Ombi la mradi la mteja',
      'Tell us what you are building.': 'Tuambie unajenga nini.',
      'Share location, trades, and details. After you send the brief, create a client password so you can choose your team from any device.': 'Weka eneo, taaluma na maelezo. Baada ya kutuma, unda nenosiri la mteja ili uchague timu yako kutoka kifaa chochote.',
      'Request steps': 'Hatua za ombi',
      'Contact and location': 'Mawasiliano na eneo',
      'Trades and supplies': 'Taaluma na vifaa',
      'Who should we reach, and where is the site?': 'Tunawasiliane na nani, na eneo la ujenzi liko wapi?',
      'What kind of build, and who do you need?': 'Unajenga aina gani, na unawahitaji nani?',
      'Describe the work': 'Eleza kazi',
      'Phone (optional)': 'Simu (si lazima)',
      'Choose any supply categories needed for your project.': 'Chagua aina zozote za vifaa unazohitaji kwenye mradi wako.',
      'Loading project types…': 'Inapakia aina za miradi…',
      'Loading professions…': 'Inapakia taaluma…',
      'Loading categories…': 'Inapakia aina za vifaa…',
      'counties, down to the ward': 'kaunti, hadi wadi',
      'regions, down to the ward': 'mikoa, hadi wadi',
      'Project status': 'Hali ya mradi',
      'Your response': 'Jibu lako',
      'Review status': 'Hali ya ukaguzi',
      'Requested professions': 'Taaluma zilizoombwa',
      'Supply categories': 'Aina za vifaa',
      'Selected supplier responses': 'Majibu ya wasambazaji waliochaguliwa',
      'Professional responses': 'Majibu ya wataalamu',
      'Construction project': 'Mradi wa ujenzi',
      'Your project': 'Mradi wako',
      'Selected professional': 'Mtaalamu aliyechaguliwa',
      'No project ratings yet': 'Bado hakuna tathmini za mradi',
      'No client ratings yet': 'Bado hakuna tathmini za wateja',
      'No professionals match your search.': 'Hakuna wataalamu wanaolingana na utafutaji wako.',
      'No verified professionals are available for this trade.': 'Hakuna wataalamu waliothibitishwa wa taaluma hii.',
      'No verified professionals are available for this trade yet. Check back later or contact us:': 'Hakuna wataalamu waliothibitishwa wa taaluma hii kwa sasa. Rudi baadaye au wasiliana nasi:',
      'Continue without suppliers': 'Endelea bila wasambazaji',
      'Remove all suppliers': 'Ondoa wasambazaji wote',
      'Save supplier choices': 'Hifadhi chaguzi za wasambazaji',
      'You chose to continue without suppliers. You can choose them later.': 'Umechagua kuendelea bila wasambazaji. Unaweza kuwachagua baadaye.',
      'Saving your supplier choices…': 'Inahifadhi chaguzi zako za wasambazaji…',
      'Updating your professional choices…': 'Inasasisha chaguzi zako za wataalamu…',
      'Confirming your professional team…': 'Inathibitisha timu yako ya wataalamu…',
      'Check at least one profession for your project.': 'Chagua angalau taaluma moja kwa mradi wako.',
      'Sending your project request…': 'Inatuma ombi lako la mradi…',
      'Connecting to JengaLink…': 'Inaunganisha na JengaLink…',
      'Something went wrong. Please try again.': 'Kuna hitilafu. Tafadhali jaribu tena.',
      'Signing in…': 'Inaingia…',
      'You have not submitted a project request yet.': 'Bado hujatuma ombi la mradi.',
      'Submit a project request to leave feedback when it is complete. Create a client password after submitting so the project stays available whenever you sign in.': 'Tuma ombi la mradi ili uweze kutoa maoni likikamilika. Unda nenosiri la mteja baada ya kutuma ili mradi upatikane kila utakapoingia.',
      'Cancel this project request? You will no longer be able to edit it.': 'Ungependa kughairi ombi hili la mradi? Hutaweza kulihariri tena.',
      'Saving your changes…': 'Inahifadhi mabadiliko yako…',
      'Open private project link': 'Fungua kiungo cha faragha cha mradi',
      'Copy return link': 'Nakili kiungo cha kurudi',
      'Private return link copied. Keep it somewhere safe.': 'Kiungo cha kurudi kimenakiliwa. Kihifadhi mahali salama.',
      'Automatic copy is unavailable. The link is selected; copy it manually.': 'Kunakili kiotomatiki hakupatikani. Kiungo kimechaguliwa; kinakili mwenyewe.',
      'The private project link is invalid.': 'Kiungo cha faragha cha mradi si sahihi.',
      'This private project link is invalid.': 'Kiungo hiki cha faragha cha mradi si sahihi.',
      'Project review link is invalid or has expired.': 'Kiungo cha ukaguzi wa mradi si sahihi au muda wake umeisha.',
      'Finish creating your client password to save your project.': 'Malizia kuunda nenosiri la mteja ili kuhifadhi mradi wako.',
      'Create a client password with the same email address used for this project.': 'Unda nenosiri la mteja kwa barua pepe ileile iliyotumika kwenye mradi huu.',
      'Sign in with the same email address used on the project request.': 'Ingia kwa barua pepe ileile iliyotumika kwenye ombi la mradi.',
      'Sign in to continue': 'Ingia ili kuendelea',
      'Your client sign-in has expired. Sign in again to save these supplier choices.': 'Muda wa kuingia umeisha. Ingia tena ili kuhifadhi chaguzi hizi za wasambazaji.',
      'An account already uses this email. Sign in with that account to continue; your project is still waiting to be linked.': 'Akaunti tayari inatumia barua pepe hii. Ingia kwenye akaunti hiyo ili kuendelea; mradi wako bado unasubiri kuunganishwa.',
      'Your client account is ready and this project is saved to it.': 'Akaunti yako ya mteja iko tayari na mradi huu umehifadhiwa humo.',
      'Your project is now saved to your client account.': 'Mradi wako sasa umehifadhiwa kwenye akaunti yako ya mteja.',
      'Creating your secure client account and saving your project…': 'Inaunda akaunti yako salama ya mteja na kuhifadhi mradi wako…',
      'We could not finish setting up your client account. Please try again.': 'Hatukuweza kukamilisha kuandaa akaunti yako ya mteja. Tafadhali jaribu tena.',
      'Your account could not be confirmed. Please try signing in before creating it again.': 'Akaunti yako haikuthibitishwa. Jaribu kuingia kabla ya kuunda tena.',
      'Your account was created, but the project could not be linked. Sign in with the email address used for the project request.': 'Akaunti yako imeundwa, lakini mradi haukuunganishwa. Ingia kwa barua pepe iliyotumika kwenye ombi la mradi.',
      'Suggested password (select and copy if you want to save it):': 'Nenosiri lililopendekezwa (chagua na unakili ukitaka kulihifadhi):',
      'This browser cannot save site data. Sign in to a client account to keep access to this project.': 'Kivinjari hiki hakiwezi kuhifadhi data ya tovuti. Ingia kwenye akaunti ya mteja ili uendelee kufikia mradi huu.',
      'Submit a project request before creating its client account.': 'Tuma ombi la mradi kabla ya kuunda akaunti yake ya mteja.',
      'A saved review link could not be validated. Contact JengaLink support if you still need to leave a rating.': 'Kiungo kilichohifadhiwa cha tathmini hakikuweza kuthibitishwa. Wasiliana na msaada wa JengaLink ikiwa bado unahitaji kutoa tathmini.',
      'Awaiting your response': 'Inasubiri jibu lako',
      'Accept project': 'Kubali mradi',
      'Decline project': 'Kataa mradi',
      'No project requests have been assigned to you.': 'Hakuna maombi ya miradi uliyopangiwa.',
      'No supply requests have been sent to your business yet.': 'Bado hakuna maombi ya vifaa yaliyotumwa kwa biashara yako.',
      'No professionals have registered yet.': 'Bado hakuna wataalamu waliojisajili.',
      'No client or administrator ratings have been submitted.': 'Bado hakuna tathmini za wateja au msimamizi zilizowasilishwa.',
      'No document uploaded yet.': 'Bado hakuna hati iliyopakiwa.',
      'No trading license uploaded yet.': 'Bado hakuna leseni ya biashara iliyopakiwa.',
      'No written comment.': 'Hakuna maoni yaliyoandikwa.',
      'Messages to the whole team are shared with the client and everyone assigned to this project.': 'Ujumbe kwa timu nzima unaonekana kwa mteja na kila mtu aliyepangiwa mradi huu.',
      'Your profession and work location are verified. Your profile appears in client recommendations.': 'Taaluma na eneo lako la kazi vimethibitishwa. Wasifu wako unaonekana kwenye mapendekezo ya wateja.',
      'Your profile is not verified yet. It will appear in client recommendations after admin verification.': 'Wasifu wako bado haujathibitishwa. Utaonekana kwenye mapendekezo ya wateja baada ya uthibitisho wa msimamizi.',
      'Your supplier business and trading license are verified.': 'Biashara yako na leseni ya biashara zimethibitishwa.',
      'Your supplier profile is not verified yet. Upload a trading license for admin review.': 'Wasifu wako wa biashara bado haujathibitishwa. Pakia leseni ya biashara ili ikaguliwe na msimamizi.',
      'Saving your professional profile…': 'Inahifadhi wasifu wako wa kitaalamu…',
      'Saving your supplier profile…': 'Inahifadhi wasifu wako wa biashara…',
      'Supplier profile saved. Business or location changes require reverification.': 'Wasifu wa biashara umehifadhiwa. Mabadiliko ya biashara au eneo yanahitaji kuthibitishwa tena.',
      'Profile saved. Trade or location changes require admin reverification.': 'Wasifu umehifadhiwa. Mabadiliko ya taaluma au eneo yanahitaji kuthibitishwa tena na msimamizi.',
      'Updated with the latest changes.': 'Imesasishwa na mabadiliko ya hivi karibuni.',
      'Profile photo updated.': 'Picha ya wasifu imesasishwa.',
      'Uploading your profile photo…': 'Inapakia picha yako ya wasifu…',
      'Choose a JPEG, PNG, or WebP photo.': 'Chagua picha ya JPEG, PNG au WebP.',
      'Profile photos must be 5 MB or smaller.': 'Picha za wasifu ziwe MB 5 au chini.',
      'Add a profile photo to help clients recognize you.': 'Ongeza picha ya wasifu ili wateja wakutambue.',
      'Add a photo of yourself or your business so clients can recognize your listing.': 'Ongeza picha yako au ya biashara ili wateja wakitambue tangazo lako.',
      'Your professional profile photo': 'Picha yako ya wasifu wa kitaalamu',
      'Your supplier profile photo': 'Picha ya wasifu wa biashara yako',
      'Passport-style professional photo': 'Picha ya kitaalamu inayoonyesha uso',
      'Supplier identification photo': 'Picha ya utambulisho wa msambazaji',
      'Upload profile photo': 'Pakia picha ya wasifu',
      'Upload supplier photo': 'Pakia picha ya msambazaji',
      'Use a clear, front-facing head-and-shoulders photo. JPEG, PNG, or WebP; maximum 5 MB. Clients can see it after profile verification.': 'Tumia picha wazi inayoonyesha uso na mabega. JPEG, PNG au WebP; hadi MB 5. Wateja wataiona baada ya wasifu kuthibitishwa.',
      'Upload a clear photo of the supplier contact or business. JPEG, PNG, or WebP; maximum 5 MB. Clients can see it after profile verification.': 'Pakia picha wazi ya mtu wa mawasiliano au biashara. JPEG, PNG au WebP; hadi MB 5. Wateja wataiona baada ya wasifu kuthibitishwa.',
      'Display name': 'Jina la kuonyesha',
      'Profile summary': 'Muhtasari wa wasifu',
      'Work location': 'Eneo la kazi',
      'Current work location': 'Eneo la sasa la kazi',
      'Business location': 'Eneo la biashara',
      'Products or supply category': 'Bidhaa au aina ya vifaa',
      'Professional credential': 'Cheti cha taaluma',
      'Trading license': 'Leseni ya biashara',
      'Business trading license': 'Leseni ya biashara',
      'Supplier trading license': 'Leseni ya biashara ya msambazaji',
      'Professional phone': 'Simu ya mtaalamu',
      'Upload a current professional credential or registration for administrator review. PDF, JPEG, or PNG; maximum 5 MB.': 'Pakia cheti au usajili wa sasa wa taaluma ukaguliwe na msimamizi. PDF, JPEG au PNG; hadi MB 5.',
      'Upload your current business trading license for administrator review. PDF, JPEG, or PNG; maximum 5 MB.': 'Pakia leseni yako ya sasa ya biashara ili ikaguliwe na msimamizi. PDF, JPEG au PNG; hadi MB 5.',
      'PDF, JPEG, or PNG; maximum 5 MB.': 'PDF, JPEG au PNG; hadi MB 5.',
      'Document uploaded successfully and is awaiting admin verification.': 'Hati imepakiwa na inasubiri uthibitisho wa msimamizi.',
      'Choose a document to upload.': 'Chagua hati ya kupakia.',
      'Choose your verification document before creating your account.': 'Chagua hati ya uthibitisho kabla ya kuunda akaunti.',
      'Each document must be 5 MB or smaller.': 'Kila hati iwe MB 5 au chini.',
      'Your verification document must be 5 MB or smaller.': 'Hati yako ya uthibitisho iwe MB 5 au chini.',
      'The document could not be uploaded.': 'Hati haikuweza kupakiwa.',
      'Uploading your document securely…': 'Inapakia hati yako kwa usalama…',
      'Creating your profile…': 'Inaunda wasifu wako…',
      'Creating your supplier account…': 'Inaunda akaunti yako ya msambazaji…',
      'Account created. Uploading your verification document…': 'Akaunti imeundwa. Inapakia hati yako ya uthibitisho…',
      'We could not create your account. Please try again.': 'Hatukuweza kuunda akaunti yako. Tafadhali jaribu tena.',
      'Your professional account could not be confirmed. Please try again.': 'Akaunti yako ya kitaalamu haikuthibitishwa. Tafadhali jaribu tena.',
      'Your supplier account could not be confirmed. Please try again.': 'Akaunti yako ya msambazaji haikuthibitishwa. Tafadhali jaribu tena.',
      'Your account was created, but the credential could not be uploaded. Sign in to try again.': 'Akaunti yako imeundwa, lakini cheti hakikuweza kupakiwa. Ingia ili kujaribu tena.',
      'Your account was created, but the credential upload response could not be read. Sign in to upload it from your workspace.': 'Akaunti yako imeundwa, lakini jibu la kupakia cheti halikusomwa. Ingia ili kulipakia kutoka eneo lako la kazi.',
      'The server returned an unreadable response. Please try again.': 'Seva imerudisha jibu lisilosomeka. Tafadhali jaribu tena.',
      'JengaLink account options could not be loaded. Refresh the page to try again.': 'Chaguzi za akaunti za JengaLink hazikuweza kupakiwa. Onyesha upya ukurasa ili kujaribu tena.',
      'Your contact details are shared with clients only after your profile is verified.': 'Mawasiliano yako yanaonekana kwa wateja baada ya wasifu kuthibitishwa.',
      'Your email is shared with clients only after your profile is verified.': 'Barua pepe yako inaonekana kwa wateja baada ya wasifu kuthibitishwa.',
      'Choose how JengaLink may notify you when a client assigns you a project.': 'Chagua jinsi JengaLink itakavyokuarifu mteja akikupangia mradi.',
      'Choose how JengaLink may notify you when a client selects your business.': 'Chagua jinsi JengaLink itakavyokuarifu mteja akichagua biashara yako.',
      'SMS and WhatsApp require a phone number in international format, such as +254712345678.': 'SMS na WhatsApp zinahitaji namba ya simu ya kimataifa, kama +254712345678.',
      'SMS and WhatsApp require an international phone number, such as +254712345678. You can opt out at any time.': 'SMS na WhatsApp zinahitaji namba ya simu ya kimataifa, kama +254712345678. Unaweza kujiondoa wakati wowote.',
      'Pending verification': 'Inasubiri uthibitisho',
      'Pending supplier verification': 'Inasubiri uthibitisho wa msambazaji',
      'Supplier verified': 'Msambazaji amethibitishwa',
      'Profession and location verified': 'Taaluma na eneo vimethibitishwa',
      'Supplier and license verified': 'Msambazaji na leseni vimethibitishwa',
      'Account active': 'Akaunti iko hai',
      'Administrator account': 'Akaunti ya msimamizi',
      'Update account access': 'Sasisha ufikiaji wa akaunti',
      'Delete account': 'Futa akaunti',
      'Account access updated.': 'Ufikiaji wa akaunti umesasishwa.',
      'Account deleted.': 'Akaunti imefutwa.',
      'Deleting account…': 'Inafuta akaunti…',
      'Permanently delete this account and erase their stored data?': 'Ungependa kufuta akaunti hii kabisa na kufuta data yake?',
      'Their project requests, ratings, feedback media, and saved copies in backups will also be permanently erased.': 'Maombi yao ya miradi, tathmini, picha na video za maoni, na nakala kwenye hifadhi rudufu pia yatafutwa kabisa.',
      'Their project assignments, ratings, and uploaded account files will also be removed.': 'Kazi walizopangiwa, tathmini na faili zilizopakiwa pia zitaondolewa.',
      'Permanently delete this project request and its ratings?': 'Ungependa kufuta kabisa ombi hili la mradi na tathmini zake?',
      'Delete project request': 'Futa ombi la mradi',
      'Assign professionals': 'Pangia wataalamu',
      'Update status': 'Sasisha hali',
      'Save listing': 'Hifadhi tangazo',
      'Save supplier': 'Hifadhi msambazaji',
      'Save review': 'Hifadhi tathmini',
      'Saving supplier…': 'Inahifadhi msambazaji…',
      'Listing active': 'Tangazo liko hai',
      'Listing updated.': 'Tangazo limesasishwa.',
      'Request status updated.': 'Hali ya ombi imesasishwa.',
      'Choose a professional': 'Chagua mtaalamu',
      'Add administrator rating': 'Ongeza tathmini ya msimamizi',
      'Administrator rating': 'Tathmini ya msimamizi',
      'Administrator rating note': 'Maelezo ya tathmini ya msimamizi',
      'Administrator rating recorded. It is not shown as client feedback.': 'Tathmini ya msimamizi imehifadhiwa. Haionyeshwi kama maoni ya mteja.',
      'Marketplace feedback': 'Maoni ya soko',
      'Remove rating': 'Ondoa tathmini',
      'Rating removed.': 'Tathmini imeondolewa.',
      'Show to future clients': 'Onyesha kwa wateja wajao',
      'Hide from future clients': 'Ficha kwa wateja wajao',
      'Download document': 'Pakua hati',
      'No active, verified professionals match the requested trades.': 'Hakuna wataalamu walio hai na waliothibitishwa wanaolingana na taaluma zilizoombwa.',
      'All assigned professionals for completed projects have been rated.': 'Wataalamu wote waliopangiwa kwenye miradi iliyokamilika wametathminiwa.',
      'Not linked': 'Haijaunganishwa',
      'Not listed': 'Haijaorodheshwa',
      'Project feedback': 'Maoni ya mradi',
      'Submit feedback': 'Tuma maoni',
      'Tell us about your experience': 'Tuambie kuhusu uzoefu wako',
      'Photos or video (optional; up to 5 files)': 'Picha au video (si lazima; hadi faili 5)',
      'Choose up to 5 JPEG, PNG, WebP, MP4, or WebM files within the per-file and combined 50 MB limits.': 'Chagua hadi faili 5 za JPEG, PNG, WebP, MP4 au WebM, kila moja na zote pamoja zisiizidi MB 50.',
      'JPEG, PNG, or WebP photos up to 8 MB each; MP4 or WebM videos up to 50 MB. Combined file size must be 50 MB or less. Photos and videos appear with your comment. Your name and contact details are not shown.': 'Picha za JPEG, PNG au WebP hadi MB 8 kila moja; video za MP4 au WebM hadi MB 50. Faili zote pamoja ziwe MB 50 au chini. Picha na video zinaonekana pamoja na maoni yako. Jina lako na mawasiliano hayaonyeshwi.',
      'Uploading your photos or video…': 'Inapakia picha au video yako…',
      'The media could not be uploaded.': 'Faili haikuweza kupakiwa.',
      'Submitting your feedback…': 'Inatuma maoni yako…',
      'Your feedback is on the public page. Your name and contact details are not shown.': 'Maoni yako yako kwenye ukurasa wa umma. Jina lako na mawasiliano hayaonyeshwi.',
      'Your project feedback is on the public page. Your name and contact details are not shown.': 'Maoni ya mradi wako yako kwenye ukurasa wa umma. Jina lako na mawasiliano hayaonyeshwi.',
      'Only the client who submitted the project can leave feedback after completion. It appears for other clients without your name or contact details.': 'Mteja aliyetuma mradi pekee ndiye anayeweza kutoa maoni baada ya kukamilika. Maoni yanaonekana kwa wateja wengine bila jina lako wala mawasiliano.',
      'Project photo': 'Picha ya mradi',
      'Feedback could not be loaded.': 'Maoni hayakuweza kupakiwa.',
      'Sign in | JengaLink': 'Ingia | JengaLink',
      'Start a project | JengaLink': 'Anza mradi | JengaLink',
      'Workspace | JengaLink': 'Eneo la kazi | JengaLink',
      'Join JengaLink | Professionals and Suppliers': 'Jiunge na JengaLink | Wataalamu na Wasambazaji',
      'Sign in to your JengaLink client, professional, supplier, or administrator account.': 'Ingia kwenye akaunti yako ya mteja, mtaalamu, msambazaji au msimamizi wa JengaLink.',
      'Request a verified construction team in Kenya with JengaLink.': 'Omba timu ya ujenzi iliyothibitishwa Kenya kupitia JengaLink.',
      'Request a verified construction team in Tanzania with JengaLink.': 'Omba timu ya ujenzi iliyothibitishwa Tanzania kupitia JengaLink.',
      'Manage your JengaLink projects, profile, and marketplace listings.': 'Simamia miradi, wasifu na matangazo yako ya JengaLink.',
      'Create a JengaLink account for construction professionals and building suppliers in Kenya.': 'Fungua akaunti ya JengaLink kwa wataalamu wa ujenzi na wasambazaji wa vifaa Kenya.',
      'Create a JengaLink account for construction professionals and building suppliers in Tanzania.': 'Fungua akaunti ya JengaLink kwa wataalamu wa ujenzi na wasambazaji wa vifaa Tanzania.',
      'Plan a building project in Kenya, find verified professionals and suppliers nearby, and keep project requests organized with JengaLink.': 'Panga mradi wa ujenzi Kenya, pata wataalamu na wasambazaji waliothibitishwa walio karibu, na weka maombi ya miradi kwa mpangilio na JengaLink.',
      'Plan a building project in Tanzania, find verified professionals and suppliers nearby, and keep project requests organized with JengaLink.': 'Panga mradi wa ujenzi Tanzania, pata wataalamu na wasambazaji waliothibitishwa walio karibu, na weka maombi ya miradi kwa mpangilio na JengaLink.',
      'Choose valid notification channels.': 'Chagua njia sahihi za arifa.',
      'A valid email address is required for email notifications.': 'Barua pepe sahihi inahitajika kwa arifa za barua pepe.',
      'Enter a phone number in international format, such as +254712345678, for SMS or WhatsApp notifications.': 'Weka namba ya simu ya kimataifa, kama +254712345678, kwa arifa za SMS au WhatsApp.',
      'Too many sign-in attempts. Please try again later.': 'Majaribio mengi ya kuingia. Tafadhali jaribu tena baadaye.',
      'Enter your name, a valid email, and a password of 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.': 'Weka jina lako, barua pepe sahihi, na nenosiri la herufi 8–128 lenye herufi kubwa na ndogo na namba. Ongeza alama maalum, au tumia nenosiri lililopendekezwa na Google lenye herufi 12 au zaidi.',
      'Project claim details are invalid.': 'Maelezo ya kudai mradi si sahihi.',
      'Provide a valid name, phone, profile summary, profession, NCA number if you enter one, 0 to 60 years of experience, and work location.': 'Weka jina sahihi, simu, muhtasari wa wasifu, taaluma, namba ya NCA ukiweka, miaka 0 hadi 60 ya uzoefu, na eneo la kazi.',
      'Professional profile not found.': 'Wasifu wa kitaalamu haujapatikana.',
      'Choose to accept or decline this project request.': 'Chagua kukubali au kukataa ombi hili la mradi.',
      'Assigned project request not found.': 'Ombi la mradi ulilopangiwa halijapatikana.',
      'Provide a valid contact name, business name, phone, business type, description, and work location.': 'Weka jina sahihi la mawasiliano, jina la biashara, simu, aina ya biashara, maelezo na eneo la kazi.',
      'Supplier profile not found.': 'Wasifu wa msambazaji haujapatikana.',
      'Choose whether to respond to this supply request.': 'Chagua jinsi ya kujibu ombi hili la vifaa.',
      'Supply request not found.': 'Ombi la vifaa halijapatikana.',
      'Enter your years of experience as a whole number from 0 to 60.': 'Weka miaka yako ya uzoefu kama namba kamili kuanzia 0 hadi 60.',
      'Choose a valid profession, county, sub-county, and ward.': 'Chagua taaluma, kaunti, kaunti ndogo na wadi sahihi.',
      'Choose a valid profession, region, district, and ward.': 'Chagua taaluma, mkoa, wilaya na kata sahihi.',
      'Choose a valid supply category and project location.': 'Chagua aina sahihi ya vifaa na eneo la mradi.',
      'This project is no longer accepting professional selections.': 'Mradi huu haukubali tena uchaguzi wa wataalamu.',
      'Select at least one verified professional for each requested trade.': 'Chagua angalau mtaalamu mmoja aliyethibitishwa kwa kila taaluma iliyoombwa.',
      'Select at least one verified professional.': 'Chagua angalau mtaalamu mmoja aliyethibitishwa.',
      'Choose an active, verified professional for each requested trade.': 'Chagua mtaalamu aliye hai na aliyethibitishwa kwa kila taaluma iliyoombwa.',
      'Choose an active, verified professional.': 'Chagua mtaalamu aliye hai na aliyethibitishwa.',
      'Project request not found.': 'Ombi la mradi halijapatikana.',
      'Confirm your professional team before choosing suppliers.': 'Thibitisha timu yako ya wataalamu kabla ya kuchagua wasambazaji.',
      'Choose unique verified suppliers from valid supply categories.': 'Chagua wasambazaji tofauti waliothibitishwa kutoka aina sahihi za vifaa.',
      'Choose active, verified suppliers that match the requested category.': 'Chagua wasambazaji walio hai na waliothibitishwa wanaolingana na aina iliyoombwa.',
      'Supplier choices could not be saved. Refresh and try again.': 'Chaguzi za wasambazaji hazikuweza kuhifadhiwa. Onyesha upya kisha ujaribu tena.',
      'Project conversation not found.': 'Mazungumzo ya mradi hayajapatikana.',
      'Choose an active professional or supplier assigned to this project.': 'Chagua mtaalamu au msambazaji aliye hai aliyepangiwa mradi huu.',
      'Providers can message the project client directly or message the whole team.': 'Watoa huduma wanaweza kumtumia mteja ujumbe moja kwa moja au kutuma kwa timu nzima.',
      'You can upload feedback media after the project is marked complete.': 'Unaweza kupakia picha au video za maoni baada ya mradi kuwekwa kuwa umekamilika.',
      'Choose this project, an assigned professional, or a selected supplier as the feedback target.': 'Chagua mradi huu, mtaalamu aliyepangiwa, au msambazaji aliyechaguliwa kama lengo la maoni.',
      'Upload a JPEG, PNG, WebP, MP4, or WebM photo/video with a valid filename.': 'Pakia picha au video ya JPEG, PNG, WebP, MP4 au WebM yenye jina sahihi la faili.',
      'The uploaded file content does not match its declared photo or video type.': 'Maudhui ya faili hayalingani na aina ya picha au video iliyotajwa.',
      'Project request ID is invalid.': 'Kitambulisho cha ombi la mradi si sahihi.',
      'Enter project details up to 2,000 characters, a phone number up to 30 characters, and a positive whole-number budget or leave it blank.': 'Weka maelezo ya mradi hadi herufi 2,000, namba ya simu hadi herufi 30, na bajeti ya namba kamili chanya au uache wazi.',
      'You can leave feedback after the project is marked complete.': 'Unaweza kutoa maoni baada ya mradi kuwekwa kuwa umekamilika.',
      'Choose a project, assigned professional, or selected supplier and provide a comment with a rating from 1 to 5.': 'Chagua mradi, mtaalamu aliyepangiwa, au msambazaji aliyechaguliwa na uweke maoni na tathmini ya 1 hadi 5.',
      'The selected feedback media could not be attached.': 'Faili ulizochagua za maoni hazikuweza kuambatishwa.',
      'Please correct the highlighted project details.': 'Sahihisha maelezo ya mradi yaliyoangaziwa.',
      'Choose suppliers from the verified recommendations for your selected supply categories.': 'Chagua wasambazaji kutoka mapendekezo yaliyothibitishwa kwa aina za vifaa ulizochagua.',
      'Your request could not be saved. Please try again later.': 'Ombi lako halikuweza kuhifadhiwa. Tafadhali jaribu tena baadaye.',
      'You do not have permission to access this resource.': 'Huna ruhusa ya kufikia taarifa hii.',
      'Your account could not be found.': 'Akaunti yako haikupatikana.',
      'Upload a JPEG, PNG, or WebP profile photo with a valid filename.': 'Pakia picha ya wasifu ya JPEG, PNG au WebP yenye jina sahihi la faili.',
      'The uploaded file content does not match its JPEG, PNG, or WebP type.': 'Maudhui ya faili hayalingani na aina ya JPEG, PNG au WebP.',
      'Upload a PDF, JPEG, or PNG document.': 'Pakia hati ya PDF, JPEG au PNG.',
      'Provide a valid document filename.': 'Weka jina sahihi la faili ya hati.',
      'The uploaded file content does not match its PDF, JPEG, or PNG type.': 'Maudhui ya faili hayalingani na aina ya PDF, JPEG au PNG.',
      'Content-Type must be application/json.': 'Aina ya maudhui lazima iwe application/json.',
      'Request must be a JSON object.': 'Ombi lazima liwe kitu cha JSON.',
      'An unexpected server error occurred.': 'Hitilafu isiyotarajiwa imetokea kwenye seva.',
      'Getjengalink | Top #1 Construction Marketplace': 'Getjengalink | Soko kuu la ujenzi',
      'Ward-level matching stays. You also get written labour prices, material comparisons, delivery updates, and stage-by-stage payment, with a quick path when the job is small.': 'Ulinganishaji hadi wadi unabaki. Pia unapata bei za kazi zilizoandikwa, ulinganisho wa vifaa, taarifa za usafirishaji, na malipo ya hatua kwa hatua, pamoja na njia rahisi wakati kazi ni ndogo.',
      'Choose verified fundis in the ward, then compare hardware and equipment-hire quotes. One project holds the team, the prices, and the messages.': 'Chagua wafundi waliothibitishwa katika wadi, kisha linganisha bei za vifaa na ukodi wa mashine. Mradi mmoja huhifadhi timu, bei, na ujumbe.',
      'On a protected build, you pay the professional directly by M-Pesa. A stage stays blocked until the professional marks it ready, you accept an itemized labour quote, and you confirm that you inspected the stage. Only then do you record the payment reference. A dispute blocks that payment. Star scores, written comments, and photos from finished jobs show as soon as the client sends them. JengaLink does not charge a fee and does not hold the money.': 'Kwenye mradi unaolindwa, unamlipa mtaalamu moja kwa moja kwa M-Pesa. Hatua inabaki imezuiwa hadi mtaalamu aiweke kuwa tayari, ukubali bei ya kazi ya kila kipengee, na uthibitishe kuwa umekagua hatua hiyo. Hapo ndipo unarekodi rejea ya malipo. Malalamiko yanazuia malipo hayo. Alama za nyota, maoni yaliyoandikwa, na picha za kazi zilizokamilika zinaonekana mara tu mteja anapotuma. JengaLink haikatishi ada na haishiki pesa.',
      'A quick repair can stay a conversation. Itemized quotes, retention, and delivery checks are there when the job needs them, and you can install the site on your phone.': 'Matengenezo madogo yanaweza kubaki kuwa mazungumzo. Bei za kila kipengee, uhifadhi wa malipo, na ukaguzi wa usafirishaji vinapatikana wakati kazi inavihitaji, na unaweza kuweka tovuti hii kwenye simu yako.',
      'NCA registration number (optional)': 'Namba ya usajili ya NCA (si lazima)',
      'For example NCA 5': 'Kwa mfano NCA 5',
      'Clients can check this number on the National Construction Authority register.': 'Wateja wanaweza kukagua namba hii kwenye daftari la National Construction Authority.',
      'Cancel': 'Ghairi',
      'Work item': 'Kipengee cha kazi',
      'Amount in Kenyan shillings': 'Kiasi kwa shilingi za Kenya',
      'Material': 'Kifaa',
      'Qty': 'Idadi',
      'Quantity': 'Idadi',
      'Unit price in Kenyan shillings': 'Bei ya kipimo kwa shilingi za Kenya',
      'Cement, steel, or excavator': 'Saruji, chuma, au trekta',
      'Material or hired equipment': 'Kifaa au mashine iliyokodishwa',
      'bag or day': 'gunia au siku',
      'Unit, such as bag or day': 'Kipimo, kama gunia au siku',
      'Add a line': 'Ongeza mstari',
      'Remove line': 'Ondoa mstari',
      'No labour quotes yet.': 'Bado hakuna bei za kazi.',
      'No material quotes yet.': 'Bado hakuna bei za vifaa.',
      'Client confirmed receipt': 'Mteja amethibitisha kupokea',
      'Client reported a problem': 'Mteja ameripoti tatizo',
      'Prices, materials, and payment record': 'Bei, vifaa, na kumbukumbu ya malipo',
      'Protected build: you pay the professional directly. A stage stays blocked until the professional marks it ready, you have accepted an itemized labour quote, and you record the M-Pesa reference. A dispute blocks an unpaid stage. JengaLink cannot refund money already sent. Keep one retention stage unpaid until defects are finished.': 'Mradi unaolindwa: unamlipa mtaalamu moja kwa moja. Hatua inabaki imezuiwa hadi mtaalamu aiweke kuwa tayari, uwe umekubali bei ya kazi ya kila kipengee, na urekodi rejea ya M-Pesa. Malalamiko yanazuia hatua ambayo haijalipwa. JengaLink haiwezi kurejesha pesa ambayo tayari imetumwa. Acha hatua moja ya uhifadhi bila kulipa hadi kasoro zimalizike.',
      'Accept an itemized labour quote before this stage can be paid.': 'Kubali bei ya kazi ya kila kipengee kabla ya hatua hii kulipwa.',
      'Accept an itemized labour quote before paying a stage on a protected build.': 'Kubali bei ya kazi ya kila kipengee kabla ya kulipa hatua kwenye mradi unaolindwa.',
      'Check it on the NCA register': 'Ikague kwenye daftari la NCA',
      'Start from common materials and hired machines, then edit the quantities.': 'Anza na vifaa na mashine za kawaida, kisha hariri idadi.',
      'Cement, 50kg bag': 'Saruji, gunia la kilo 50',
      'Building sand': 'Mchanga wa ujenzi',
      'Ballast': 'Kokoto',
      'Machine-cut stones': 'Mawe yaliyokatwa kwa mashine',
      'Y12 reinforcement bar': 'Nondo ya Y12',
      'Roofing sheets': 'Mabati',
      'Wall tiles': 'Vigae vya ukuta',
      'Emulsion paint': 'Rangi ya emulsion',
      'Excavator hire': 'Ukodi wa mchimbaji',
      'Concrete mixer hire': 'Ukodi wa mashine ya kuchanganya zege',
      'Scaffolding hire': 'Ukodi wa kiunzi',
      'Add JengaLink to your home screen to open it like a phone app.': 'Ongeza JengaLink kwenye skrini ya nyumbani ili uifungue kama programu ya simu.',
      'On iPhone, tap Share, then Add to Home Screen.': 'Kwenye iPhone, gusa Share, kisha Ongeza kwenye Skrini ya Nyumbani.',
      'Add to home screen': 'Ongeza kwenye skrini ya nyumbani',
      'Not now': 'Si sasa',
      'How do stage approvals and payments work?': 'Idhini na malipo ya hatua yanafanyaje kazi?',
      'On projects using stage records, the professional marks a stage ready, you accept the itemized labour quote and confirm your inspection, then pay the professional directly. Record the M-Pesa reference against the stage. While a dispute is open, JengaLink will not record that stage as paid, and it will not record payment for another stage either. JengaLink records approvals and payment references but does not hold, send, or recover your money. A quick repair can use a simpler process.': 'Kwenye miradi inayotumia kumbukumbu za hatua, mtaalamu anaweka hatua kuwa tayari, unakubali bei ya kazi ya kila kipengee na kuthibitisha ukaguzi wako, kisha unamlipa mtaalamu moja kwa moja. Rekodi rejea ya M-Pesa kwenye hatua hiyo. Tatizo likiwa wazi, JengaLink haitarekodi hatua hiyo kuwa imelipwa, na haitarekodi malipo ya hatua nyingine pia. JengaLink huhifadhi idhini na rejea za malipo lakini haishiki, haitumi, wala hairejeshi pesa yako. Matengenezo ya haraka yanaweza kutumia mchakato rahisi zaidi.',
      'Can I compare prices for materials and hired machines?': 'Ninaweza kulinganisha bei za vifaa na mashine zilizokodishwa?',
      'Selected suppliers send a written quote for the materials or hired machines you need, including delivery and offloading. You see the lowest total first, then follow the delivery through preparing, on the way, and delivered. Pay only after you count the goods. A quote is the supplier\'s written price, not a live stock count.': 'Wasambazaji waliochaguliwa hutuma bei iliyoandikwa ya vifaa au mashine unazohitaji, pamoja na usafirishaji na upakuaji. Unaona bei ya chini kwanza, kisha unafuatilia usafirishaji: unaandaliwa, uko njiani, na umefika. Lipa baada tu ya kuhesabu vifaa. Bei iliyoandikwa ni bei ya msambazaji, si idadi ya bidhaa dukani kwa wakati halisi.',
      'Does JengaLink issue licences or building approvals?': 'Je, JengaLink inatoa leseni au idhini za ujenzi?',
      'No. JengaLink does not issue professional licences or county building approvals. Clients should verify applicable contractor registrations, professional credentials, electrical contractor licensing, and project registration requirements through the relevant official registers and authorities. County building approvals must be obtained through the appropriate county process. JengaLink does not submit these applications on your behalf.': 'Hapana. JengaLink haitoi leseni za kitaaluma wala idhini za ujenzi za kaunti. Wateja wanapaswa kuthibitisha usajili wa wakandarasi, vyeti vya kitaaluma, leseni za wakandarasi wa umeme, na mahitaji ya usajili wa mradi kupitia daftari na mamlaka rasmi husika. Idhini za ujenzi za kaunti zinapaswa kupatikana kupitia mchakato wa kaunti husika. JengaLink haiwasilishi maombi haya kwa niaba yako.',
      'No. A professional can show an NCA number for you to check on the National Construction Authority register. County building approvals, physical surveying, and EPRA or NCA project permits are handled only by those authorities. JengaLink does not submit them.': 'Hapana. Mtaalamu anaweza kuonyesha namba ya NCA ili uikague kwenye daftari la National Construction Authority. Idhini za ujenzi za kaunti, upimaji wa ardhi, na vibali vya mradi vya EPRA au NCA hushughulikiwa na mamlaka hizo pekee. JengaLink haiwasilishi.',
      'Can I use JengaLink on my phone?': 'Ninaweza kutumia JengaLink kwenye simu yangu?',
      'Yes. Open the site in Chrome or Safari and add it to your home screen. It opens like an app, with the same ward matching, quotes, and payment record.': 'Ndiyo. Fungua tovuti kwenye Chrome au Safari na uiongeze kwenye skrini ya nyumbani. Inafunguka kama programu, ikiwa na ulinganishaji wa wadi, bei, na kumbukumbu ya malipo.',
      'Quick repair: keep this as a conversation. Switch to a protected build when you want itemized prices and payment by approved stage.': 'Matengenezo ya haraka: acha haya yawe mazungumzo. Badili kuwa mradi unaolindwa unapotaka bei za kila kipengee na malipo ya hatua ulizoidhinisha.',
      'Keep it a quick repair': 'Iache iwe matengenezo ya haraka',
      'Use protected stage payments': 'Tumia malipo ya hatua yanayolindwa',
      'Milestone record': 'Kumbukumbu ya hatua za malipo',
      'Recorded': 'Imerekodiwa',
      'Planned': 'Imepangwa',
      'Saved, not paid yet': 'Imehifadhiwa, haijalipwa bado',
      'Released after approval': 'Imetolewa baada ya idhini',
      'Disputed': 'Ina malalamiko',
      'Quoted': 'Bei imetumwa',
      'Accepted, not yet packed': 'Imekubaliwa, bado haijaandaliwa',
      'Preparing': 'Inaandaliwa',
      'On the way': 'Iko njiani',
      'Delivered': 'Imefika',
      'Retention': 'Uhifadhi wa malipo',
      'submitted': 'imewasilishwa',
      'Professional marked this stage ready': 'Mtaalamu ameweka hatua hii kuwa tayari',
      'Waiting for the professional to mark this stage ready. Do not pay yet.': 'Inasubiri mtaalamu aweke hatua hii kuwa tayari. Usilipe bado.',
      'Professional confirmed receipt': 'Mtaalamu amethibitisha kupokea',
      'Save this stage. Do not pay yet.': 'Hifadhi hatua hii. Usilipe bado.',
      'Dispute resolved. Do not pay yet.': 'Malalamiko yametatuliwa. Usilipe bado.',
      'Ask the supplier for a new quote that includes delivery and offloading. Use 0 if you will collect the goods.': 'Omba msambazaji atoe bei mpya inayojumuisha usafirishaji na upakuaji. Weka 0 ikiwa utachukua vifaa mwenyewe.',
      'Delivery and offloading was not included. Ask for a new quote.': 'Usafirishaji na upakuaji haujawekwa. Omba bei mpya.',
      'Approve and record payment': 'Idhinisha na rekodi malipo',
      'Hold payment and record a dispute': 'Zuia malipo na rekodi malalamiko',
      'Dispute resolved, keep it reserved': 'Malalamiko yametatuliwa, iache ikihifadhiwa',
      'What is unfinished?': 'Nini haijakamilika?',
      'M-Pesa or payment reference': 'Rejea ya M-Pesa au malipo',
      'M-Pesa confirmation code': 'Nambari ya uthibitisho ya M-Pesa',
      'Describe the problem': 'Eleza tatizo',
      'For example QKR1234567': 'Kwa mfano QKR1234567',
      'e.g. QKR7H2K1L3': 'mf. QKR7H2K1L3',
      'Record dispute': 'Rekodi malalamiko',
      'Work stage': 'Hatua ya kazi',
      'Retention until defects are done': 'Uhifadhi hadi kasoro zikamilike',
      'Stage type': 'Aina ya hatua',
      'Choose a normal work stage for progress payments, or retention held until defects are finished.': 'Chagua hatua ya kawaida kwa malipo ya maendeleo, au uhifadhi unaoshikiliwa hadi kasoro zikamilike.',
      'Milestone name': 'Jina la hatua',
      'e.g. Foundation': 'mf. Msingi',
      'Short label on the payment list. For retention, use a clear name such as Ceiling.': 'Jina fupi kwenye orodha ya malipo. Kwa uhifadhi, tumia jina wazi kama Dari.',
      'Milestone, for example foundation': 'Hatua, kwa mfano msingi',
      'Amount in KES': 'Kiasi kwa KES',
      'Whole shillings only': 'Shilingi kamili tu',
      'Enter the amount for this payment stage in whole Kenyan shillings.': 'Weka kiasi cha hatua hii ya malipo kwa shilingi kamili za Kenya.',
      'Add milestone': 'Ongeza hatua',
      'Enter a positive whole amount in Kenyan shillings.': 'Weka kiasi chanya kamili kwa shilingi za Kenya.',
      'Enter the M-Pesa confirmation code (6–32 letters or numbers), for example QKR7H2K1L3.': 'Weka nambari ya uthibitisho ya M-Pesa (herufi au nambari 6–32), kwa mfano QKR7H2K1L3.',
      'Materials and hired equipment': 'Vifaa na mashine zilizokodishwa',
      'Add cement, steel, or a machine hired by the day. Every selected supplier sees the same list.': 'Ongeza saruji, chuma, au mashine inayokodishwa kwa siku. Kila msambazaji aliyechaguliwa huona orodha ile ile.',
      'Save materials list': 'Hifadhi orodha ya vifaa',
      'Labour quotes, lowest total first': 'Bei za kazi, jumla ndogo kwanza',
      'Material quotes, lowest total first': 'Bei za vifaa, jumla ndogo kwanza',
      'Changes to the agreed work': 'Mabadiliko ya kazi iliyokubaliwa',
      'Accept change': 'Kubali mabadiliko',
      'Reject change': 'Kataa mabadiliko',
      'Answer a proposed change': 'Jibu ombi la mabadiliko',
      'Review change requests': 'Angalia maombi ya mabadiliko',
      'Your professional proposed extra work. Accept or reject each request below.': 'Mtaalamu wako amependekeza kazi ya ziada. Kubali au kataa kila ombi hapa chini.',
      'Past change requests for this project.': 'Maombi ya mabadiliko ya awali kwa mradi huu.',
      'Waiting for your decision': 'Inasubiri uamuzi wako',
      'Accept the labour quote you want, or reject any you do not want.': 'Kubali bei ya kazi unayotaka, au kataa yoyote usiyoitaka.',
      'Accept one labour quote, request a revision, or reject quotes you do not want.': 'Kubali bei moja ya kazi, omba marekebisho, au kataa bei usizozitaka.',
      'These are labour-only prices for work. Materials are quoted separately by suppliers.': 'Hizi ni bei za kazi pekee. Vifaa hutolewa bei tofauti na wasambazaji.',
      'This labour quote is accepted for the project.': 'Bei hii ya kazi imekubaliwa kwa mradi.',
      'Reject quote': 'Kataa bei',
      'Request revision': 'Omba marekebisho',
      '✓ Accepted': '✓ Imekubaliwa',
      'Accepted': 'Imekubaliwa',
      'Superseded': 'Imebadilishwa',
      'Revision requested': 'Marekebisho yameombwa',
      'Labour quote (work only)': 'Bei ya kazi (kazi pekee)',
      'Labour total': 'Jumla ya kazi',
      'Send labour quote': 'Tuma bei ya kazi',
      'Note for the client': 'Maelezo kwa mteja',
      'Describe what this labour price includes (at least 12 characters)': 'Eleza bei hii ya kazi inajumuisha nini (angalau herufi 12)',
      'Price the labour and work stages only. Materials stay on supplier quotes. Sending a new quote supersedes your older open drafts.': 'Weka bei ya kazi na hatua za kazi pekee. Vifaa vinabaki kwenye bei za wasambazaji. Kutuma bei mpya kunabadilisha rasimu zako za awali.',
      'Each work item needs at least 8 characters so the client can review the scope.': 'Kila kipengele cha kazi kinahitaji angalau herufi 8 ili mteja aone wigo.',
      'Add a short note (at least 12 characters) explaining what this labour quote covers.': 'Ongeza maelezo mafupi (angalau herufi 12) yanayoeleza bei hii ya kazi inajumuisha nini.',
      'Accept this labour quote for the project?': 'Unakubali bei hii ya kazi kwa mradi?',
      'Yes, accept quote': 'Ndiyo, kubali bei',
      'Cancel': 'Ghairi',
      'Reject this labour quote?': 'Unakataa bei hii ya kazi?',
      'Choose a reason': 'Chagua sababu',
      'Price too high': 'Bei ni ya juu sana',
      'Timeline mismatch': 'Ratiba hailingani',
      'Scope incomplete': 'Wigo haujakamilika',
      'Prefer another professional': 'Napendelea mtaalamu mwingine',
      'Other': 'Nyingine',
      'Choose a reason for rejecting this labour quote.': 'Chagua sababu ya kukataa bei hii ya kazi.',
      'Request a revision': 'Omba marekebisho',
      'Tell the professional what to change': 'Mwambie mtaalamu nini abadilishe',
      'e.g. Reduce labour cost and split foundation into two stages': 'mf. Punguza gharama ya kazi na gawanya msingi katika hatua mbili',
      'Send revision request': 'Tuma ombi la marekebisho',
      'Describe the changes you need.': 'Eleza mabadiliko unayohitaji.',
      'Describe the changes you need in at least 8 characters.': 'Eleza mabadiliko unayohitaji.',
      'Enter a progress note.': 'Weka maelezo ya maendeleo.',
      'What happened on site today': 'Nini kilitokea kwenye eneo leo',
      'Describe the work, delay, delivery, or inspection. Attach files if you need visual proof.': 'Eleza kazi, ucheleweshaji, uwasilishaji, au ukaguzi. Ambatanisha faili ukihitaji uthibitisho wa kuona.',
      'Describe what this labour price includes': 'Eleza bei hii ya kazi inajumuisha nini',
      'Each work item needs a description so the client can review the scope.': 'Kila kipengee cha kazi kinahitaji maelezo ili mteja aweze kukagua wigo.',
      'Add a short note explaining what this labour quote covers.': 'Ongeza maelezo mafupi yanayoeleza bei hii ya kazi inajumuisha nini.',
      'Accept, reject, or request a revision on the labour quote.': 'Kubali, kataa, au omba marekebisho ya bei ya kazi.',
      'You can keep up to 5 active quotes on one project. Older drafts are superseded when you send a new one.': 'Unaweza kuweka hadi bei 5 zinazotumika kwa mradi mmoja. Rasimu za awali hubadilishwa unapotuma mpya.',
      'Delete / clear test quotes': 'Futa / safisha bei za majaribio',
      'Clear all quotes on this project?': 'Unataka kufuta bei zote kwenye mradi huu?',
      'This permanently removes labour quotes, material quotes, and change requests, and clears accepted quote totals. Team assignments stay.': 'Hii inafuta kabisa bei za kazi, bei za vifaa, na maombi ya mabadiliko, na inafuta jumla za bei zilizokubaliwa. Timu inabaki.',
      'This permanently removes labour quotes, material quotes, and change requests, and resets accepted quote totals.': 'Hii inafuta kabisa bei za kazi, bei za vifaa, na maombi ya mabadiliko, na inaseti upya jumla za bei zilizokubaliwa.',
      'Yes, clear quotes': 'Ndiyo, futa bei',
      'Keep quotes': 'Weka bei',
      'Quotes cleared': 'Bei zimefutwa',
      'Test quotes were removed and project quote totals were reset.': 'Bei za majaribio zimeondolewa na jumla za bei za mradi zimesetiwa upya.',
      'There are no quotes or change requests to clear on this project.': 'Hakuna bei au maombi ya mabadiliko ya kufuta kwenye mradi huu.',
      'Quotes on this project could not be cleared.': 'Bei kwenye mradi huu hazikuweza kufutwa.',

      'Add 1 to 30 quote lines. Each work item needs at least 8 characters and a positive whole amount in Kenyan shillings.': 'Ongeza mistari 1 hadi 30 ya bei. Kila kipengele cha kazi kinahitaji angalau herufi 8 na kiasi chanya cha shilingi za Kenya.',

      'Accept or reject the labour quote.': 'Kubali au kataa bei ya kazi.',
      'That quote can no longer be answered.': 'Bei hiyo haiwezi kujibiwa tena.',
      'Assigned provider': 'Mtoa huduma aliyepangiwa',
      "Accept this professional's quote": 'Kubali bei ya mtaalamu huyu',
      'Materials received': 'Vifaa vimepokelewa',
      'Report a delivery problem': 'Ripoti tatizo la usafirishaji',
      'What was missing or damaged?': 'Nini kilikosekana au kuharibika?',
      'Describe the delivery problem': 'Eleza tatizo la usafirishaji',
      'Report problem': 'Ripoti tatizo',
      'Site progress': 'Maendeleo ya eneo la kazi',
      'What happened on site today': 'Nini kilitokea leo kwenye eneo la kazi',
      'Add progress note': 'Ongeza maelezo ya maendeleo',
      'Record what happened on site. Attach photos, videos, or PDFs when you need visual proof.': 'Rekodi yaliyotokea kwenye eneo la kazi. Ambatanisha picha, video, au PDF unapohitaji uthibitisho wa kuona.',
      'All notes': 'Maelezo yote',
      'General update': 'Sasisho la kawaida',
      'Milestone update': 'Sasisho la hatua',
      'Weather delay': 'Kucheleweshwa na hali ya hewa',
      'Material delivery': 'Uwasilishaji wa vifaa',
      'Inspection': 'Ukaguzi',
      'Show archived': 'Onyesha yaliyohifadhiwa',
      'Hide archived': 'Ficha yaliyohifadhiwa',
      'No notes match this filter.': 'Hakuna maelezo yanayolingana na kichujio hiki.',
      'No site notes yet. Add the first update below.': 'Bado hakuna maelezo ya eneo. Ongeza sasisho la kwanza hapa chini.',
      'Archived': 'Imehifadhiwa',
      'Edit note': 'Hariri maelezo',
      'Save changes': 'Hifadhi mabadiliko',
      'Category': 'Kategoria',
      'Site update': 'Sasisho la eneo',
      'Tag the update so the timeline can be filtered later.': 'Weka lebo ya sasisho ili ratiba iweze kuchujwa baadaye.',
      'What happened on site today, in a short sentence': 'Nini kilitokea kwenye eneo leo, kwa sentensi fupi',
      'Attach photo, video, or PDF': 'Ambatanisha picha, video, au PDF',
      'Archive this site note?': 'Hifadhi maelezo haya ya eneo?',
      'Archived notes stay on the project but are hidden from the main timeline.': 'Maelezo yaliyohifadhiwa yanabaki kwenye mradi lakini yamefichwa kutoka ratiba kuu.',
      'Yes, archive': 'Ndiyo, hifadhi',
      'Keep visible': 'Acha yaonekane',
      'Restore': 'Rejesha',
      'Delete this site note?': 'Futa maelezo haya ya eneo?',
      'This permanently removes the note and any attached files.': 'Hii inafuta kabisa maelezo na faili zozote zilizoambatanishwa.',
      'Yes, delete note': 'Ndiyo, futa maelezo',
      'Keep note': 'Weka maelezo',
      'Use clearer words that describe the site update, not a random keyboard mash.': 'Tumia maneno wazi yanayoeleza sasisho la eneo, si vibonyezo vya nasibu.',
      'Write a short sentence about the site update, for example what changed and where.': 'Andika sentensi fupi kuhusu sasisho la eneo, kwa mfano nini kilibadilika na wapi.',
      'Send an itemized labour quote': 'Tuma bei ya kazi kwa kila kipengee',
      'What this price includes': 'Bei hii inajumuisha nini',
      'Send quote': 'Tuma bei',
      'Extra work': 'Kazi ya ziada',
      'Extra KES': 'KES ya ziada',
      'Why the work changed': 'Kwa nini kazi ilibadilika',
      'Propose a change': 'Pendekeza mabadiliko',
      'Send a material price quote': 'Tuma bei ya vifaa',
      'Build a material quote': 'Tengeneza bei ya vifaa',
      'Material quote builder': 'Kijenzi cha bei ya vifaa',
      'Clients compare the total delivered cost (goods + delivery + offloading), not unit price alone.': 'Wateja hulinganisha gharama kamili ya kufikishwa (bidhaa + usafirishaji + kushusha), si bei ya kipimo pekee.',
      'Products': 'Bidhaa',
      'Example: Cement 42.5N · 100 bags · Ksh 750 each · In stock': 'Mfano: Saruji 42.5N · magunia 100 · Ksh 750 kila · Ipo dukani',
      'Delivery and costs': 'Usafirishaji na gharama',
      'Estimated delivery (days)': 'Makadirio ya usafirishaji (siku)',
      'Delivery cost (KES)': 'Gharama ya usafirishaji (KES)',
      'Transport to site. Use 0 if the client collects.': 'Usafirishaji hadi eneo. Tumia 0 ikiwa mteja anachukua.',
      'Offloading cost (KES)': 'Gharama ya kushusha (KES)',
      'Labour to unload. Use 0 if included in delivery or not needed.': 'Kazi ya kushusha. Tumia 0 ikiwa imejumuishwa au haihitajiki.',
      'Validity and payment': 'Uhalali na malipo',
      'Quote valid for (days)': 'Bei ni halali kwa (siku)',
      'Payment terms': 'Masharti ya malipo',
      'Choose payment terms': 'Chagua masharti ya malipo',
      'Pay on delivery': 'Lipa wakati wa kuwasilisha',
      '50% deposit, balance on delivery': 'Deposit 50%, salio wakati wa kuwasilisha',
      'Full payment before dispatch': 'Malipo kamili kabla ya kutuma',
      '7 days after delivery': 'Siku 7 baada ya kuwasilisha',
      'Other — see notes': 'Nyingine — angalia maelezo',
      'Notes (optional)': 'Maelezo (si lazima)',
      'Packaging, brand alternatives, or other terms': 'Ufungashaji, chapa mbadala, au masharti mengine',
      'Total delivered cost': 'Gharama kamili ya kufikishwa',
      'Total delivered': 'Jumla ya kufikishwa',
      'Goods': 'Bidhaa',
      'Delivery': 'Usafirishaji',
      'Offloading': 'Kushusha',
      'Lowest total delivered cost': 'Gharama ndogo zaidi ya kufikishwa',
      'Delivered cost breakdown': 'Mgawanyo wa gharama ya kufikishwa',
      'Compare by total delivered cost (goods + delivery + offloading). Lowest total is listed first. Count goods on site before you pay.': 'Linganisha kwa gharama kamili ya kufikishwa (bidhaa + usafirishaji + kushusha). Jumla ndogo inaonyeshwa kwanza. Hesabu bidhaa ukiwa eneo kabla ya kulipa.',
      'Quote this list. Use day as the unit when the line is hired equipment.': 'Toa bei ya orodha hii. Tumia siku kama kipimo mstari ukiwa mashine iliyokodishwa.',
      'Delivery days': 'Siku za usafirishaji',
      'Brand, size, or what is included': 'Chapa, ukubwa, au kinachojumuishwa',
      'Send material quote': 'Tuma bei ya vifaa',
      'Where is the delivery now?': 'Usafirishaji uko wapi sasa?',
      'Delivery location': 'Mahali pa usafirishaji',
      'Unit KES': 'KES ya kipimo',
      'Project offers': 'Ofa za mradi',
      'Material quotes': 'Bei za vifaa',
      'Open offers': 'Ofa wazi',
      'Quotes sent': 'Bei zilizotumwa',
      'Unread messages': 'Ujumbe ambao haujasomwa',
      'Business profile': 'Wasifu wa biashara',
      'Trading license': 'Leseni ya biashara',
      'Delivery terms': 'Masharti ya usafirishaji',
      'Delivery coverage': 'Eneo la usafirishaji',
      'Typical lead time (days)': 'Muda wa kawaida wa kuandaa (siku)',
      'Minimum order or packaging notes': 'Kiasi cha chini au maelezo ya ufungashaji',
      'Counties or towns you deliver to': 'Kaunti au miji unayosafirishia',
      'For example: minimum 5 tonnes, sold per bag': 'Kwa mfano: angalau tani 5, inauzwa kwa gunia',
      'Phone (Kenya: use +254…)': 'Simu (Kenya: tumia +254…)',
      'Use the international country code for Kenya (+254), not +255. SMS and WhatsApp need this format.': 'Tumia namba ya nchi ya Kenya (+254), si +255. SMS na WhatsApp zinahitaji muundo huu.',
      'Add each product with specification, quantity, unit, unit price, and stock status. Delivery and offloading are separate.': 'Ongeza kila bidhaa na vipimo, idadi, kipimo, bei ya kipimo, na hali ya stock. Usafirishaji na kushusha ni tofauti.',
      'Product': 'Bidhaa',
      'Specification / brand / size': 'Vipimo / chapa / ukubwa',
      'Unit (bag, tonne, piece)': 'Kipimo (gunia, tani, kipande)',
      'Unit price KES': 'Bei ya kipimo KES',
      'Stock availability': 'Upatikanaji wa stock',
      'In stock': 'Ipo dukani',
      'Limited stock': 'Stock chache',
      'Out of stock': 'Imeisha dukani',
      'Delivery lead time (days)': 'Muda wa kuandaa usafirishaji (siku)',
      'Delivery and offloading KES (0 if client collects)': 'Usafirishaji na kushusha KES (0 ikiwa mteja anachukua)',
      'Extra delivery terms or packaging notes': 'Masharti ya ziada ya usafirishaji au ufungashaji',
      'Offer pending': 'Ofa inasubiri',
      'Offer accepted': 'Ofa imekubaliwa',
      'Offer declined': 'Ofa imekataliwa',
      'Accept project offer': 'Kubali ofa ya mradi',
      'Decline project offer': 'Kataa ofa ya mradi',
      'View offer details': 'Angalia maelezo ya ofa',
      'Material quote: Not sent yet': 'Bei ya vifaa: Bado haijatumwa',
      'Quote sent': 'Bei imetumwa',
      'Stock check requested': 'Uthibitisho wa stock umeombwa',
      'Quote accepted': 'Bei imekubaliwa',
      'Marked unavailable': 'Imewekwa kuwa haipatikani',
      'Quote rejected': 'Bei imekataliwa',
      'No material quotes sent yet. Accept a project offer, then send a quote.': 'Bado hakuna bei za vifaa zilizotumwa. Kubali ofa ya mradi, kisha tuma bei.',
      'No project conversations yet.': 'Bado hakuna mazungumzo ya mradi.',
      'Accept or decline this project offer to continue.': 'Kubali au kataa ofa hii ya mradi ili kuendelea.',
      'You declined this project offer.': 'Ulikataa ofa hii ya mradi.',
      'Send a structured material quote with stock status and delivery.': 'Tuma bei ya vifaa yenye hali ya stock na usafirishaji.',
      'Confirm whether the quoted goods are in stock.': 'Thibitisha kama bidhaa zilizotajwa bei zipo dukani.',
      'Update delivery progress for the accepted material quote.': 'Sasisha maendeleo ya usafirishaji kwa bei ya vifaa iliyokubaliwa.',
      'Wait for the client to review your material quote.': 'Subiri mteja akague bei yako ya vifaa.',
      'Projects that chose your business. Accept the offer, then send a material quote.': 'Miradi iliyochagua biashara yako. Kubali ofa, kisha tuma bei ya vifaa.',
      'Quotes you have sent, stock checks, and delivery updates.': 'Bei ulizotuma, ukaguzi wa stock, na masasisho ya usafirishaji.',
      'Conversations on projects that selected your business.': 'Mazungumzo kwenye miradi iliyochagua biashara yako.',
      'Business details, contact number, and delivery terms.': 'Maelezo ya biashara, namba ya simu, na masharti ya usafirishaji.',
      'Upload your current business trading license only. Other documents are not accepted as a license.': 'Pakia leseni ya biashara ya sasa pekee. Nyaraka nyingine hazikubaliwi kama leseni.',
      'This file was reviewed as your trading license.': 'Faili hii ilikaguliwa kama leseni yako ya biashara.',
      'Your supplier business and trading license are verified.': 'Biashara yako ya usambazaji na leseni ya biashara zimeidhinishwa.',
      'Your supplier profile is not verified yet. Upload a trading license for admin review.': 'Wasifu wako wa msambazaji bado haujathibitishwa. Pakia leseni ya biashara kwa ukaguzi wa msimamizi.',
      'Business profile saved': 'Wasifu wa biashara umehifadhiwa',
      'Trading license uploaded': 'Leseni ya biashara imepakiwa',
      'Trading license approved': 'Leseni ya biashara imeidhinishwa',
      'This project is closed.': 'Mradi huu umefungwa.',
      'Enter a milestone title and a positive whole amount in Kenyan shillings.': 'Weka jina la hatua na kiasi kamili chanya kwa shilingi za Kenya.',
      'A project can have up to 12 milestones.': 'Mradi unaweza kuwa na hatua za malipo hadi 12.',
      'That milestone update is not available.': 'Mabadiliko hayo ya hatua hayapatikani.',
      'Wait until the professional marks this stage ready. Do not pay it before then.': 'Subiri mtaalamu aweke hatua hii kuwa tayari. Usilipe kabla ya hapo.',
      'Enter the M-Pesa or payment reference, 6 to 32 letters or numbers, before releasing this stage.': 'Weka rejea ya M-Pesa au malipo, herufi au namba 6 hadi 32, kabla ya kutoa hatua hii.',
      'Add 1 to 30 quote lines, each with a description and a positive whole amount in Kenyan shillings.': 'Ongeza mistari 1 hadi 30 ya bei, kila moja ikiwa na maelezo na kiasi kamili chanya kwa shilingi za Kenya.',
      'You can keep up to 5 quotes on one project. The client can compare the ones already sent.': 'Unaweza kuweka bei hadi 5 kwenye mradi mmoja. Mteja anaweza kulinganisha zilizotumwa tayari.',
      'Accept the project before sending an itemized quote.': 'Kubali mradi kabla ya kutuma bei ya kila kipengee.',
      'That quote can no longer be accepted.': 'Bei hiyo haiwezi kukubaliwa tena.',
      'Add each material with a quantity and unit price in Kenyan shillings, plus delivery time in days.': 'Ongeza kila kifaa na idadi na bei ya kipimo kwa shilingi za Kenya, pamoja na muda wa usafirishaji kwa siku.',
      'You can keep up to 5 material quotes on one project.': 'Unaweza kuweka bei za vifaa hadi 5 kwenye mradi mmoja.',
      'Accept the supply request before sending a material quote.': 'Kubali ombi la vifaa kabla ya kutuma bei ya vifaa.',
      'That material quote can no longer be accepted.': 'Bei hiyo ya vifaa haiwezi kukubaliwa tena.',
      'Update delivery in order: preparing, dispatched, then delivered.': 'Sasisha usafirishaji kwa mpangilio: inaandaliwa, imetumwa, kisha imefika.',
      'Choose a quick repair or a protected build.': 'Chagua matengenezo ya haraka au mradi unaolindwa.',
      'That payment is not waiting for your confirmation.': 'Malipo hayo hayasubiri uthibitisho wako.',
      'Describe the extra work, why it changed, and the extra amount in Kenyan shillings.': 'Eleza kazi ya ziada, kwa nini ilibadilika, na kiasi cha ziada kwa shilingi za Kenya.',
      'The client still has change requests to answer.': 'Mteja bado ana maombi ya mabadiliko ya kujibu.',
      'Accept the project before proposing a change.': 'Kubali mradi kabla ya kupendekeza mabadiliko.',
      'Accept or reject the change.': 'Kubali au kataa mabadiliko.',
      'That change can no longer be answered.': 'Mabadiliko hayo hayawezi kujibiwa tena.',
      'Confirm the delivery or report a problem.': 'Thibitisha usafirishaji au ripoti tatizo.',
      'Confirm receipt after the supplier marks the order delivered.': 'Thibitisha kupokea baada ya msambazaji kuweka oda kuwa imefika.',
      'That stage is not reserved yet, so it cannot be marked ready for payment.': 'Hatua hiyo bado haijahifadhiwa, kwa hiyo haiwezi kuwekwa kuwa tayari kwa malipo.',
      'Add 1 to 40 materials or hired machines, each with an item, quantity, and unit.': 'Ongeza vifaa au mashine zilizokodishwa, kuanzia 1 hadi 40, kila kimoja kikiwa na kipengee, idadi, na kipimo.',
      'Each line needs an item, a unit such as bag or day, and a quantity.': 'Kila mstari unahitaji kipengee, kipimo kama gunia au siku, na idadi.',
      'Add a progress note of up to 500 characters.': 'Ongeza maelezo ya maendeleo hadi herufi 500.',
      'Enter a progress note.': 'Weka maelezo ya maendeleo.',
      'The supplier has already been asked to confirm stock. Wait for that answer.': 'Msambazaji amekwisha ombwa athibitishe bidhaa dukani. Subiri jibu hilo.',
      'Method not allowed.': 'Njia hii hairuhusiwi.',
      'Invalid URL path.': 'Njia ya anwani si sahihi.',
      'Not found.': 'Haipatikani.',
      'Request URL is too long.': 'Anwani ya ombi ni ndefu sana.',
      'Cross-origin requests are not allowed.': 'Maombi kutoka tovuti nyingine hayaruhusiwi.',
      'Invalid request URL.': 'Anwani ya ombi si sahihi.',
      'Provide a contact name, business name, valid email, a strong password (8–128 characters with uppercase and lowercase letters and a number, plus a symbol or at least 12 characters), phone, business type, description, and valid work location.': 'Weka jina la mawasiliano, jina la biashara, barua pepe sahihi, nenosiri imara (herufi 8–128 zenye herufi kubwa na ndogo na namba, pamoja na alama au angalau herufi 12), simu, aina ya biashara, maelezo, na eneo sahihi la kazi.',
      'Enter your name, a valid email, a strong password (8–128 characters with uppercase and lowercase letters and a number, plus a symbol or at least 12 characters), one listed profession, and a valid county, sub-county, and ward.': 'Weka jina lako, barua pepe sahihi, nenosiri imara (herufi 8–128 zenye herufi kubwa na ndogo na namba, pamoja na alama au angalau herufi 12), taaluma moja iliyoorodheshwa, na kaunti, kaunti ndogo, na wadi sahihi.',
      'Approved feedback media not found.': 'Picha au video za maoni zilizoidhinishwa hazikupatikana.',
      'Provide valid profile details, 0 to 60 years of experience, active/verified status, and county, sub-county, and ward.': 'Weka maelezo sahihi ya wasifu, uzoefu wa miaka 0 hadi 60, hali ya kuwa hai na kuthibitishwa, na kaunti, kaunti ndogo, na wadi.',
      'Professional not found.': 'Mtaalamu hakupatikana.',
      'Approve a professional verification document before verifying this profile.': 'Idhinisha hati ya uthibitisho ya mtaalamu kabla ya kuthibitisha wasifu huu.',
      'Provide valid supplier details, account access, verification status, and work location.': 'Weka maelezo sahihi ya msambazaji, ufikiaji wa akaunti, hali ya uthibitisho, na eneo la kazi.',
      'Supplier not found.': 'Msambazaji hakupatikana.',
      'Approve the supplier trading license before verifying this supplier.': 'Idhinisha leseni ya biashara ya msambazaji kabla ya kumthibitisha.',
      'Verification document not found.': 'Hati ya uthibitisho haikupatikana.',
      'Choose pending, approved, or rejected.': 'Chagua inasubiri, imeidhinishwa, au imekataliwa.',
      'Provide an active status.': 'Weka hali ya kuwa hai.',
      'Non-administrator account not found.': 'Akaunti isiyo ya msimamizi haikupatikana.',
      'Client, professional, or supplier account not found.': 'Akaunti ya mteja, mtaalamu, au msambazaji haikupatikana.',
      'Feedback media not found.': 'Picha au video za maoni hazikupatikana.',
      'Choose whether to publish this client feedback.': 'Chagua kama maoni haya ya mteja yachapishwe.',
      'Client feedback not found.': 'Maoni ya mteja hayakupatikana.',
      'Feedback can only be published for a completed project.': 'Maoni yanaweza kuchapishwa tu kwa mradi uliokamilika.',
      'Select a professional and provide a comment with a rating from 1 to 5.': 'Chagua mtaalamu na uweke maoni pamoja na alama ya 1 hadi 5.',
      'Rating not found.': 'Alama haikupatikana.',
      'Choose a valid project status and professional assignment list.': 'Chagua hali sahihi ya mradi na orodha ya wataalamu waliopangiwa.',
      'Database backup not found.': 'Nakala ya hifadhidata haikupatikana.',
      'API endpoint not found.': 'Sehemu ya API haikupatikana.',
      'Trust and safety': 'Uaminifu na usalama',
      'Help': 'Msaada',
      'For professionals': 'Kwa wataalamu',
      'For suppliers': 'Kwa wasambazaji',
      'Find trusted construction professionals before you build.': 'Pata wataalamu wa ujenzi wanaoaminika kabla ya kuanza kujenga.',
      'Describe your project, choose your ward, and connect with verified local professionals and suppliers.': 'Eleza mradi wako, chagua wadi yako, na unganisha na wataalamu na wasambazaji wa karibu waliothibitishwa.',
      'Choose your location down to the ward. JengaLink matches your project with suitable verified professionals nearby, depending on provider availability.': 'Chagua eneo lako hadi wadi. JengaLink inalinganisha mradi wako na wataalamu waliothibitishwa walio karibu, kulingana na upatikanaji wa watoa huduma.',
      'Illustrative project preview': 'Mfano wa kuonyesha mradi',
      'Example of a matched team.': 'Mfano wa timu iliyolinganishwa.',
      'Example of how matched professionals may appear. Actual recommendations depend on your project location, trade requirements, verification status, and provider availability.': 'Mfano wa jinsi wataalamu waliolinganishwa wanavyoweza kuonekana. Mapendekezo halisi yanategemea eneo la mradi, taaluma unazohitaji, hali ya uthibitisho, na upatikanaji wa watoa huduma.',
      'Example only': 'Mfano tu',
      'Pay a recorded stage after inspection': 'Lipa hatua iliyorekodiwa baada ya ukaguzi',
      'On a project that uses stage records, a stage stays unpaid until the professional marks it ready, you accept a written labour quote, and you confirm that you inspected it. You then pay the professional directly. A quick repair can use a simpler process.': 'Kwenye mradi unaotumia kumbukumbu za hatua, hatua inabaki bila kulipwa hadi mtaalamu aiweke kuwa tayari, ukubali bei ya kazi iliyoandikwa, na uthibitishe kuwa umekagua. Kisha unamlipa mtaalamu moja kwa moja. Matengenezo ya haraka yanaweza kutumia mchakato rahisi zaidi.',
      'Confirm stock before you accept a quote': 'Thibitisha bidhaa dukani kabla ya kukubali bei',
      'A materials quote on JengaLink includes delivery and offloading, even when that cost is zero because you will collect the goods. The quote cannot be accepted until the supplier confirms the goods are still in stock. Count the items before you pay the supplier. JengaLink does not take that payment.': 'Bei ya vifaa kwenye JengaLink inajumuisha usafirishaji na upakuaji, hata kama gharama hiyo ni sifuri kwa sababu utachukua vifaa mwenyewe. Bei haiwezi kukubaliwa hadi msambazaji athibitishe kuwa bidhaa bado zipo dukani. Hesabu vipengee kabla ya kumlipa msambazaji. JengaLink haichukui malipo hayo.',
      'Sample of available trade categories': 'Mfano wa aina za taaluma zinazopatikana',
      'No payment before inspection': 'Hakuna malipo kabla ya ukaguzi',
      'This check applies to projects that use stage records. A quick repair can use a simpler process.': 'Ukaguzi huu ni kwa miradi inayotumia kumbukumbu za hatua. Matengenezo ya haraka yanaweza kutumia mchakato rahisi zaidi.',
      'Project match': 'Ulinganishaji wa mradi',
      'A team matched to the ward.': 'Timu iliyolinganishwa na wadi.',
      'This is an example of how a project looks after nearby professionals are matched.': 'Huu ni mfano wa jinsi mradi unavyoonekana baada ya wataalamu wa karibu kulinganishwa.',
      'Example of a matched project': 'Mfano wa mradi uliolinganishwa',
      'Four steps': 'Hatua nne',
      'How JengaLink works.': 'Jinsi JengaLink inavyofanya kazi.',
      'Describe your project.': 'Eleza mradi wako.',
      'Share the job, the ward, and the trades you need.': 'Shiriki kazi, wadi, na taaluma unazohitaji.',
      'Review matched professionals.': 'Kagua wataalamu waliolinganishwa.',
      'Compare verified professionals and choose your team.': 'Linganisha wataalamu waliothibitishwa na uchague timu yako.',
      'Compare labour and material quotes.': 'Linganisha bei za kazi na vifaa.',
      'Ask suppliers for written prices, or continue without materials.': 'Waombe wasambazaji bei zilizoandikwa, au uendelee bila vifaa.',
      'Track work and payments.': 'Fuatilia kazi na malipo.',
      'Approve a stage when you are ready, and keep a record of what you paid.': 'Idhinisha hatua ukiwa tayari, na uhifadhi kumbukumbu ya ulicholipa.',
      'Read the full process': 'Soma mchakato wote',
      'Why trust JengaLink?': 'Kwa nini uamini JengaLink?',
      'Verified means the submitted credential or trading licence was reviewed. It is not a guarantee of workmanship, price, or reliability.': 'Kuthibitishwa kunamaanisha kuwa cheti au leseni ya biashara iliyowasilishwa ilikaguliwa. Si dhamana ya ubora wa kazi, bei, au kuaminika.',
      'Reviewed credentials and licences': 'Vyeti na leseni vilivyokaguliwa',
      'Professional credentials and supplier trading licences are reviewed before a listing is recommended.': 'Vyeti vya wataalamu na leseni za biashara za wasambazaji hukaguliwa kabla ya huduma kupendekezwa.',
      'Written quotes you can compare': 'Bei zilizoandikwa unazoweza kulinganisha',
      'Labour quotes and material quotes are written down, including delivery and offloading, so you can compare them before you commit.': 'Bei za kazi na bei za vifaa huandikwa, pamoja na usafirishaji na upakuaji, ili uzilinganishe kabla ya kukubali.',
      'A record of each stage you approve': 'Kumbukumbu ya kila hatua unayoidhinisha',
      'On a build with stage records, you pay the professional directly after you approve the stage. JengaLink stores the approval and the M-Pesa reference. JengaLink does not hold the money and does not charge a fee.': 'Kwenye mradi wenye kumbukumbu za hatua, unamlipa mtaalamu moja kwa moja baada ya kuidhinisha hatua. JengaLink huhifadhi idhini na rejea ya M-Pesa. JengaLink haishiki pesa na haikatishi ada.',
      'Read the trust and safety rules': 'Soma kanuni za uaminifu na usalama',
      'One marketplace, three paths': 'Soko moja, njia tatu',
      'Clients, professionals, and suppliers each have a clear next step.': 'Wateja, wataalamu, na wasambazaji kila mmoja ana hatua inayofuata iliyo wazi.',
      'Share the job and compare written quotes before you choose.': 'Shiriki kazi na ulinganishe bei zilizoandikwa kabla ya kuchagua.',
      'See trade and credential requirements': 'Angalia taaluma na mahitaji ya vyeti',
      'See supply and delivery requirements': 'Angalia mahitaji ya vifaa na usafirishaji',
      'See the trades and the credential requirements.': 'Angalia taaluma na mahitaji ya vyeti.',
      'See the supply categories and the delivery requirements.': 'Angalia aina za vifaa na mahitaji ya usafirishaji.',
      'Register your category and trading licence, then accept supply requests from clients.': 'Sajili aina ya vifaa na leseni yako, kisha kubali maombi ya vifaa kutoka kwa wateja.',
      'See all 12 trades.': 'Angalia taaluma zote 12.',
      'See all 11 supply categories.': 'Angalia aina zote 11 za vifaa.',
      'Build with confidence': 'Jenga kwa uhakika',
      'Three checks before money changes hands. The full rules are on the trust and safety page.': 'Ukaguzi tatu kabla ya pesa kubadilishana. Kanuni kamili ziko kwenye ukurasa wa uaminifu na usalama.',
      'On a build with stage records, a stage stays unpaid until the professional marks it ready, you accept a written labour quote, and you confirm that you inspected it. You then pay the professional directly.': 'Kwenye mradi wenye kumbukumbu za hatua, hatua inabaki bila kulipwa hadi mtaalamu aiweke kuwa tayari, ukubali bei ya kazi iliyoandikwa, na uthibitishe kuwa umekagua. Kisha unamlipa mtaalamu moja kwa moja.',
      'The supplier confirms the goods are still in stock. Pay only after you count the delivery at the site.': 'Msambazaji anathibitisha kuwa bidhaa bado zipo dukani. Lipa tu baada ya kuhesabu mzigo kwenye eneo la kazi.',
      'Check the NCA number and the county approval yourself. JengaLink does not issue licences or submit permit applications.': 'Kagua namba ya NCA na idhini ya kaunti mwenyewe. JengaLink haitoi leseni wala haiwasilishi maombi ya vibali.',
      'Check the register yourself': 'Kagua daftari mwenyewe',
      'Read the full rules': 'Soma kanuni kamili',
      'Popular construction roles': 'Taaluma maarufu za ujenzi',
      'A sample of the trades on JengaLink.': 'Mfano wa taaluma zilizopo JengaLink.',
      'See all 12 trades': 'Angalia taaluma zote 12',
      'See all 11 supply categories': 'Angalia aina zote 11 za vifaa',
      'Common questions': 'Maswali ya kawaida',
      'Four answers to start with.': 'Majibu manne ya kuanzia.',
      'See all questions': 'Angalia maswali yote',
      'Find the right team with JengaLink.': 'Pata timu sahihi na JengaLink.',
      'How JengaLink works | JengaLink': 'Jinsi JengaLink inavyofanya kazi | JengaLink',
      'Trust and safety | JengaLink': 'Uaminifu na usalama | JengaLink',
      'For professionals | JengaLink': 'Kwa wataalamu | JengaLink',
      'For suppliers | JengaLink': 'Kwa wasambazaji | JengaLink',
      'Help | JengaLink': 'Msaada | JengaLink',
      'From the brief to the payment record.': 'Kuanzia maelezo hadi kumbukumbu ya malipo.',
      'These are the same four steps, with the detail behind each one.': 'Hizi ndizo hatua nne zile zile, pamoja na maelezo ya kila moja.',
      'What JengaLink checks, what it records, and what it does not do.': 'JengaLink hukagua nini, huhifadhi nini, na haifanyi nini.',
      'JengaLink does not hold your money. The record shows what you approved and the payment reference you entered. It is not a guarantee that the work will be done, and JengaLink cannot recover money already paid.': 'JengaLink haishiki pesa yako. Kumbukumbu inaonyesha ulichoidhinisha na rejea ya malipo uliyoweka. Si dhamana kuwa kazi itafanywa, na JengaLink haiwezi kurejesha pesa ambayo tayari imelipwa.',
      'Stage records, not money held by JengaLink': 'Kumbukumbu za hatua, si pesa inayoshikiliwa na JengaLink',
      'Delivery, stock, and counting the goods': 'Usafirishaji, bidhaa dukani, na kuhesabu mzigo',
      'NCA numbers and county approvals': 'Namba za NCA na idhini za kaunti',
      'NCA registration depends on the role and the work. Confirm the current requirement on the National Construction Authority register before you rely on a number. County building approval is issued by the county, not by JengaLink.': 'Usajili wa NCA unategemea taaluma na kazi. Thibitisha sharti la sasa kwenye daftari la National Construction Authority kabla ya kutegemea namba. Idhini ya ujenzi ya kaunti hutolewa na kaunti, si na JengaLink.',
      'List a trade, submit a credential, and respond to projects clients assign to you.': 'Orodhesha taaluma, wasilisha cheti, na ujibu miradi wateja wanayokupangia.',
      'A listing is recommended only after the credential is reviewed.': 'Huduma inapendekezwa tu baada ya cheti kukaguliwa.',
      'A listing is recommended only after the credential is reviewed. Verified means the submitted credential or trading licence was reviewed. It is not a guarantee of workmanship, price, or reliability.': 'Huduma inapendekezwa tu baada ya cheti kukaguliwa. Kuthibitishwa kunamaanisha kuwa cheti au leseni ya biashara iliyowasilishwa ilikaguliwa. Si dhamana ya ubora wa kazi, bei, au kuaminika.',
      'The 12 trades': 'Taaluma 12',
      'Register a supply category, submit a trading licence, and send written quotes to active sites.': 'Sajili aina ya vifaa, wasilisha leseni ya biashara, na tuma bei zilizoandikwa kwenye maeneo ya ujenzi yanayoendelea.',
      'A supplier is recommended only after the trading licence is reviewed.': 'Msambazaji anapendekezwa tu baada ya leseni ya biashara kukaguliwa.',
      'A supplier is recommended only after the trading licence is reviewed. Verified means the submitted credential or trading licence was reviewed. It is not a guarantee of workmanship, price, or reliability.': 'Msambazaji anapendekezwa tu baada ya leseni ya biashara kukaguliwa. Kuthibitishwa kunamaanisha kuwa cheti au leseni ya biashara iliyowasilishwa ilikaguliwa. Si dhamana ya ubora wa kazi, bei, au kuaminika.',
      'The 11 supply categories': 'Aina 11 za vifaa',
      'Quotes, stock, and delivery': 'Bei, bidhaa dukani, na usafirishaji',
      'Answers about projects, matching, suppliers, payments, reviews, verification, and using JengaLink on a phone.': 'Majibu kuhusu miradi, ulinganishaji, wasambazaji, malipo, maoni, uthibitisho, na kutumia JengaLink kwenye simu.',
      'Project requests': 'Maombi ya miradi',
      'Matching': 'Ulinganishaji',
      'Payments': 'Malipo',
      'Reviews': 'Maoni',
      'Verification and permits': 'Uthibitisho na vibali',
      'Phone': 'Simu',
      'Forbidden.': 'Hauruhusiwi.',
      'This project is no longer accepting professional responses.': 'Mradi huu haukubali tena majibu ya wataalamu.',
      'This project is no longer accepting supplier responses.': 'Mradi huu haukubali tena majibu ya wasambazaji.',
      'Requests can only be edited while they are awaiting review.': 'Maombi yanaweza kuhaririwa tu yanaposubiri ukaguzi.',
      'One or more uploaded photos or videos are invalid or no longer available.': 'Picha au video moja au zaidi si sahihi au hazipatikani tena.',

      // Client workspace shell and Overview
      'Overview': 'Muhtasari',
      'My Team': 'Timu yangu',
      'Quotes': 'Bei',
      'Messages': 'Ujumbe',
      'Site Progress': 'Maendeleo ya eneo la kazi',
      'Project Settings': 'Mipangilio ya mradi',
      'Language': 'Lugha',
      'Refresh': 'Onyesha upya',
      'Switch project': 'Badilisha mradi',
      'See your project status, brief, and what to do next.': 'Angalia hali ya mradi, maelezo yako, na hatua inayofuata.',
      'Your open project at a glance. Switch projects below if you have more than one.': 'Angalia mradi wako kwa ufupi. Badilisha miradi hapa chini ikiwa una zaidi ya moja.',
      'Your projects': 'Miradi yako',
      'Start a project to open your team workspace.': 'Anza mradi ili ufungue eneo lako la kazi la timu.',
      'What to do next': 'Hatua inayofuata',
      'Check responses on My Team, then review Quotes when prices arrive.': 'Angalia majibu kwenye Timu yangu, kisha kagua Bei bei zitakapofika.',
      'Pick professionals and suppliers so they can respond to your project.': 'Chagua wataalamu na wasambazaji ili wajibu mradi wako.',
      'Go to My Team': 'Nenda kwenye Timu yangu',
      'Open My Team': 'Fungua Timu yangu',
      'View quotes': 'Angalia bei',
      'Open messages': 'Fungua ujumbe',
      'Your brief': 'Maelezo yako',
      'Team': 'Timu',
      'not chosen yet': 'bado haijachaguliwa',
      'Team: not chosen yet': 'Timu: bado haijachaguliwa',
      'This request was cancelled': 'Ombi hili limeghairiwa',
      'Start a new project when you are ready.': 'Anza mradi mpya ukiwa tayari.',
      'Project finished': 'Mradi umekamilika',
      'You can still open Messages or leave feedback from My Team.': 'Bado unaweza kufungua Ujumbe au kuacha maoni kutoka Timu yangu.',
      'Edit this request': 'Hariri ombi hili',
      'Edit or cancel this request': 'Hariri au ghairi ombi hili',
      'Cancel this request': 'Ghairi ombi hili',
      'Save changes': 'Hifadhi mabadiliko',
      'Your other projects': 'Miradi yako mingine',
      'All projects': 'Miradi yote',
      'Switch to another project to manage its team, quotes, and payments.': 'Badilisha kwenda mradi mwingine ili usimamie timu yake, bei, na malipo.',
      'Open one to manage its team, quotes, and payments.': 'Fungua moja ili usimamie timu yake, bei, na malipo.',
      'Switch to this project': 'Badilisha kwenda mradi huu',
      'Open now': 'Uko wazi sasa',
      'No projects yet': 'Hakuna miradi bado',
      'One of your projects could not be loaded. Refresh or contact support.': 'Mradi mmoja haukuweza kupakiwa. Onyesha upya au wasiliana na msaada.',
      'Your chosen professionals and suppliers for this project. Check responses and verification status here.': 'Wataalamu na wasambazaji uliowachagua kwa mradi huu. Angalia majibu na hali ya uthibitisho hapa.',
      '+ Add professional or supplier': '+ Ongeza mtaalamu au msambazaji',
      '+ Add to team': '+ Ongeza kwenye timu',
      'Add a professional or supplier': 'Ongeza mtaalamu au msambazaji',
      'Add professional': 'Ongeza mtaalamu',
      'Add supplier': 'Ongeza msambazaji',
      'Manage removals': 'Simamia uondoaji',
      'Remove member': 'Ondoa mwanachama',
      'Remove': 'Ondoa',
      'Are you sure you want to remove this professional?': 'Una uhakika unataka kuondoa mtaalamu huyu?',
      'Are you sure you want to remove this supplier?': 'Una uhakika unataka kuondoa msambazaji huyu?',
      'Remove these professionals from the team?': 'Ondoa wataalamu hawa kutoka timuni?',
      'Remove these suppliers from the team?': 'Ondoa wasambazaji hawa kutoka timuni?',
      'They will be removed from this project when you save.': 'Wataondolewa kwenye mradi huu utakapohifadhi.',
      'Accepted suppliers will lose project access when you save.': 'Wasambazaji waliokubali watapoteza ufikiaji wa mradi utakapohifadhi.',
      'Yes, remove': 'Ndiyo, ondoa',
      'Yes, update suppliers': 'Ndiyo, sasisha wasambazaji',
      'Keep current suppliers': 'Weka wasambazaji wa sasa',
      'Keep on team': 'Weka kwenye timu',
      'Yes, continue': 'Ndiyo, endelea',
      'You will open the supplier list to uncheck this supplier, then save your supplier choices.': 'Utafungua orodha ya wasambazaji ili kuondoa alama kwa msambazaji huyu, kisha uhifadhi chaguo zako.',
      'You will open the professional list to uncheck this person, then save your professional team.': 'Utafungua orodha ya wataalamu ili kuondoa alama kwa mtu huyu, kisha uhifadhi timu yako ya wataalamu.',
      'You are in control': 'Wewe ndiye unaodhibiti',
      'Message your team anytime. Add or remove members as the build progresses.': 'Tuma ujumbe kwa timu yako wakati wowote. Ongeza au ondoa wanachama ujenzi unavyoendelea.',
      'Message your team': 'Tuma ujumbe kwa timu yako',
      'Track payment stages for this project. Pay only after work is ready.': 'Fuatilia hatua za malipo za mradi huu. Lipa baada tu ya kazi kuwa tayari.',
      'Review prices from your team and choose what to accept.': 'Kagua bei kutoka kwa timu yako na uchague ukubali nini.',
      'Compare labour and material prices, then accept the one you want.': 'Linganisha bei za kazi na vifaa, kisha kubali unayotaka.',
      'Notes from you and your team about what is happening on site.': 'Maelezo yako na ya timu yako kuhusu yanayoendelea kwenye eneo la kazi.',
      'Project conversation with your professionals and suppliers.': 'Mazungumzo ya mradi na wataalamu na wasambazaji wako.',
      'Update request details or cancel this project while it is still editable.': 'Sasisha maelezo ya ombi au ghairi mradi huu bado ukiwa unaweza kuhaririwa.',
      'This project': 'Mradi huu',
      'Project guides': 'Mwongozo wa mradi',
      'Team controls': 'Udhibiti wa timu',
      'Project sections': 'Sehemu za mradi',
      'Need help?': 'Unahitaji msaada?',
      'Our support team is here to assist you.': 'Timu yetu ya msaada iko tayari kukusaidia.',
      'Contact support': 'Wasiliana na msaada',
      'Learn more': 'Jifunze zaidi',
      'Verification guide': 'Mwongozo wa uthibitisho',
      'Kenyan construction work may require county approvals and NCA registration. Check credentials before you pay.': 'Kazi ya ujenzi nchini Kenya inaweza kuhitaji idhini za kaunti na usajili wa NCA. Kagua vyeti kabla ya kulipa.',

      // Quotes and payments panel copy
      'Labour': 'Kazi',
      'Materials': 'Vifaa',
      'Compare prices from your professionals. Accept one quote.': 'Linganisha bei kutoka kwa wataalamu wako. Kubali bei moja.',
      'Prices include delivery. Count goods on site before you pay.': 'Bei zinajumuisha usafirishaji. Hesabu bidhaa kwenye eneo la kazi kabla ya kulipa.',
      'Totals include delivery and offloading. Count goods on site before you pay.': 'Jumla zinajumuisha usafirishaji na upakuaji. Hesabu bidhaa kwenye eneo la kazi kabla ya kulipa.',
      'Waiting for labour quotes from your professionals.': 'Inasubiri bei za kazi kutoka kwa wataalamu wako.',
      'Waiting for material quotes from your suppliers.': 'Inasubiri bei za vifaa kutoka kwa wasambazaji wako.',
      'No labour quotes yet. Professionals send them from their project workspace.': 'Hakuna bei za kazi bado. Wataalamu huzituma kutoka eneo lao la kazi la mradi.',
      'No material quotes yet. Suppliers send them from their project workspace.': 'Hakuna bei za vifaa bado. Wasambazaji huzituma kutoka eneo lao la kazi la mradi.',
      'Labour quote': 'Bei ya kazi',
      'Material quote': 'Bei ya vifaa',
      'What is included': 'Kinachojumuishwa',
      'Note from them': 'Maelezo yao',
      'Accept quote': 'Kubali bei',
      'Confirm stock': 'Thibitisha bidhaa dukani',
      'Ask the supplier to confirm these goods are still in stock.': 'Muombe msambazaji athibitishe kuwa bidhaa hizi bado zipo dukani.',
      'Delivery matches': 'Usafirishaji unalingana',
      'You confirmed the delivery matched the quote.': 'Umethibitisha kuwa usafirishaji ulilingana na bei.',
      'This quote is more than 7 days old. Ask for a fresh price before you accept.': 'Bei hii ina zaidi ya siku 7. Omba bei mpya kabla ya kukubali.',
      'Ask for a new quote that includes delivery and offloading (use 0 if you will collect).': 'Omba bei mpya inayojumuisha usafirishaji na upakuaji (weka 0 ukichukua mwenyewe).',
      'Review proposed extras. Accept or reject each one.': 'Kagua kazi za ziada zilizopendekezwa. Kubali au kataa kila moja.',
      'Extra work your professional proposes. Accept or reject each one.': 'Kazi ya ziada mtaalamu wako anayopendekeza. Kubali au kataa kila moja.',
      'No extra work proposed yet.': 'Hakuna kazi ya ziada iliyopendekezwa bado.',
      'No work changes yet.': 'Hakuna mabadiliko ya kazi bado.',
      'Reason': 'Sababu',
      'Accept': 'Kubali',
      'Reject': 'Kataa',
      'New': 'Mpya',
      'Rejected': 'Imekataliwa',
      'Checking stock': 'Inakagua bidhaa dukani',
      'Delete': 'Futa',
      'Location not set': 'Eneo halijawekwa',
      'Delete this quote?': 'Ungependa kufuta bei hii?',
      'It will be removed from this project. The professional or supplier can send a new one later.': 'Itaondolewa kwenye mradi huu. Mtaalamu au msambazaji anaweza kutuma mpya baadaye.',
      'Yes, delete quote': 'Ndiyo, futa bei',
      'Keep quote': 'Weka bei',
      'Payment stages': 'Hatua za malipo',
      'No payment stages yet. Add one below.': 'Hakuna hatua za malipo bado. Ongeza moja hapa chini.',
      'Add a payment stage': 'Ongeza hatua ya malipo',
      'Add stage': 'Ongeza hatua',
      'Stage name': 'Jina la hatua',
      'Amount (KES)': 'Kiasi (KES)',
      'Remove this stage?': 'Ungependa kuondoa hatua hii?',
      'It will be deleted from the payment record. Paid stages cannot be removed.': 'Itafutwa kwenye kumbukumbu ya malipo. Hatua zilizolipwa haziwezi kuondolewa.',
      'Yes, remove': 'Ndiyo, ondoa',
      'Keep stage': 'Weka hatua',
      'Accept a labour quote before paying this stage.': 'Kubali bei ya kazi kabla ya kulipa hatua hii.',
      'Professional marked this stage ready to pay.': 'Mtaalamu ameweka hatua hii kuwa tayari kulipwa.',
      'Professional confirmed receipt.': 'Mtaalamu amethibitisha kupokea.',
      'Project chat': 'Mazungumzo ya mradi',
      'No messages yet. Say hello to start the conversation.': 'Hakuna ujumbe bado. Sema habari ili uanze mazungumzo.',
      'Send': 'Tuma',
      'Message': 'Ujumbe',
      'Type': 'Andika',
      'Saving…': 'Inahifadhi…',
      'WhatsApp': 'WhatsApp',
      'NCA number not entered': 'Namba ya NCA haijawekwa',
      'Registration not provided': 'Usajili haujatolewa',
      'Platform identity verified': 'Utambulisho wa jukwaa umethibitishwa',
      'Professional registration verified': 'Usajili wa kitaalamu umethibitishwa',
      'Verification pending': 'Uthibitisho unasubiri',
      '0 selected': '0 zimechaguliwa',
      'Create a client password with this private project link. Any email can save the project to your account.': 'Unda nenosiri la mteja kwa kiungo hiki cha faragha cha mradi. Barua pepe yoyote inaweza kuhifadhi mradi kwenye akaunti yako.',

      // Professional app shell
      'Home': 'Nyumbani',
      'Projects': 'Miradi',
      'Profile': 'Wasifu',
      'Your menu': 'Menyu yako',
      'Quotes and payments': 'Bei na malipo',
      'My profile': 'Wasifu wangu',
      'Assigned projects': 'Miradi uliyopangiwa',
      'Assigned project': 'Mradi uliopangiwa',
      'Accepted quotes': 'Bei zilizokubaliwa',
      'Accepted quote': 'Bei iliyokubaliwa',
      'Verified docs': 'Nyaraka zilizothibitishwa',
      'Verified doc': 'Nyaraka iliyothibitishwa',
      'Review projects, send labour quotes, and message the client.': 'Kagua miradi, tuma bei za kazi, na tuma ujumbe kwa mteja.',
      'Active': 'Hai',
      'Past': 'Iliyopita',
      'No past projects yet.': 'Hakuna miradi ya zamani bado.',
      'No active project requests have been assigned to you.': 'Hakuna maombi ya miradi yanayoendelea yaliyokupangiwa.',
      'View project details': 'Angalia maelezo ya mradi',
      'Accept or decline this project to continue.': 'Kubali au kataa mradi huu ili uendelee.',
      'You declined this project.': 'Ulikataa mradi huu.',
      'This project is closed.': 'Mradi huu umefungwa.',
      'Send an itemized labour quote to the client.': 'Tuma bei ya kazi kwa kila kipengee kwa mteja.',
      'Track quotes, payments, and messages on this project.': 'Fuatilia bei, malipo, na ujumbe kwenye mradi huu.',
      'Your trade:': 'Taaluma yako:',
      'Client email:': 'Barua pepe ya mteja:',
      'Project conversations with your clients.': 'Mazungumzo ya mradi na wateja wako.',
      'No project conversations yet.': 'Hakuna mazungumzo ya mradi bado.',
      'How clients see you on JengaLink.': 'Jinsi wateja wanavyokuona kwenye JengaLink.',
      'Edit profile': 'Hariri wasifu',
      'Back to profile': 'Rudi kwenye wasifu',
      'Contact details': 'Maelezo ya mawasiliano',
      'About me': 'Kuhusu mimi',
      'No phone on profile': 'Hakuna simu kwenye wasifu',
      'No profile summary yet.': 'Hakuna muhtasari wa wasifu bado.',
      'Registration number not provided': 'Namba ya usajili haijatolewa',
      'Add your NCA number so clients can check your registration before major work.': 'Ongeza namba yako ya NCA ili wateja wakague usajili wako kabla ya kazi kubwa.',
      'Add NCA number': 'Ongeza namba ya NCA',
      'Verification and documents': 'Uthibitisho na nyaraka',
      'Portfolio': 'Kazi za awali',
      'Update your details, photo, and notifications.': 'Sasisha maelezo yako, picha, na arifa.',
      'Upload credentials for administrator review.': 'Pakia vyeti kwa ukaguzi wa msimamizi.',
      'Platform identity verified': 'Utambulisho wa jukwaa umethibitishwa',
      'Professional registration': 'Usajili wa kitaalamu',
      'Credential documents': 'Nyaraka za vyeti',
      'NCA registration': 'Usajili wa NCA',
      'For regulated work in Kenya, clients may check your number on the National Construction Authority register before you start.': 'Kwa kazi inayodhibitiwa nchini Kenya, wateja wanaweza kukagua namba yako kwenye daftari la National Construction Authority kabla ya kuanza.',
      'Open NCA register': 'Fungua daftari la NCA',
      'Upload required documents': 'Pakia nyaraka zinazohitajika',
      'Photos and video of work you have done.': 'Picha na video za kazi ulizofanya.',
      'Your portfolio': 'Kazi zako za awali',
      'Save portfolio': 'Hifadhi kazi za awali',
      'Your profile is verified.': 'Wasifu wako umethibitishwa.',
      'Your profile is not verified yet. Upload documents for admin review.': 'Wasifu wako bado haujathibitishwa. Pakia nyaraka kwa ukaguzi wa msimamizi.',
      'Experience not listed': 'Uzoefu haujaorodheshwa',
      'Pending': 'Inasubiri',
      'Add professional or supplier': 'Ongeza mtaalamu au msambazaji',
      'Architects, engineers, and other construction experts': 'Wasanifu, wahandisi, na wataalamu wengine wa ujenzi',
      'Business registered': 'Biashara imesajiliwa',
      'Delivery and offloading were not included. Ask for a new quote.': 'Usafirishaji na kushusha havikuwekwa. Omba bei mpya.',
      'Delivery cost in Kenyan shillings': 'Gharama ya usafirishaji kwa shilingi za Kenya',
      'Each stage is saved first. Pay only when the work for that stage is ready.': 'Kila hatua huhifadhiwa kwanza. Lipa tu kazi ya hatua hiyo inapokuwa tayari.',
      'Enter delivery days to see an estimated date.': 'Weka siku za usafirishaji ili uone tarehe inayokadiriwa.',
      'Estimated delivery lead time in days': 'Muda unaokadiriwa wa usafirishaji kwa siku',
      'Extra quote notes': 'Maelezo ya ziada ya bei',
      'Labour quotes': 'Bei za kazi',
      'Learn more about trust': 'Jifunze zaidi kuhusu uaminifu',
      'Materials, equipment and other supplies': 'Vifaa, mitambo, na bidhaa nyingine',
      'No active projects right now.': 'Hakuna miradi hai kwa sasa.',
      'No professionals or suppliers on this project yet.': 'Bado hakuna wataalamu wala wasambazaji kwenye mradi huu.',
      'Offloading cost in Kenyan shillings': 'Gharama ya kushusha kwa shilingi za Kenya',
      'Open quotes': 'Bei zilizo wazi',
      'Pay only after you count the goods at the site.': 'Lipa baada tu ya kuhesabu bidhaa kwenye eneo la ujenzi.',
      'Professional sections': 'Sehemu za mtaalamu',
      'Project settings': 'Mipangilio ya mradi',
      'Quote validity in days': 'Uhalali wa bei kwa siku',
      'Site notes': 'Maelezo ya eneo la kazi',
      'Supplier sections': 'Sehemu za msambazaji',
      'Team members': 'Wanakikundi wa timu',
      'Settings': 'Mipangilio',
      'Offers': 'Ofa',
      'Business': 'Biashara',
      'Upload profile photo': 'Pakia picha ya wasifu',
      'Change profile photo': 'Badilisha picha ya wasifu',
      'Add photo': 'Ongeza picha',
      'Change photo': 'Badilisha picha',
      'Add a profile photo': 'Ongeza picha ya wasifu',
      'Photo on file. Tap to upload a new one.': 'Picha iko tayari. Gusa kupakia mpya.',
      'Profile photos must be 5 MB or smaller.': 'Picha za wasifu lazima ziwe 5 MB au chini.',
      'Uploading your photo…': 'Inapakia picha yako…',
      'Profile photo updated.': 'Picha ya wasifu imesasishwa.',
      'Refreshing…': 'Inaonyesha upya…',
      'Workspace updated.': 'Eneo la kazi limesasishwa.',

      // Gaps found in full-project translation audit
      'Back to business': 'Rudi kwenye biashara',
      'Client navigation': 'Urambazaji wa mteja',
      'Professional navigation': 'Urambazaji wa mtaalamu',
      'Supplier navigation': 'Urambazaji wa msambazaji',
      'Project filters': 'Vichujio vya miradi',
      'Compare labour and material quotes by total delivered cost, then choose what to accept.': 'Linganisha bei za kazi na vifaa kwa gharama kamili ya kufikishwa, kisha chagua utakayokubali.',
      'PDF, JPEG, or PNG; maximum 5 MB. Name the file clearly (for example Trading_License.pdf).': 'PDF, JPEG au PNG; hadi MB 5. Ipe faili jina wazi (kwa mfano Trading_License.pdf).',
      'Photos and video of supplies or completed deliveries.': 'Picha na video za vifaa au usafirishaji uliokamilika.',
      'SMS and WhatsApp require an international phone number, such as +254712345678.': 'SMS na WhatsApp zinahitaji namba ya simu ya kimataifa, kama +254712345678.',
      'Trading license file': 'Faili ya leseni ya biashara',
      'Upload a clear photo of the supplier contact or business. JPEG, PNG, or WebP; maximum 5 MB.': 'Pakia picha wazi ya mtu wa mawasiliano au biashara. JPEG, PNG au WebP; hadi MB 5.',
      'ID document': 'Hati ya kitambulisho',
      'Verification document': 'Hati ya uthibitisho',
      'Not paid yet': 'Bado haijalipwa',
      'On hold': 'Imesimamishwa',
      'Write your message…': 'Andika ujumbe wako…',
      'Record payment': 'Rekodi malipo',
      'Record poor work': 'Rekodi kazi mbaya',
      'Save stage': 'Hifadhi hatua',
      'Mark dispute resolved': 'Weka malalamiko kuwa yametatuliwa',
      'Accounts': 'Akaunti',
      'Open offer': 'Ofa iliyo wazi',
      'To': 'Kwa',
      'Message everyone, or pick one professional or supplier for a direct message.': 'Tuma ujumbe kwa wote, au chagua mtaalamu au msambazaji mmoja kwa ujumbe binafsi.',
      'Add your county approval reference before stage payments can continue. JengaLink does not submit the application.': 'Weka rejea ya idhini ya kaunti kabla ya malipo ya hatua kuendelea. JengaLink haiwasilishi maombi.',
      'Attach': 'Ambatisha',
      'Attach a photo or video': 'Ambatisha picha au video',
      'Remove': 'Ondoa',
      'Add an optional caption…': 'Ongeza maelezo ya hiari…',
      'Choose a JPEG, PNG, WebP photo or an MP4 or WebM video.': 'Chagua picha ya JPEG, PNG au WebP, au video ya MP4 au WebM.',
      'Videos must be 50 MB or smaller.': 'Video lazima ziwe MB 50 au chini.',
      'Photos must be 8 MB or smaller.': 'Picha lazima ziwe MB 8 au chini.',
      'Write a message or attach a photo or video.': 'Andika ujumbe au ambatisha picha au video.',
      'Uploading video…': 'Inapakia video…',
      'Uploading photo…': 'Inapakia picha…',
      'Shared video': 'Video iliyoshirikiwa',
      'Shared photo': 'Picha iliyoshirikiwa',
      'Upload a JPEG, PNG, WebP photo or an MP4 or WebM video with a valid filename.': 'Pakia picha ya JPEG, PNG au WebP, au video ya MP4 au WebM yenye jina sahihi la faili.',
      'Enter a caption of up to 2,000 characters.': 'Weka maelezo ya hadi herufi 2,000.',
      'Enter a valid caption of up to 2,000 characters.': 'Weka maelezo sahihi ya hadi herufi 2,000.',
      'Message media not found.': 'Media ya ujumbe haikupatikana.',
      'The uploaded file content does not match its declared photo or video type.': 'Maudhui ya faili hayalingani na aina ya picha au video iliyotajwa.',
      'Unsend': 'Ondoa ujumbe',
      'Unsend this message': 'Ondoa ujumbe huu',
      'Unsend this message for everyone?': 'Ondoa ujumbe huu kwa kila mtu?',
      'Message unsent.': 'Ujumbe umeondolewa.',
      'Message not found.': 'Ujumbe haupatikani.',
      'You can only unsend your own messages.': 'Unaweza kuondoa ujumbe wako tu.',
      'Remove attached file': 'Ondoa faili iliyounganishwa',
      'Message options': 'Chaguo za ujumbe',
      'Copy': 'Nakili',
      'Download': 'Pakua',
      'Edit': 'Hariri',
      'Edit message': 'Hariri ujumbe',
      'Edit caption': 'Hariri maelezo',
      'Edited': 'Imehaririwa',
      'Message copied.': 'Ujumbe umenakiliwa.',
      'Could not copy this message.': 'Imeshindikana kunakili ujumbe huu.',
      'Download started.': 'Upakuaji umeanza.',
      'Could not download this file.': 'Imeshindikana kupakua faili hii.',
      'Download failed.': 'Upakuaji haukufaulu.',
      'Message updated.': 'Ujumbe umesasishwa.',
      'You can only edit your own messages.': 'Unaweza kuhariri ujumbe wako tu.',
      'Enter a message of 1 to 2,000 characters.': 'Weka ujumbe wa herufi 1 hadi 2,000.',
      'Attach photos or videos': 'Ambatisha picha au video',
      'Choose JPEG, PNG, WebP photos or MP4 or WebM videos.': 'Chagua picha za JPEG, PNG au WebP, au video za MP4 au WebM.',
      'You can attach up to 6 photos or videos in one message.': 'Unaweza kuambatisha picha au video hadi 6 katika ujumbe mmoja.',
      'You can only add media to your own messages.': 'Unaweza kuongeza media kwenye ujumbe wako tu.',
      'Media viewer': 'Kiangalia media',
      'Close media viewer': 'Funga kiangalia media',
      'Previous media': 'Media iliyotangulia',
      'Next media': 'Media inayofuata',
      'Open messages': 'Fungua ujumbe',
      'Chat with the client from Messages so it stays separate from your quote.': 'Zungumza na mteja kutoka Ujumbe ili isichanganyike na bei yako.',
      'Product': 'Bidhaa',
      'Specification / brand / size': 'Maelezo / chapa / ukubwa',
      'Unit': 'Kipimo',
      'Qty': 'Idadi',
      'Unit price KES': 'Bei ya kipimo KES',
      'Stock': 'Stock',
      'Remove line': 'Ondoa mstari',
      'Confirm stock': 'Thibitisha stock',
      'The client asked whether these goods are still available before accepting the quote.': 'Mteja ameuliza kama bidhaa hizi bado zipo dukani kabla ya kukubali bei.',
    },
  };

  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  let language = 'en';

  try {
    language = localStorage.getItem('buildlink-language') === 'sw' ? 'sw' : 'en';
  } catch {
    // English remains available if browser storage is disabled.
  }

  function normalize(value) {
    return value.trim().replace(/\s+/g, ' ');
  }

  const projectTypeIds = {
    residential: 'Ujenzi wa makazi',
    commercial: 'Ujenzi wa biashara',
    renovation: 'Ukarabati au upanuzi',
    other: 'Nyingine',
  };

  function translatePiece(value) {
    if (translations.sw[value]) return translations.sw[value];
    if (projectTypeIds[value]) return projectTypeIds[value];
    const acceptQuote = value.match(/^Accept (.+)'s quote$/);
    if (acceptQuote) return `Kubali bei ya ${acceptQuote[1]}`;
    const acceptedLabourLocked = value.match(/^Accepted (.+)'s quote\. Other labour quotes stay on file but cannot replace this choice\.$/);
    if (acceptedLabourLocked) {
      return `Umekubali bei ya ${acceptedLabourLocked[1]}. Bei nyingine za kazi zinabaki kwenye faili lakini haziwezi kuchukua nafasi ya hii.`;
    }
    const acceptedLabourBanner = value.match(/^Accepted (.+)'s labour quote \((.+)\)(?: · Rev (\d+))?\.$/);
    if (acceptedLabourBanner) {
      const rev = acceptedLabourBanner[3] ? ` · Rev ${acceptedLabourBanner[3]}` : '';
      return `Umekubali bei ya kazi ya ${acceptedLabourBanner[1]} (${acceptedLabourBanner[2]})${rev}.`;
    }
    const replaceQuoteConfirm = value.match(/^Accepting this quote will replace your previously accepted quote of (.+)\. Do you want to proceed\?$/);
    if (replaceQuoteConfirm) {
      return `Kukubali bei hii kutabadilisha bei uliyokubali awali ya ${replaceQuoteConfirm[1]}. Unataka kuendelea?`;
    }
    const rejectReasonLine = value.match(/^Reject reason: (.+)$/);
    if (rejectReasonLine) return `Sababu ya kukataa: ${rejectReasonLine[1]}`;
    const revisionRequestLine = value.match(/^Revision request: (.+)$/);
    if (revisionRequestLine) return `Ombi la marekebisho: ${revisionRequestLine[1]}`;
    const labourRevRole = value.match(/^Labour quote \(work only\) · Rev (\d+) · (.+)$/);
    if (labourRevRole) return `Bei ya kazi (kazi pekee) · Rev ${labourRevRole[1]} · ${labourRevRole[2]}`;
    const acceptQuotePrompt = value.match(/^Accept (.+)'s quote\?$/);
    if (acceptQuotePrompt) return `Kubali bei ya ${acceptQuotePrompt[1]}?`;
    const clearQuoteCounts = value.match(/^Clear test quotes and change requests \((\d+) labour, (\d+) material, (\d+) changes\) to reset totals\.$/);
    if (clearQuoteCounts) {
      return `Futa bei za majaribio na maombi ya mabadiliko (kazi ${clearQuoteCounts[1]}, vifaa ${clearQuoteCounts[2]}, mabadiliko ${clearQuoteCounts[3]}) ili kuseti jumla upya.`;
    }

    const acceptMaterials = value.match(/^Accept (.+)'s materials$/);
    if (acceptMaterials) return `Kubali vifaa vya ${acceptMaterials[1]}`;
    const pendingChangeOne = value.match(/^(.+) proposed [“"](.+)[”"] for (.+)\. Accept or reject it on Quotes\.$/);
    if (pendingChangeOne) {
      return `${pendingChangeOne[1]} amependekeza “${pendingChangeOne[2]}” kwa ${pendingChangeOne[3]}. Kubali au kataa kwenye Bei.`;
    }
    const pendingChangeMany = value.match(/^(\d+) change requests need your Accept or Reject decision on Quotes\.$/);
    if (pendingChangeMany) {
      return `Maombi ${pendingChangeMany[1]} ya mabadiliko yanahitaji uamuzi wako wa Kubali au Kataa kwenye Bei.`;
    }
    const deliveryDays = value.match(/^Delivery: (\d+) days?$/);
    if (deliveryDays) return `Usafirishaji: siku ${deliveryDays[1]}`;
    const reportedProblem = value.match(/^Client reported a problem: (.+)$/);
    if (reportedProblem) return `Mteja ameripoti tatizo: ${reportedProblem[1]}`;
    const paymentReference = value.match(/^Payment reference (.+)$/);
    if (paymentReference) return `Rejea ya malipo ${paymentReference[1]}`;
    const stageAmountHint = value.match(/^Enter this stage amount only\. Amounts above (.+) need confirmation; maximum is (.+)\.$/);
    if (stageAmountHint) {
      return `Weka kiasi cha hatua hii pekee. Kiasi zaidi ya ${stageAmountHint[1]} kinahitaji uthibitisho; kiwango cha juu ni ${stageAmountHint[2]}.`;
    }
    const largeAmountConfirm = value.match(/^You entered (.+)\. Confirm only if this amount is intentional so it does not distort project totals\.$/);
    if (largeAmountConfirm) {
      return `Umeweka ${largeAmountConfirm[1]}. Thibitisha tu ikiwa kiasi hiki ni cha makusudi ili kisipotoshe jumla za mradi.`;
    }
    const stageAmountMax = value.match(/^Each payment stage must be at most (.+)\. Split larger work into smaller stages\.$/);
    if (stageAmountMax) {
      return `Kila hatua ya malipo haipaswi kuzidi ${stageAmountMax[1]}. Gawanya kazi kubwa katika hatua ndogo.`;
    }
    const stageAmountOverLimit = value.match(/^This stage amount is above the (.+) limit used for new stages\. Treat it as test data or split the work\.$/);
    if (stageAmountOverLimit) {
      return `Kiasi cha hatua hii kiko juu ya kikomo cha ${stageAmountOverLimit[1]} kinachotumiwa kwa hatua mpya. Kichukulie kama data ya majaribio au gawanya kazi.`;
    }
    const progressMinChars = value.match(/^Describe what happened on site in at least (\d+) characters\.$/);
    if (progressMinChars) {
      return `Eleza yaliyotokea kwenye eneo la kazi kwa angalau herufi ${progressMinChars[1]}.`;
    }
    const progressMaxChars = value.match(/^Keep the progress note to (\d+) characters or fewer\.$/);
    if (progressMaxChars) {
      return `Weka maelezo ya maendeleo kuwa herufi ${progressMaxChars[1]} au chini.`;
    }
    const progressAttachHint = value.match(/^Optional\. Up to (\d+) files\. Photos 8 MB, videos 50 MB, PDFs 5 MB\.$/);
    if (progressAttachHint) {
      return `Si lazima. Hadi faili ${progressAttachHint[1]}. Picha 8 MB, video 50 MB, PDF 5 MB.`;
    }
    const progressNoteHint = value.match(/^At least (\d+) characters\. Describe the work, delay, delivery, or inspection clearly\.$/);
    if (progressNoteHint) {
      return `Angalau herufi ${progressNoteHint[1]}. Eleza kazi, ucheleweshaji, uwasilishaji, au ukaguzi kwa uwazi.`;
    }
    const progressStampLine = value.match(/^Recorded (.+?)(?: · Updated (.+?))?(?: · Archived)?$/);
    if (progressStampLine && /[AP]M|\d{4}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(progressStampLine[1])) {
      const parts = [`Imerekodiwa ${progressStampLine[1]}`];
      if (progressStampLine[2]) parts.push(`Imesasishwa ${progressStampLine[2]}`);
      if (/ · Archived$/.test(value)) parts.push('Imehifadhiwa');
      return parts.join(' · ');
    }
    const removeFromProject = value.match(/^Remove (.+) from this project\?$/);
    if (removeFromProject) return `Ondoa ${removeFromProject[1]} kutoka mradi huu?`;
    const willRemoveOnSave = value.match(/^(.+) will be removed when you save your (professional team|supplier choices)\.$/);
    if (willRemoveOnSave) {
      return willRemoveOnSave[2] === 'professional team'
        ? `${willRemoveOnSave[1]} ataondolewa utakapohifadhi timu yako ya wataalamu.`
        : `${willRemoveOnSave[1]} ataondolewa utakapohifadhi chaguo zako za wasambazaji.`;
    }
    const markReady = value.match(/^Mark [“"](.+)[”"] ready for payment$/);
    if (markReady) return `Weka “${markReady[1]}” kuwa tayari kwa malipo`;
    const confirmReceived = value.match(/^Confirm I received (.+)$/);
    if (confirmReceived) return `Thibitisha nimepokea ${confirmReceived[1]}`;
    const overBudget = value.match(/^Accepted prices are (.+), which is above your (.+) budget\.$/);
    if (overBudget) return `Bei zilizokubaliwa ni ${overBudget[1]}, juu ya bajeti yako ya ${overBudget[2]}.`;
    const estimatedBudget = value.match(/^Client's estimated budget: (.+)$/);
    if (estimatedBudget) return `Bajeti iliyokadiriwa na mteja: ${estimatedBudget[1]}`;
    const markDelivery = value.match(/^Mark the delivery as (.+)$/);
    if (markDelivery) {
      const deliveryWord = {
        preparing: 'unaandaliwa',
        'on the way': 'uko njiani',
        delivered: 'umefika',
      }[markDelivery[1]];
      if (deliveryWord) return `Weka usafirishaji kuwa ${deliveryWord}`;
    }
    const signedInAt = value.match(/^Signed in at (\d{2}:\d{2}): (.+), (client|professional|supplier|administrator|account)$/);
    if (signedInAt) {
      const role = {
        client: 'mteja',
        professional: 'mtaalamu',
        supplier: 'msambazaji',
        administrator: 'msimamizi',
        account: 'akaunti',
      }[signedInAt[3]];
      return `Aliingia ${signedInAt[1]}: ${signedInAt[2]}, ${role}`;
    }
    const missingAccount = value.match(/^Your (client|professional|supplier) account could not be found\.$/);
    if (missingAccount) {
      const roleName = { client: 'mteja', professional: 'mtaalamu', supplier: 'msambazaji' }[missingAccount[1]];
      return `Akaunti yako ya ${roleName} haikupatikana.`;
    }
    const missingPhoto = value.match(/^Verified (professional|supplier) photo not found\.$/);
    if (missingPhoto) {
      return missingPhoto[1] === 'supplier'
        ? 'Picha ya msambazaji aliyethibitishwa haikupatikana.'
        : 'Picha ya mtaalamu aliyethibitishwa haikupatikana.';
    }
    const feedbackLeft = value.match(/^You have already left feedback for this (project|professional|supplier) on this project\.$/);
    if (feedbackLeft) {
      const targetName = { project: 'mradi huu', professional: 'mtaalamu huyu', supplier: 'msambazaji huyu' }[feedbackLeft[1]];
      return feedbackLeft[1] === 'project'
        ? 'Umeshatuma maoni ya mradi huu.'
        : `Umeshatuma maoni ya ${targetName} kwenye mradi huu.`;
    }
    const sharedMedia = value.match(/^Client-shared project (photo|video) for (professional|supplier|project) feedback$/);
    if (sharedMedia) {
      const kind = sharedMedia[1] === 'photo' ? 'Picha' : 'Video';
      const target = { professional: 'mtaalamu', supplier: 'msambazaji', project: 'mradi' }[sharedMedia[2]];
      return `${kind} ya mradi iliyotumwa na mteja kuhusu ${target}`;
    }
    const pastWork = value.match(/^Past work (photo|video) for (.+)$/);
    if (pastWork) {
      const kind = pastWork[1] === 'photo' ? 'Picha' : 'Video';
      return `${kind} ya kazi ya awali ya ${pastWork[2]}`;
    }
    const readyToAttach = value.match(/^Already uploaded and ready to attach: (.+)$/);
    if (readyToAttach) return `Tayari imepakiwa na iko tayari kuambatishwa: ${readyToAttach[1]}`;
    const downloadOwned = value.match(/^Download (.+) uploaded by (.+)$/);
    if (downloadOwned && translations.sw[downloadOwned[1]]) {
      const category = translations.sw[downloadOwned[1]];
      const verb = category.startsWith('Cheti') ? 'kilichopakiwa' : 'iliyopakiwa';
      return `Pakua ${category} ${verb} na ${downloadOwned[2]}`;
    }
    const requestStatus = value.match(/^Status for request (.+)$/);
    if (requestStatus) return `Hali ya ombi ${requestStatus[1]}`;
    const feedbackAlready = value.match(/^Feedback for this (project|professional|supplier) has already been submitted\.$/);
    if (feedbackAlready) {
      const targetName = { project: 'mradi huu', professional: 'mtaalamu huyu', supplier: 'msambazaji huyu' }[feedbackAlready[1]];
      return `Maoni ya ${targetName} yamekwisha tumwa.`;
    }
    const askStock = value.match(/^Ask (.+) to confirm stock$/);
    if (askStock) return `Muombe ${askStock[1]} athibitishe bidhaa dukani`;
    const waitingStock = value.match(/^Waiting for (.+) to confirm these goods are still in stock\. The quote is not accepted yet\.$/);
    if (waitingStock) return `Inasubiri ${waitingStock[1]} athibitishe kuwa bidhaa hizi bado zipo dukani. Bei bado haijakubaliwa.`;
    const permitSaved = value.match(/^County approval reference (.+)\. Stage payments use this reference\. JengaLink does not submit the application\.$/);
    if (permitSaved) return `Rejea ya idhini ya kaunti ${permitSaved[1]}. Malipo ya hatua yanatumia rejea hii. JengaLink haiwasilishi maombi.`;
    const deliveryFee = value.match(/^Delivery and offloading (.+)$/);
    if (deliveryFee) return `Usafirishaji na upakuaji ${deliveryFee[1]}`;
    const quotedOn = value.match(/^Price quoted on (.+)$/);
    if (quotedOn) return `Bei ilitolewa ${quotedOn[1]}`;
    const visitorsToday = value.match(/^(\d+) people opened JengaLink today$/);
    if (visitorsToday) {
      return visitorsToday[1] === '1'
        ? 'Mtu mmoja amefungua JengaLink leo'
        : `Watu ${visitorsToday[1]} wamefungua JengaLink leo`;
    }
    const submitted = value.match(/^Submitted (.+)$/);
    if (submitted) return `Imewasilishwa ${submitted[1]}`;
    const teamSelected = value.match(/^Team: (\d+) selected$/i);
    if (teamSelected) return `Timu: ${teamSelected[1]} ${teamSelected[1] === '1' ? 'amechaguliwa' : 'wamechaguliwa'}`;
    const waitingStockNamed = value.match(/^Waiting for (.+) to confirm stock\.$/);
    if (waitingStockNamed) return `Inasubiri ${waitingStockNamed[1]} athibitishe bidhaa dukani.`;
    const labourQuoteDated = value.match(/^Labour quote · (.+)$/);
    if (labourQuoteDated) return `Bei ya kazi · ${labourQuoteDated[1]}`;
    const materialQuoteDated = value.match(/^Material quote · (.+)$/);
    if (materialQuoteDated) return `Bei ya vifaa · ${materialQuoteDated[1]}`;
    const fromProfessional = value.match(/^From (.+)$/);
    if (fromProfessional) return `Kutoka kwa ${fromProfessional[1]}`;
    const deliveryDaysCount = value.match(/^(\d+) days? delivery$/);
    if (deliveryDaysCount) {
      return deliveryDaysCount[1] === '1'
        ? 'Siku 1 ya usafirishaji'
        : `Siku ${deliveryDaysCount[1]} za usafirishaji`;
    }
    const newMessagesCount = value.match(/^(\d+) new messages?$/i);
    if (newMessagesCount) {
      return newMessagesCount[1] === '1'
        ? 'Ujumbe 1 mpya'
        : `Ujumbe ${newMessagesCount[1]} mpya`;
    }
    const unreadMessagesCount = value.match(/^(\d+) unread messages?$/i);
    if (unreadMessagesCount) {
      return unreadMessagesCount[1] === '1'
        ? 'Ujumbe 1 ambao hausomwa'
        : `Ujumbe ${unreadMessagesCount[1]} ambao haujasomwa`;
    }
    const unreadJump = value.match(/^(\d+) unread messages? — open conversation$/i);
    if (unreadJump) {
      return unreadJump[1] === '1'
        ? 'Ujumbe 1 ambao hausomwa — fungua mazungumzo'
        : `Ujumbe ${unreadJump[1]} ambao haujasomwa — fungua mazungumzo`;
    }
    const quoteOfferStatus = value.match(/^Quote status: (.+) · Project offer: (.+)$/);
    if (quoteOfferStatus) {
      return `Hali ya bei: ${translatePiece(quoteOfferStatus[1])} · Ofa ya mradi: ${translatePiece(quoteOfferStatus[2])}`;
    }
    const materialQuoteStatus = value.match(/^Material quote: (.+)$/);
    if (materialQuoteStatus) {
      return `Bei ya vifaa: ${translatePiece(materialQuoteStatus[1])}`;
    }
    const projectStatusLine = value.match(/^Project: (.+)$/);
    if (projectStatusLine) {
      return `Mradi: ${translatePiece(projectStatusLine[1])}`;
    }
    const clientPhoneLine = value.match(/^Client phone: (.+)$/);
    if (clientPhoneLine) return `Simu ya mteja: ${clientPhoneLine[1]}`;
    const etaDate = value.match(/^Estimated delivery date: (.+)$/);
    if (etaDate) return `Tarehe inayokadiriwa ya usafirishaji: ${etaDate[1]}`;
    const estDelivery = value.match(/^Est\. delivery (.+) \((\d+) days?\)$/);
    if (estDelivery) {
      return estDelivery[2] === '1'
        ? `Usafirishaji unaokadiriwa ${estDelivery[1]} (siku 1)`
        : `Usafirishaji unaokadiriwa ${estDelivery[1]} (siku ${estDelivery[2]})`;
    }
    const validDaysLine = value.match(/^Valid (\d+) days?$/);
    if (validDaysLine) {
      return validDaysLine[1] === '1'
        ? 'Halali siku 1'
        : `Halali siku ${validDaysLine[1]}`;
    }
    const paymentTermsLine = value.match(/^Payment: (.+)$/);
    if (paymentTermsLine) {
      return `Malipo: ${translations.sw[paymentTermsLine[1]] || paymentTermsLine[1]}`;
    }
    const quotePassedValidity = value.match(/^This quote has passed its (\d+)-day validity\. Ask for a fresh price before you accept\.$/);
    if (quotePassedValidity) {
      return `Bei hii imepita uhalali wake wa siku ${quotePassedValidity[1]}. Omba bei mpya kabla ya kukubali.`;
    }
    const deliveryFeeAmount = value.match(/^Delivery and offloading: (.+)$/);
    if (deliveryFeeAmount) return `Usafirishaji na upakuaji: ${deliveryFeeAmount[1]}`;
    const deliveryOnlyFee = value.match(/^Delivery: (.+)$/);
    if (deliveryOnlyFee) return `Usafirishaji: ${deliveryOnlyFee[1]}`;
    const offloadingOnlyFee = value.match(/^Offloading: (.+)$/);
    if (offloadingOnlyFee) return `Kushusha: ${offloadingOnlyFee[1]}`;
    const goodsFee = value.match(/^Goods: (.+)$/);
    if (goodsFee) return `Bidhaa: ${goodsFee[1]}`;
    const totalDeliveredFee = value.match(/^Total delivered cost: (.+)$/);
    if (totalDeliveredFee) return `Gharama kamili ya kufikishwa: ${totalDeliveredFee[1]}`;
    const uploaded = value.match(/^Uploaded (.+)$/);
    if (uploaded) return `Imepakiwa ${uploaded[1]}`;
    const reference = value.match(/^Ref (.+)$/);
    if (reference) return `Rejea ${reference[1]}`;
    const projectHeading = value.match(/^Project ([0-9a-f-]{8,})$/i);
    if (projectHeading) return `Mradi ${projectHeading[1]}`;
    const labelled = value.match(/^([^:]+): (.+)$/);
    if (labelled && translations.sw[labelled[1]]) {
      const items = labelled[2].split(', ').map((item) => translations.sw[item] || projectTypeIds[item] || item);
      return `${translations.sw[labelled[1]]}: ${items.join(', ')}`;
    }
    const namedStatus = value.match(/^(.+): (pending|accepted|declined|approved|rejected)$/i);
    if (namedStatus && translations.sw[namedStatus[2].toLowerCase()]) {
      return `${namedStatus[1]}: ${translations.sw[namedStatus[2].toLowerCase()]}`;
    }
    const fromCount = value.match(/^from (\d+) (projects?|suppliers?)$/i);
    if (fromCount) {
      const count = fromCount[1];
      const unit = fromCount[2].startsWith('supplier')
        ? (count === '1' ? 'msambazaji' : 'wasambazaji')
        : (count === '1' ? 'mradi' : 'miradi');
      return `kutoka ${unit} ${count}`;
    }
    const supplierPiece = value.match(/^(.+) supplier$/);
    if (supplierPiece && translations.sw[supplierPiece[1]]) {
      return `Msambazaji wa ${translations.sw[supplierPiece[1]]}`;
    }
    const projectIn = value.match(/^(Residential construction|Commercial construction|Renovation or extension|Other|Construction project) in (.+)$/);
    if (projectIn) return `${translations.sw[projectIn[1]]} katika ${projectIn[2]}`;
    const stepProgress = value.match(/^Step (\d+) of (\d+)$/);
    if (stepProgress) return `Hatua ${stepProgress[1]} kati ya ${stepProgress[2]}`;
    const savedPermitRef = value.match(/^Saved reference: (.+)\. You still handle the county application yourself\.$/);
    if (savedPermitRef) {
      return `Rejea iliyohifadhiwa: ${savedPermitRef[1]}. Bado unashughulikia maombi ya kaunti mwenyewe.`;
    }
    const uploadingDoc = value.match(/^Uploading document (\d+) of (\d+)…$/);
    if (uploadingDoc) return `Inapakia hati ${uploadingDoc[1]} kati ya ${uploadingDoc[2]}…`;
    const accountLinkFailed = value.match(/^Your account is ready, but the project link did not finish: (.+) Sign in with the email used for your request, then retry linking it\.$/);
    if (accountLinkFailed) {
      return `Akaunti yako iko tayari, lakini kuunganisha mradi hakukamilika: ${accountLinkFailed[1]} Ingia kwa barua pepe uliyotumia kwenye ombi, kisha jaribu kuunganisha tena.`;
    }
    const accountDocFailed = value.match(/^Your account was created, but the document upload failed: (.+) Upload it from your workspace\.$/);
    if (accountDocFailed) {
      return `Akaunti yako iliundwa, lakini upakiaji wa hati haukufaulu: ${accountDocFailed[1]} Pakia kutoka eneo lako la kazi.`;
    }
    const stars = value.match(/^(\d) out of 5 stars$/);
    if (stars) return `${stars[1]} kati ya nyota 5`;
    const ratingSummary = value.match(/^(★+☆*) ([0-9.]+)\/5 from (\d+) (projects?|suppliers?)$/);
    if (ratingSummary) {
      const count = ratingSummary[3];
      const unit = ratingSummary[4].startsWith('supplier')
        ? (count === '1' ? 'msambazaji' : 'wasambazaji')
        : (count === '1' ? 'mradi' : 'miradi');
      return `${ratingSummary[1]} ${ratingSummary[2]}/5 kutoka ${unit} ${count}`;
    }
    return value;
  }

  function translated(value) {
    if (language !== 'sw') return value;
    const normalized = normalize(value);
    const count = normalized.match(/^(\d+) selected$/i);
    if (count) return `${count[1]} zimechaguliwa`;
    const years = normalized.match(/^(\d+) years?$/i);
    if (years) return `${years[1]} ${years[1] === '1' ? 'mwaka' : 'miaka'}`;
    const yearsExperience = normalized.match(/^(\d+) years? experience$/i);
    if (yearsExperience) {
      return yearsExperience[1] === '1'
        ? 'Uzoefu wa mwaka 1'
        : `Uzoefu wa miaka ${yearsExperience[1]}`;
    }
    const activeCountTab = normalized.match(/^Active \((\d+)\)$/i);
    if (activeCountTab) return `Hai (${activeCountTab[1]})`;
    const pastCountTab = normalized.match(/^Past \((\d+)\)$/i);
    if (pastCountTab) return `Iliyopita (${pastCountTab[1]})`;
    const yourTrade = normalized.match(/^Your trade: (.+)$/i);
    if (yourTrade) return `Taaluma yako: ${translations.sw[yourTrade[1]] || yourTrade[1]}`;
    const clientEmail = normalized.match(/^Client email: (.+)$/i);
    if (clientEmail) return `Barua pepe ya mteja: ${clientEmail[1]}`;
    const unreadMessages = normalized.match(/^New messages: (\d+)$/i);
    if (unreadMessages) return `Ujumbe mpya: ${unreadMessages[1]}`;
    const directRecipient = normalized.match(/^Direct message: (.+) · (Supplier|Professional)$/i);
    if (directRecipient) {
      return `Ujumbe binafsi: ${directRecipient[1]} · ${directRecipient[2].toLowerCase() === 'supplier' ? 'Msambazaji' : 'Mtaalamu'}`;
    }
    const directThread = normalized.match(/^Direct message · (.+)$/i);
    if (directThread) return `Ujumbe binafsi · ${directThread[1]}`;
    if (normalized.includes(' · ')) {
      const joined = normalized.split(' · ').map((part) => translatePiece(part)).join(' · ');
      if (joined !== normalized) return joined;
    }
    const uploadedLead = normalized.match(/^· Uploaded (.+)$/);
    if (uploadedLead) return `· Imepakiwa ${uploadedLead[1]}`;
    return translatePiece(normalized);
  }

  function translateTextNode(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    const source = originalText.get(node);
    const sourceTrimmed = source.trim();
    if (!sourceTrimmed) return;
    const replacement = translated(normalize(sourceTrimmed));
    if (replacement === normalize(sourceTrimmed)) {
      node.nodeValue = source;
      return;
    }
    const leading = source.match(/^\s*/)?.[0] || '';
    const trailing = source.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${leading}${replacement}${trailing}`;
  }

  function translateElement(root = document.body) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.parentElement?.closest('script,style,textarea,[data-no-translate]')) {
        translateTextNode(node);
      }
    });

    const attributeNames = ['placeholder', 'title', 'aria-label', 'alt'];
    const elements = [root, ...root.querySelectorAll('*')];
    elements.forEach((element) => {
      if (!(element instanceof Element)) return;
      let saved = originalAttributes.get(element);
      if (!saved) {
        saved = new Map();
        originalAttributes.set(element, saved);
      }
      attributeNames.forEach((name) => {
        if (!element.hasAttribute(name)) return;
        if (!saved.has(name)) saved.set(name, element.getAttribute(name));
        const source = saved.get(name);
        element.setAttribute(name, translated(normalize(source)));
      });
    });
  }

  function setLanguage(nextLanguage) {
    language = nextLanguage === 'sw' ? 'sw' : 'en';
    document.documentElement.lang = language;
    try {
      localStorage.setItem('buildlink-language', language);
    } catch {
      // The selected language remains active for this page session.
    }
    translateElement(document.body);
    const title = document.querySelector('title');
    if (title) translateElement(title);
    document.querySelectorAll('[data-language-switch]').forEach((select) => {
      select.value = language;
    });
  }

  document.querySelectorAll('[data-language-switch]').forEach((select) => {
    select.addEventListener('change', () => setLanguage(select.value));
    select.value = language;
  });

  window.JengaLinkI18n = {
    get language() { return language; },
    translate: translated,
    translateElement,
    setLanguage,
  };

  document.documentElement.lang = language;
  translateElement(document.body);
  const title = document.querySelector('title');
  if (title) translateElement(title);
})();
