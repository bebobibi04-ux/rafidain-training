> **Läs `changes.md` först.** Det som står där gäller före den här specen.

# Del 2: Specifikation

Specen beskriver vad som ska byggas i chatt 2, som blir en session i Claude Code. användaren godkände den 22 december 2026.

## Grund

Appen är för en enda användare, en mittback som tränar fotboll ensam utöver lagträningen. Målet är att vara redo för division 3 eller 2 till säsongen 2028.

**Utrustning och ytor appen utgår från:** konstgräsplan (när den är plogad), en vägg i en tunnel under jord (cirka 7 m bred, 2 till 3 m hög), en boll och cirka 12 koner. Enheter: Samsung Galaxy S26 Ultra (främst) och en Windows-dator.

**Principer**

1. **Det som räknas är det du gjorde.** XP, nivåer och statistik bygger på loggade set, bekräftad tid och resultat, aldrig på att ett pass trycktes klart.
2. **Inga fasta dagar.** Veckan styrs av en passbudget och ett veckomål. Dagens pass väljs utifrån kroppen, i går och i morgon, som i Övningsbanken.
3. **Mobilen först, med kalla händer.** Stora knappar (minst 64 px), viktiga knappar i nedre halvan, inga små fält mitt i ett pass.
4. **Ärlighet om övningarna.** Varje övning visar vad beskrivningen bygger på och om du har verifierat den. Ingen video beskrivs som sedd om den inte är det.
5. **På engelska, utan sälj och socialt brus. Allt i gränssnittet hämtas från en ordlista, så att svenska kan läggas till senare utan att något skrivs om.**
6. **Din data är din.** Allt kan exporteras och importeras som en JSON-fil.
7. **Allt går att ändra.** Färdigheter, kategorier, övningar, pass och planer är data i appen, inte kod. De kan läggas till, byta namn, slås ihop eller arkiveras när biblioteket växer. XP och nivåer räknas om från loggarna, så en ändrad kategorisering slår igenom bakåt utan att något går förlorat.

**Namn: Rafidain Training.** Al-Rafidain betyder “de två floderna”, alltså Irak, och landslaget kallas Usood al-Rafidain, tvåflodslandets lejon. Namnet kopplar appen till dig och din dröm, och “Training” säger direkt vad den är till för. Det liknar inte Train Effective.

**Design:** egen identitet som bygger vidare på Övningsbanken: mörkgrön planbakgrund, orange konaccent, kondenserade rubriker och tydliga övningskoder (M1, V1 och så vidare). Inga namn, logotyper, ikoner, texter eller videor från Train Effective.

## Färdigheter för mittback

Appen har elva färdigheter, valda efter vad övningarna faktiskt gör. Nio tränas med boll, Spelförståelse tränas med video, och den elfte, Vänsterfoten, räknas på alla set du gör med vänster. Varje övning har en primär färdighet, den som poängen mäter, och upp till två sekundära som övningen också tränar.

| Färdighet | Vad den täcker | Primär i | Ensam med din utrustning |
| --- | --- | --- | --- |
| Mottagning och första touch | Ta emot, riktad första touch, vända upp | M1 till M6, V5 | Bra mot väggen |
| Scanning | Kolla över axlarna innan bollen kommer | Ingen än. Sekundär i M1, P1 och B1. | Dåligt. Utan riktiga signaler mäts bara att du kollar. En signalapp hjälper. |
| Passning och uppspel | Korta och medellånga passningar, distribution | P1 till P5, V1 | Tekniken går bra. Verklig press går inte. |
| Långa bollar och diagonaler | Drivna, skruvade och lyfta långa bollar | L1 till L6 | Delvis. Med en boll går mycket tid till att hämta. |
| Bollföring och dribbling | Föra bollen framåt, slå en press och ta sig förbi med en fint eller en fejkpassning. Kallas Bollföring i tabellen nedan. | B1 till B3 | Bra på planen |
| Bollkontroll | Jonglering och bollkänsla | J1, J3, U1 till U3, V3 | Bra |
| Höga bollar och rensningar | Döda och rensa en hög boll med foten | J2 | Delvis: egna kast testar tekniken, inte att läsa en riktig lång boll |
| Nick | Rensa, skarva och vinna längd med huvudet | N1 till N4 | Tekniken på egna kast. Appen påminner vid 10 nickar i veckan. Luftdueller går inte. |
| Försvarsfotarbete | Fotarbetet i försvarsspelet: jockey, kroppsposition, vändningar, återhämtningslöpningar | F1 till F8 | Fotarbetet går bra. Att försvara mot en motståndare går inte, och det mäter nivån inte heller. |
| Spelförståelse | Läsa spelet: positionering, scanning och beslut, sett på video av dig själv och av bra mittbackar | Videopass (se Funktioner) | Bra med video. Tränar förståelsen, inte utförandet. |
| Vänsterfoten | Allt du gör med vänster | Räknas på alla vänsterset | Bra |

**Det här ändrade jag i ditt förslag, och varför:**

- **Bollföring är ny.** En modern mittback som för upp bollen och slår en press är det som skiljer division 2 från division 4.
- **1 mot 1, kroppsposition, vändningar och återhämtningslöpningar är en färdighet.** Ensam tränar du samma fotarbete i alla fyra, så uppdelat hade det blivit fyra tunna nivåer.
- **Scanning är egen.** I M1 är kollen över axlarna en egen sak som räknas (en ren rep kräver båda kollarna). Ihop med mottagningen hade det dolts att scanning nästan aldrig tränas. Nu syns det, och nivån växer långsamt tills biblioteket har fler scanningövningar.
- **Bollkontroll är ny.** Jonglering och bollkänsla är varken mottagning eller höga bollar, och det hade varit fel att räkna dem som det.
- **Svaga foten går tvärs över allt.** En mottagning med vänster räknas både som Mottagning och som Vänsterfoten.
- **Luftdueller och spel under verklig press är inga solofärdigheter.** De går inte att träna ensam, och en nivå som aldrig kan växa är missvisande.
- **Skott är ingen färdighet.** S1 ger XP till totalen men inte till någon färdighet. V2 och V4 är hela pass och blir passmallar, precis som X1 till X3.
- **Försvarsfotarbete heter så för att vara ärlig.** Försvar handlar om att läsa en motståndare, och det går inte att träna eller mäta ensam. Nivån mäter fotarbetet, och försvarsspelet följs upp i matchloggen i stället.
- **Spelförståelse är ny.** Det är den del av försvarsspelet som faktiskt går att träna ensam: att titta på klipp från dina matcher och av bra mittbackar och skriva ner positionering, scanning och beslut.

**Övningarna i Övningsbanken med nya färdigheter.** Namnet är det som visas i appen. Där namnet är ändrat var det gamla otydligt.

| Kod | Namn i appen | Primär | Sekundära |
| --- | --- | --- | --- |
| M1 | Vänstermittbackens mottagning | Mottagning | Scanning, Passning |
| M2 | Snap back | Mottagning |  |
| M3 | Insida, utsida med kroppsfint | Mottagning | Bollföring |
| M4 | Halvvolleymottagning och passning | Mottagning | Passning |
| M5 | Ta emot och flytta fötterna mot väggen | Mottagning | Passning |
| M6 | Riktad första touch mot väggen | Mottagning |  |
| P1 | Distributionsmenyn | Passning | Scanning, Bollföring |
| P2 | Direkt till ytterbacken | Passning |  |
| P3 | Fem väggvarianter | Passning | Bollkontroll |
| P4 | Väggpass med båda fötterna | Passning | Mottagning |
| P5 | Väggpass på 15 minuter | Passning | Bollkontroll |
| L1 | Fyra långa bollar | Långa bollar |  |
| L2 | Teknikchecklistan för långa bollar | Långa bollar |  |
| L3 | Pinga riktigt långt | Långa bollar |  |
| L4 | Målrutan | Långa bollar |  |
| L5 | Drivna bollar mot väggen | Långa bollar |  |
| L6 | Pinga drivna långa bollar | Långa bollar |  |
| V1 | Vänsterfotens grundserie | Passning | Bollkontroll, Bollföring |
| V3 | Principerna för svaga foten | Bollkontroll | Passning |
| V5 | Riktad touch med vänster | Mottagning | Höga bollar |
| B1 | Tre sätt att föra bollen framåt | Bollföring | Scanning, Passning |
| B2 | Dribbla genom portar | Bollföring |  |
| B3 | Fart med boll | Bollföring |  |
| J1 | Jongla i tre höjder plus enfot | Bollkontroll |  |
| J2 | Döda och rensa höga bollar | Höga bollar |  |
| J3 | Jonglering på låg höjd | Bollkontroll |  |
| N1 | Fyra sorters nick | Nick |  |
| N2 | Kraftnick mot väggen | Nick |  |
| N3 | Korta nickar mot väggen | Nick |  |
| N4 | Ut och hem, sedan rensa | Nick | Försvarsfotarbete |
| F1 | Brytningen | Försvarsfotarbete |  |
| F2 | Jockey mot rullande boll | Försvarsfotarbete |  |
| F3 | Skuggförsvar | Försvarsfotarbete |  |
| F4 | Försvarsfötter | Försvarsfotarbete |  |
| F5 | Sidledes snabba fötter | Försvarsfotarbete |  |
| F6 | Stegövningar | Försvarsfotarbete |  |
| F7 | Fotarbete och balans med koner | Försvarsfotarbete |  |
| F8 | Försvarsfotarbete utan boll | Försvarsfotarbete |  |
| S1 | Tre skottövningar | Ingen (skott) | Bollföring |
| U1 | Bollkänsla runt en kon | Bollkontroll |  |
| U2 | Sex nivåer bollkänsla | Bollkontroll |  |
| U3 | Half-V tap | Bollkontroll |  |

V1 har fyra delar (väggpass, jonglering, konbana och långa bollar). Den primära färdigheten följer del 1, som är den som räknas i tunnelpasset. Kör du en annan del loggas setet på den delens färdighet.

**Det som går dåligt att träna ensam,** och som därför måste komma från lagträning och match: luftdueller mot en motståndare, 1 mot 1 mot en riktig anfallare, passningar under verklig press, scanning med riktiga signaler, att leda och prata med backlinjen och att hålla linjen. Appen skriver det på färdighetssidorna, så att en hög nivå inte tolkas som att hela momentet sitter.

**Två saker som skulle göra solofotbollen bättre:** 3 till 5 bollar till, så att långa bollar, rensningar och höga bollar blir många fler per minut. Och en signalapp på telefonen (en färg eller pil som visas med slumpvis tajming) för scanning i M1 och liknande övningar.

## Datamodell

Åtta sorters data, en rad per objekt i databasen (Supabase): färdigheter, övningar, pass, planer, passloggar, aktivitetsloggar, videor och inställningar. XP, nivåer, streaks och statistik lagras inte. De räknas fram ur loggarna varje gång, så formlerna kan ändras utan att något går förlorat.

**Övning**

| Fält | Innehåll | Exempel |
| --- | --- | --- |
| Kod | Unik kod, bokstaven är färdigheten. Nya får nästa lediga nummer. | M1 |
| Namn och moment | Namn plus matchsituationen övningen tränar | Vänstermittbackens mottagning. Du får bollen från höger mittback. |
| Färdigheter | En primär och upp till två sekundära | Mottagning och scanning; Passning och uppspel |
| Typ | Teknik, uppvärmning, nedvarvning eller test | Teknik |
| Fot | Hur foten loggas: höger och vänster var för sig, bara vänster, valfri eller ingen | Höger och vänster |
| Yta | Vägg, konstgräs eller båda | Båda |
| Utrustning | Boll (antal), koner (antal), vägg, signalapp | 1 boll, 4 koner |
| Instruktioner | Steg för steg i text | 5 steg |
| Coachningspunkter och vanliga fel | Korta punkter | Kolla över båda axlarna innan bollen kommer |
| Lättare och svårare | En rad var | Lättare: stillastående. Svårare: en touch. |
| Svårighet | 1 grund, 2 medel, 3 svår | 2 |
| Dosering | Set, reps eller tid per set, vila, per fot | 2 set x 10 vänster, 1 x 10 höger, 45 s vila |
| Mätning | Rena av X, träffar av X, flest i rad, tid eller ingen, plus mål per fot | Rena av 20 vänster, av 10 höger |
| Gränser | Hur många nickar och långa bollar en rep innehåller, så att appen kan räkna dem. Ingen spärr. | 1 nick per rep |
| Betyg och motivering | A, B eller C och varför, som i Övningsbanken | A |
| Bygger på | Tal i klippet, beskrivning, text i klippet, bara bilder eller egen övning | Tal i klippet |
| Videor | Plattform, länk, start och slut i sekunder, så att bara övningens del spelas och loopar | TikTok, ca 1:45 |
| Verifierad | Datum när du bekräftade att instruktionerna stämmer med videon, annars tomt | Tomt = overifierad |
| Taggar och källa | Fria taggar och varifrån övningen kom | skott; Övningsbanken |

**Namn och koder.** Varje övning visas med ett riktigt namn på svenska, och koden (M1, L1) står liten bredvid. Koden finns kvar för att den är kort: du kan säga “M1” till mig, och veckosammanfattningen blir lättläst. Koderna ändras aldrig, så J2 heter J2 även om den nu hör till Höga bollar. Nya övningar får bokstaven för sin primära färdighet: M, K (scanning), P, L, B, U (bollkontroll), H (höga bollar), N, F, och V för övningar som bara görs med vänster.

Regler för namnen, så att det inte blir som i Train Effective (“Finishing Drill 23 - Thigh Trap & Volley Fi…”):

1. En övning heter det du gör, med 2 till 6 ord: “Riktad första touch mot väggen”. Inga nummer i namnet och inga två övningar med samma namn.
2. Matchsituationen står på raden under namnet, inte i namnet.
3. Pass och planer får gärna temanamn: efter en spelare (“Van Dijk-passet”), en matchsituation (“Uppspel under press”) eller en färdighet (“Vänsterveckan”), alltid med en rad under som säger vad passet tränar. Övningar får inga spelarnamn, eftersom sökningen och listorna då blir svåra att läsa.
4. Sökningen går i all text, så ett namn behöver inte innehålla alla sökord.

**Pass:** namn, typ (planpass, tunnelpass, minipass eller benchmarkpass), fokus (färdigheter) och en ordnad lista med block. Varje block är en övning med egen dosering, fot och anteckning. Uppvärmningen är första blocket. Total tid, yta och utrustning räknas fram ur blocken, så de kan inte säga emot övningarna.

**Plan:** namn, mål i text, startdatum och veckor. Varje vecka är en lista med pass utan veckodagar, som bockas av i valfri ordning. Planen har en progressionsregel, till exempel “gå till steg 2 när M1 vänster är minst 16 av 20 två pass i rad”, och en status (aktiv, pausad, klar).

**Passlogg** (en per genomfört pass): datum, start och slut, mätt tid och bekräftad tid, vilket pass (eller fritt pass), passtyp och yta. Per set: övning, fot, setnummer, resultat, mål och om setet hoppades över. Efter passet: RPE 1 till 10, känsla 1 till 5, anteckning och känningar. Dagens svar: kropp, match i morgon, tungt i går, planen plogad, tid. Dessutom antal nickar och långbollar, och om loggen skapades utan nät. Loggens id skapas på telefonen, så att samma pass aldrig sparas två gånger.

**Aktivitetslogg** (plusknappen): match, lagträning, gym eller annat, med datum, tid och om det var tungt. Matcher kan läggas in framåt i tiden. Match och lagträning har fler frågor än en anteckning, och alla utom tid är frivilliga:

- Speltid och position, till exempel 90 minuter som vänster mittback.
- Egna betyg 1 till 5: luftdueller, dueller på marken och 1 mot 1, positionering, uppspel, scanning och kommunikation.
- Ungefärligt antal vunna och förlorade nickdueller, och misstag som ledde till chans eller mål.
- Bäst i dag och att förbättra, en rad var.
- Vad tränaren sa.
- RPE och känningar.

Aktivitetsloggar ger ingen solo-XP. Betygen visas som trender i Framsteg och i veckosammanfattningen, så att försvarsspelet följs upp där det faktiskt tränas. Loggen används också av Dagens pass (“tungt i går”, “match i morgon”).

**Video:** titel, länk med start och slut, kategori (spelförståelse, mental, teknik), spelare eller situation, och några frågor att svara på efteråt, till exempel “Var stod mittbacken när bollen slogs?”. Ett videopass loggas med tid och svar.

**Färdighet:** namn, kodbokstav, beskrivning, vad som går dåligt att träna ensam och om den är aktiv. Listan ligger i databasen, inte i koden, så en ny färdighet läggs till i appen utan att något byggs om. Slås två färdigheter ihop flyttas deras övningar och XP till den nya.

**Ändringar utan att förlora historik:** pass och planer pekar på övningar, så en ändrad övning syns direkt i alla pass den ingår i. En övning eller färdighet som finns i loggar tas aldrig bort, den arkiveras och döljs i biblioteket. Byter en övning färdighet räknas XP om även för gamla loggar.

**Inställningar:** veckomål (pass per vecka), period med passbudget (jul, försäsong, säsong), stark fot (höger), nickpåminnelse (10 i veckan, går att ändra eller stänga av), frysveckor, notiser (vilka och när) och språk för veckosammanfattningen.

**Storlek:** cirka 100 övningar och 200 till 300 loggar om året blir några hundra dokument per år. Supabase gratisnivå har 500 MB databas, så lagringen räcker i många år.

## Funktioner och skärmar

Appen har fyra flikar i botten: **Idag**, **Bibliotek**, **Framsteg** och **Mer**. Allt du behöver på planen nås från Idag med två tryck.

**Idag**

- **Dagens pass:** frågorna från Övningsbanken (kroppen, match eller hårt lagpass i morgon, tungt i går, planen plogad, tid) och samma regler för planpass, tunnelpass, minipass eller vila. Har du loggat en match eller lagträning är de frågorna redan ifyllda. Du kan alltid välja passtyp själv, och appen säger då om den avråder och varför.
- **Veckan:** veckomålet (till exempel 2 av 4 pass), passbudgeten (planpass 1 av 2), streaken i veckor och antal nickar och långa bollar.
- **Nästa pass i planen,** om en plan är aktiv. Ett tryck startar det.
- **Plusknappen** loggar match, lagträning, gym eller annat, med matchfrågorna från Aktivitetslogg.

**Bibliotek**

- Flikarna Övningar, Pass, Planer och Videor.
- **Sök i all text:** namn, kod, moment, steg, coachningspunkter och taggar. Versaler, accenter och böjningar spelar ingen roll, och svenska och engelska ord för samma sak hittar varandra (nick, header, heading; mottagning, first touch).
- **Filter:** färdighet, yta, betyg, svårighet, fot, typ och verifierad. Flera val i samma filter betyder ELLER, och olika filter gäller tillsammans (OCH). Antalet träffar syns direkt, och en knapp nollställer allt. Sortering: betyg, sedan kod.
- **Välj färdigheter och få förslag:** välj en eller flera färdigheter och ytan du har i dag, så visar appen de bästa övningarna (A först, sedan B) och de färdiga pass som tränar dem. Den kan också bygga ett pass på cirka 15, 25 eller 40 minuter av förslagen, som “eget tema” gör i Övningsbanken.

**Videor:** en egen avdelning för klipp om spelförståelse, situationer, spelare och det mentala, ungefär som Train Effectives Learn men med dina egna klipp. Varje video har start och slut, en kategori och några frågor. Ett videopass: titta, svara kort på frågorna, spara. Egna matchklipp läggs in som YouTube-länkar, gärna olistade.

**Övningssidan:** kod, namn, betyg, vad bedömningen bygger på och ett märke för overifierad. Videon spelas direkt på sidan, bara övningens del och i loop, med instruktioner i text, coachningspunkter, vanliga fel, lättare och svårare, dosering och hur den räknas. Därunder dina senaste resultat per fot, ditt rekord och dina anteckningar från tidigare gånger. Knappen “Kör den här” kör bara den övningen som ett eget pass.

**Pass och passbyggare:** färdiga pass (planpasset, tunnelpasset och minipasset från Övningsbanken) och dina egna. I byggaren lägger du till övningar, drar dem i ordning och ändrar doseringen. Tid, yta och utrustning räknas fram.

**Planer:** en plan visar veckorna som checklistor. Passen i en vecka görs i valfri ordning, och “Nästa pass” tar det första som inte är gjort. Progressionsregeln visar hur nära du är nästa steg.

**Benchmarkpasset:** ett fast testpass som visar om du blir bättre. Uppställningen är exakt likadan varje gång (avstånd, portens bredd, tid), och den sparas med resultatet. Du kör det när du vill. Appen föreslår det när det har gått fyra veckor sedan förra gången och avråder dagen efter något tungt, eftersom trötthet förstör jämförelsen. Är planen inte plogad körs bara väggtesterna, och de jämförs med förra väggresultatet.

| Test | Yta | Så här | Resultat | Varför |
| --- | --- | --- | --- | --- |
| Vänd upp med vänster (M1) | Vägg | 20 bollar vänster, 10 höger, genom en konport | Rena av 20 och av 10 | Matchnära: din viktigaste mottagning |
| Direkt till ytterbacken (P2) | Vägg | 20 bollar, en touch genom en konport ute till vänster | Träffar av 20 | Matchnära: snabb bollcirkulation i backlinjen |
| Fyra långa bollar (L1) | Plan | 10 med höger, 10 med vänster mot rutan | Träffar per fot | Matchnära: sidbyten och diagonaler |
| Döda och rensa höga bollar (J2) | Plan | 10 kast | Rena kontroller av 10 | Tekniken att döda bollen. Ett eget kast testar inte att läsa en riktig lång boll. |
| Väggpass på tid | Vägg | 30 sekunder en touch med höger, sedan med vänster, fast avstånd | Träffar per fot | Teknik: snabbhet och renhet |
| Vänster flest i rad (V1 del 1) | Vägg | En touch med vänster tills första missen | Flest i rad | Teknik: svaga foten |
| Jongleringsrekord (J1) | Båda | Bara höger, bara vänster, sedan fritt | Flest i rad, tre siffror | Kul: bollkontroll |
| Bollkänslans nivå (U2) | Båda | Högsta av de sex nivåerna du klarar rent | Nivå 1 till 6 | Kul: bollkontroll |

Hela passet tar cirka 40 minuter med uppvärmning. Testerna är mitt förslag och inte prövade på dig. Första gången blir en nollmätning: då bestämmer du avstånden så att det varken är för lätt eller för svårt, och sedan ligger de fast. Väggpass på tid är min egen övning, de andra finns redan i Övningsbanken. Ett nytt rekord i benchmarkpasset syns i veckosammanfattningen. Försvarsspel finns inte med, eftersom det inte går att testa ensam. Det följs upp i matchloggen.

**Kör pass** (Train Effectives flöde, men med resultat):

1. Passidan visar övningarna, tid, yta och utrustning. Ett stort Starta.
2. Övning 1 av 5: namn, set och reps i stora siffror, videon överst (bara övningens del, i loop) och stegen i text. Coachningspunkterna nås med ett tryck mitt i ett set.
3. Play ger 3 sekunders nedräkning. Sedan går ett tidtagarur, eller en nedräkning om setet är på tid.
4. Klar ger en resultatruta: en stor siffra med stora minus och plus, förifylld med förra resultatet. Övningar utan mätning hoppar över rutan. Hoppa över set och hoppa över övning finns alltid.
5. Vilan räknar ner och går att hoppa över. När den tar slut vibrerar telefonen och nästa set eller övning visas. Ingen vila efter sista setet.
6. Hela tiden sparas passet på telefonen, så att inget försvinner om appen stängs eller nätet går. Skärmen hålls tänd under passet.

**Avsluta:** bekräfta tiden (mätt tid, går att ändra), RPE 1 till 10 och känsla 1 till 5 med stora knappar, och en anteckning med fält för känningar. Sist en sammanfattning: XP per färdighet, nya rekord och resultat mot förra gången.

**Framsteg:** nivå per färdighet och total nivå, streak i veckor, trender per övning vecka för vecka (vänster och höger var för sig), rekord och minuter per färdighet. Här finns också historiken som lista och månadskalender, där en logg kan öppnas, ändras eller tas bort efter en bekräftelse, och veckosammanfattningen med kopieringsknapp.

**Mer:** lägg till övning, inställningar (veckomål, period, nickpåminnelse, frysvecka, notiser, språk), export och import av all data som JSON och synkstatus (senast synkad och loggar som väntar på nät).

**Lägg till övning:** klistra in en YouTube- eller TikTok-länk. Appen känner igen plattformen och läser starttiden ur YouTube-länkar, och du anger var övningen slutar. Videor bäddas in och laddas aldrig ner. Går en video inte att bädda in visas en länk i stället. Sedan ett formulär med samma fält som datamodellen, där bara namn, färdighet och yta krävs. Övningen sparas som overifierad. När du har kört den och sett att instruktionerna stämmer med videon trycker du Verifiera. Vill du att Claude fyller i det skickar du länken till Claude, som skriver övningen som en fil du importerar med ett tryck. Kan Claude inte se klippet säger Claude det och ber dig beskriva övningen.

**För kalla händer:** knapparna under passet är minst 64 px höga och ligger i nedre halvan av skärmen. Det finns inga små textfält under passet, och allt utom anteckningen går att göra med tummen.

## XP, nivåer och veckomål

XP kommer bara från passloggar och räknas av tid, genomförda set och hur bra seten gick. Ett tunnelpass på 25 minuter ger ungefär 90 XP och ett planpass på 40 minuter ungefär 120. Ett pass som trycks igenom på en minut ger under 15. Siffrorna är en start och justeras efter två till tre veckor, och eftersom allt räknas om från loggen tappar du inget när formeln ändras.

**XP per pass**

| Del | Regel |
| --- | --- |
| Tid | 2 XP per bekräftad minut, högst 1,5 gånger passets planerade tid (högst 90 minuter för ett fritt pass) |
| Set | 2 XP per genomfört set, 5 XP om setet har ett resultat. Överhoppade set ger 0. |
| Kvalitet | Upp till 5 XP extra per set med resultat, efter andelen av målet. 14 av 20 ger 3,5. För flest i rad är målet ditt rekord. |
| Rekord | 25 XP per nytt personligt rekord, per övning och fot |
| Veckomål | 50 XP när veckans mål nås. Räknas bara i totalen. |
| Annan aktivitet | 0 XP. Lagträning, match och gym ger aldrig solo-XP. |

**Spelförståelse:** ett videopass ger 2 XP per minut, högst 30 minuter per dag och bara om frågorna är besvarade. Allt går till Spelförståelse.

**Exempel, tunnelpass 25 minuter:** tid 50 XP. U1 uppvärmning 1 set utan mätning: 2. M1 vänster 14 och 15 av 20: 10 plus 7,25. M1 höger 8 av 10: 5 plus 4. V1 18 i rad mot rekordet 20: 5 plus 4,5. Totalt cirka 88 XP.

**Vart XP:n går.** Set- och kvalitets-XP går till 70 procent till övningens primära färdighet och 30 procent till de sekundära (100 procent till den primära om det inte finns några). Tids-XP delas på färdigheterna i samma proportion som set-XP:n i passet. Varje set som loggas med vänster ger dessutom samma set- och kvalitets-XP till Vänsterfoten. Den räknas inte in i totalen, så att inget räknas två gånger.

**Nivåer.** Varje färdighet och totalen börjar på nivå 1.

- **Färdighet:** från nivå n till n+1 krävs 100 + 50 × n XP (150 till nivå 2, 200 till nivå 3 och så vidare).
- **Total:** från nivå n till n+1 krävs 400 + 200 × n XP.
- Med cirka 3 till 4 pass i veckan blir det ungefär total nivå 11 efter ett år. Din mest tränade färdighet hamnar runt nivå 11 och de minst tränade runt nivå 6.

**Veckomål och streak**

- Veckomålet är ett antal solopass från måndag till söndag. Minipass räknas, som i Övningsbanken. Förslag: 4 i jul och nyår, 3 på försäsongen och 2 under säsongen.
- Streaken är antalet veckor i rad med uppnått mål. Veckan du är i bryter aldrig streaken innan den är slut.
- **Frysvecka:** högst en per kalendermånad, vid skada, sjukdom eller resa. Den sätts senast veckan efter, och en frusen vecka varken bryter eller förlänger streaken.
- Passbudgeten från Övningsbanken finns kvar som ett tak, till exempel högst 2 planpass i veckan i jul. Den styr Dagens pass, inte streaken.

**Gränser**

- **Nick:** alla nickar i veckan summeras. Vid 10 visar appen en påminnelse, eftersom engelska fotbollsförbundet råder vuxna amatörer att hålla sig till högst 10 per pass och ett nickpass i veckan. Påminnelsen stoppar ingenting. Dagens pass väljer hellre något annat när veckans nickpass är gjort, men du kan alltid lägga till nick själv.
- **Långa bollar:** räknas per pass, utan gräns. Varje pass bestämmer sitt eget antal.

**Märken** (få och riktiga): första uppnådda veckomålet, veckomål 4, 8 och 12 veckor i rad, personligt rekord och vänster i kapp, det vill säga vänster minst 80 procent av höger i samma övning tre pass i rad.

## Synk, offline och lagring

Appen är en riktig webbapp (PWA) på GitHub Pages med Supabase som databas. Samma inloggning på S26 och datorn ger samma data. Under ett pass sparas allt först på telefonen, så ett tappat nät stoppar aldrig passet.

**Lagring och inloggning.** Supabase gratisnivå ger 500 MB databas. Du loggar in en gång per enhet med en länk som skickas till din mejl, och sedan är du inloggad. Varje rad i databasen är låst till ditt konto, så ingen annan kan läsa dina loggar även om koden är publik.

**Paus vid inaktivitet.** Gratisprojekt pausas efter en vecka med för lite aktivitet. Ett schemalagt jobb (gratis) pingar databasen varje dag så att det inte händer. Pausas den ändå finns all data kvar, och den startas igen med ett klick.

**Utan nät.**

1. Appen och övningarna sparas på telefonen, så den startar även utan nät.
2. Passet sparas på telefonen efter varje set.
3. Loggen läggs i en kö och skickas när nätet finns. Synkstatus visar hur många som väntar.
4. Loggens id skapas på telefonen, så ett nytt försök skriver över samma logg i stället för att skapa en till.

Videor kräver nät, eftersom de strömmas och aldrig laddas ner.

**Krockar.** Den senaste ändringen av en rad vinner. Det finns bara en användare, så det räcker.

**Backup.** Export ger en JSON-fil med allt: övningar, pass, planer, loggar, aktiviteter, videor och inställningar, plus en versionssiffra för formatet. XP och nivåer följer med som en ögonblicksbild, men vid import räknas de om från loggarna. Import frågar om filen ska läggas ihop med det som finns eller ersätta allt, och det senare kräver en bekräftelse. Appen påminner om export en gång i månaden.

**Hemskärmen.** Chrome på S26 kan installera appen med egen ikon, och den öppnas i helskärm utan adressfält.

**Notiser.** Webbnotiser fungerar på Android även när appen är stängd. Ett schemalagt jobb kollar en gång om dagen och skickar det du har valt i inställningarna: veckomålet i fara (till exempel fredag kväll om du ligger efter), dags för benchmarkpasset och söndagens veckosammanfattning. Under ett pass vibrerar telefonen när vilan är slut.

**Video.** YouTubes inbäddade spelare tar emot start och slut i sekunder, och appen startar om delen så att den loopar. TikToks inbäddade spelare kan hoppa till en tid och rapporterar var den är, så samma sak bör fungera där, men det är inte testat. Vissa videor tillåter inte inbäddning, och då visas en länk i stället.

**Det här testas först i bygget:**

1. Inloggning och synk mellan S26 och datorn, inom några sekunder.
2. Tappat nät mitt i ett pass, och start utan nät. Loggen ska komma fram en gång, inte noll och inte två.
3. Installera på hemskärmen.
4. En notis till telefonen när appen är stängd.
5. En YouTube-del med start och slut i loop, och ett TikTok-klipp som börjar på en viss tid.
6. Skärmen hålls tänd och telefonen vibrerar under passet.

## Flytt från Övningsbanken och veckosammanfattningen

Allt innehåll i Övningsbanken flyttas över fält för fält i första byggsteget. Övningsbanken ligger kvar orörd tills du har bekräftat att allt finns i den nya appen, och arkiveras då i stället för att tas bort.

**Det som flyttas**

| I Övningsbanken | Blir i appen |
| --- | --- |
| 47 övningar: M1 till M6, P1 till P5, L1 till L6, V1 till V5, B1 till B3, J1 till J3, N1 till N4, F1 till F8, S1, U1 till U3 | Övningar med samma koder, utom V2 och V4 som är hela pass. Några namn blir tydligare (se Färdigheter). Namn, moment, steg, betyg och motivering, “bygger på” och poängräkningen flyttas rakt av. Tunnel blir vägg, Plan blir konstgräs. |
| X1 till X3 | Passmallar att jämföra med, inte övningar |
| Klipplänkar med tidpunkt | Videor med plattform och starttid. TikTok får starttiden som text, till exempel “ca 0:20”. |
| Poängräkningen, till exempel “Rena reps /20 vänster, /10 höger” | Mätning med mål per fot |
| Blockets pass: planpass, tunnelpass och minipass | Tre färdiga pass med samma övningar och doser |
| Blockets tema, mottagning med vänster i vecka 1 till 4 | En plan med fyra veckor |
| Dagens pass-reglerna och periodernas passbudgetar | Samma regler i Idag |
| Nickpåminnelsen (långbollsgränsen flyttas inte med) | Inställningar |
| SKIP, 18 klipp som är bedömda men inte med | En lista med avvisade klipp, så att samma klipp inte bedöms igen |
| Sidans ärlighetstexter (hur säker bedömningen är) | En infosida under Mer |

**Språk.** Övningarnas texter översätts till engelska i flytten med samma innebörd, och koderna är desamma.

**Det som saknas efter flytten.** De flesta övningar har inga coachningspunkter, vanliga fel, lättare och svårare eller fullständig dosering. Appen visar “saknas” i de fälten i stället för att hitta på, och de fylls i chatt 3 och framåt, en övning i taget, utifrån klippen.

**Verifiering.** Alla flyttade övningar börjar som overifierade, eftersom det är min bedömning av klippen och inte din bekräftelse. Undantagen är J2 och F4, som är dina egna övningar.

**Loggarna.** Du har inte loggat i Övningsbanken, och dess databas var tom (20 december). Det finns alltså inga loggar att flytta, och appen börjar med en tom logg.

**Veckosammanfattningen.** Knappen Kopiera veckan i Framsteg kopierar ren text som klistras in i LÄGESRAPPORT på söndagar. Den gäller solopass, och språket väljs i inställningarna (svenska som standard). Veckans matchbetyg från aktivitetsloggen kommer med på en egen rad. Så här ser den ut (exempel med påhittade siffror):

```
SOLOFOTBOLL vecka 51 (14 till 20 dec), jul och nyår
Pass: 3 av 4 (planpass 1, tunnelpass 2), målet nått 2 veckor i rad
Tid: 95 min, snitt RPE 6,3, känsla 3,7 av 5
Färdigheter: Mottagning 40 min, Långa bollar 25 min, Vänsterfoten 35 min, Försvarsfotarbete 10 min
Nyckelresultat: M1 vänster 14/20 (förra veckan 11/20), L1 vänster 5/8 (4/8), V1 23 i rad (19)
Rekord: V1 23 i rad
Antal: 8 nickar i veckan, långa bollar som mest 22 per pass
Känningar: inga
Anteckningar: M1 höger kollade jag för sent över axeln
```

Nyckelresultaten är de övningar som kördes både den här och förra veckan, högst fem, med benchmarktesten först.

## Byggordning och plattform

Appen byggs med Claude Code, inte som en artifact i chatten. Det beslutades 22 december, eftersom du vill ha riktiga notiser i telefonen och eftersom det ger mest utrymme för appen att växa i flera år. Inget är byggt än och det finns inga loggar att flytta, så bytet kostar ingen data.

**Det här används, och allt är gratis:**

| Del | Tjänst | Kostnad | Att veta |
| --- | --- | --- | --- |
| Kod och historik | GitHub, publikt repo | 0 kr | Koden syns för alla, men dina loggar gör det inte. All historik sparas, så varje ändring går att ångra. |
| Webbplats | GitHub Pages | 0 kr | Kräver publikt repo på GitHub Free |
| Databas och inloggning | Supabase Free | 0 kr | 500 MB. Pausas efter en vecka utan aktivitet om inget pingar den. |
| Notiser och ping | Schemalagt jobb i GitHub eller Supabase | 0 kr | Nycklarna skapas gratis och sparas som hemligheter, aldrig i koden |
| Bygget | Claude Code i din Pro-plan | Ingår | Delar gränser med chatten, så bygget sprids ut över flera dagar |

**Det du gör själv:** skapar ett Supabase-konto (det går att logga in med GitHub), godkänner att Claude Code får jobba i ett nytt repo och klistrar in några nycklar där Claude Code säger till. Ungefär en halvtimme.

**Byggordning** (chatt 2 blir en session i Claude Code):

1. **Grund och tester** (spärr): repo, sida, Supabase, inloggning och de sex testerna i avsnittet om synk. Fungerar inte synken eller notiserna stannar vi och pratar innan något mer byggs.
2. **Datamodellen,** flytten från Övningsbanken (översatt till engelska) och export och import. Backupen finns då från dag ett.
3. **Biblioteket:** sök, filter, färdighetsval med förslag och övningssidan med video.
4. **Kör pass och logg,** med kön för tappat nät. Test: ett riktigt pass på telefonen syns på datorn. **Kontrollpunkt med dig.**
5. **Idag:** Dagens pass, veckomålet, passbudgeten, plusknappen och aktivitetsloggen.
6. **XP, nivåer och Framsteg,** inklusive historik och kalender.
7. **Passbyggaren, planer och benchmarkpasset.**
8. **Videor och spelförståelse.**
9. **Notiser, veckosammanfattningen och Lägg till övning.** **Kontrollpunkt med dig**, och sedan är appen klar för chatt 3.

**Research och innehåll.** Fler övningar letas fram och bedöms i en egen chatt samtidigt som appen byggs. Steg 1 till 6 behöver inget färdigt bibliotek. Steg 7 bygger verktygen för pass, planer och benchmarkpasset, men de färdiga passen och planerna, och vilka tester benchmarkpasset ska ha, bestäms först när biblioteket är genomgånget. Då vet vi att varje övning är värd att göra och rätt kategoriserad. Färdigheterna kan ändras om researchen visar att något saknas.

Efter varje steg testas appen i mobilstorlek och datorstorlek. Specen läggs i repot som en fil, så att Claude Code alltid läser originalet. Ändras specen efter godkännandet uppdateras både filen och det här dokumentet.

**Det Claude i chatten inte längre kan:** läsa loggen direkt. Det täcks av veckosammanfattningen som du klistrar in i LÄGESRAPPORT, och av JSON-exporten om något behöver kollas närmare.

**Risker:** villkoren för gratisnivåerna hos GitHub och Supabase kan ändras, men exporten gör att datan alltid kan flyttas. Pro-gränserna gör att bygget tar fler dagar. Webbnotiser fungerar på Android men är inte testade på din telefon, därför test 4 i första steget.

## Öppna frågor

Alla frågor är besvarade, och specen godkändes 22 december 2026.

**Besvarat av användaren (22 december):**

- Namnet är Rafidain Training.
- Färdighetstabellen är okej. F1 togs ur benchmarkpasset, eftersom försvar inte går att testa ensam.
- Spelförståelse blir en färdighet med egna videor i en egen videoavdelning.
- Matchloggen blir fler frågor och val när match eller träning loggas med plusknappen.
- Appen byggs med Claude Code, helt gratis utöver Pro-abonnemanget.
- Appen och övningarna är på engelska, med ordlista så att svenska kan läggas till, och veckosammanfattningen kan väljas på svenska.

**Besvarat av användaren (21 december):**

- Veckomålet: 4 solopass i jul och nyår, 3 på försäsongen och 2 under säsongen. Minipass räknas.
- En frysvecka per månad vid skada, sjukdom eller resa.
- Lagträning, match och gym loggas i appen, bara som underlag för Dagens pass.
- användaren försöker skaffa fler bollar.
- Alla flyttade övningar börjar som overifierade, utom J2 och F4.
- Inga loggar finns i Övningsbanken.
- Inget fast testpass var fjärde vecka, men ett benchmarkpass med tydliga tester: både matchnära saker och roliga tekniktester.
- Riktiga notiser i telefonen önskas, inte meddelanden som bara syns i Claude.
- XP-formeln gäller som start och justeras efter två till tre veckor.
- Övningarna ska ha riktiga namn. Pass och planer får temanamn efter spelare, matchsituation eller färdighet.
- Färdigheterna ska stämma med vad övningarna faktiskt gör, hellre fler eller färre än fel. En övning kan träna flera färdigheter.
