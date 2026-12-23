# Ändringar sedan specen

Uppdaterad 23 december 2026. Det här gäller före `spec.md`.

## Innehållet
- **Övningsbanken flyttas inte.** Hoppa över flytten i steg 2. `data/library.json` ersätter den helt, är redan på engelska och importeras i stället. Övningstabellen i specen är gammal.
- **Bygg importen så att en ny version av library.json kan läsas in senare** utan att loggar, egna ändringar eller dolda pass försvinner. Övningar känns igen på `code`, pass och planer likaså.
- **Färdigheter:** åtta huvudfärdigheter (receiving, passing, long_balls, carrying, ball_control, heading, defensive_footwork, scanning). left_foot räknas ur vänsterseten. game_understanding hör bara till Learn. Höga bollar är en tagg, ingen färdighet. Skott har `primary: null` och ger XP bara till totalen. Se `skillModel` i filen.
- **M5 är borttagen** på användarens begäran 23 december. Koden får aldrig användas igen. Biblioteket har nu 130 övningar.
- **M7, P7, P8 och P10 görs bara på planen.** I tunnelpassen byttes de mot M6 (LF2), V1 (FT1) och M2 (T1). Dos och tid för dem är Claudes förslag och inte provade.
- **Svårighet** finns på övningar, pass och planer: 1 basic, 2 medium, 3 hard. Den säger hur svårt något är, inte hur bra.
- **Betyg:** A, B, C. `ratingReason` är på svenska tills vidare.

## Plats
- `surface: wall` betyder tunneln, `turf` planen och `both` att övningen går på båda.
- **Tunneln används bara för övningar mot väggen.** Föreslå aldrig en övning utan vägg som tunnelövning.
- Ett pass har en plats. Blanda aldrig tunnel och plan, inte heller när appen själv bygger ett pass.
- Tunneln är 7 till 10 m lång och 2 till 3 m bred. Specen har gamla mått.
- **Väggen vid planen** finns bara längs en långsida och är låg, ungefär till magen. Mellan väggen och konstgräset ligger asfalt, högst två stora steg bred. Volleyer och nick mot vägg passar därför bara i tunneln.
- Konerna finns i två färger, orange och gult, 12 totalt.

## Pass
- `blocks` är en ordnad lista. Uppvärmningen är första blocket och har `exerciseCode: null`.
- Varje block har egen dosering. En övnings egen `dosage` gäller bara när den körs ensam.
- **Samma övning kan finnas i två block** (V1 i Benchmark, en gång på tid och en gång på antal). Spara resultat per block, inte per övningskod.
- `setPlan` säger vilken fot varje set görs med. `perFoot` är totalt antal repetitioner per fot.
- `shortVersion` är en kortversion av passet. `blockIndex` pekar ut blocket i `blocks`, där 0 är uppvärmningen.
- `why` visas som en rad under övningen. `score` säger vad som ska räknas, och `scoreKind` hur: clean_of, hits_of, max_in_row, time, count (antal på tid), steps eller metres. Alla block med `score` måste ha `scoreKind`. `note` och `distance` visas när de finns.
- **Benchmarkpasset** är passet med koden TEST. Tabellen med tester i specen är gammal.
- **Efter varje pass frågar appen: Keep, Change eller Hide.** Vid Change och Hide kan han skriva varför. Dolda pass försvinner från listor och förslag men raderas aldrig, och kan tas tillbaka. Ingår ett dolt pass i en plan föreslår appen ett liknande.
- Efter passet visas också hur lång tid det tog på riktigt bredvid den planerade tiden, eftersom tiderna i filen är uppskattade.
- Filter för pass och planer: nivå, tema, längd och plats. Pass med samma `theme` visas ihop.

## Dagens pass
Godkända regler, 23 december 2026. De ersätter allt om passbudget och tak i specen. Texterna nedan är på svenska, men i appen är de på engelska och ligger i ordlistan.

### 1. Frågor
Inget är förvalt, och inget förslag visas förrän alla är besvarade.

| Fråga | Svar |
| --- | --- |
| Kroppen | Pigg / Okej / Trött eller sovit dåligt / Ont eller känning |
| Match eller hårt lagpass i morgon? | Ja / Nej |
| Tungt i går? Match, hårt lagpass, planpass eller benpass | Ja / Nej |
| Kan du vara på konstgräset i dag (plogat, grepp)? | Ja / Nej, bara tunneln |
| Tid | 15 till 20 min / 25 min / 40 min eller mer |

Pigg och Okej behandlas lika. Frågor som loggen kan svara på fylls i automatiskt, som i specen, och går att ändra.

### 2. Passtyp
Gå uppifrån och ner. Första regeln som stämmer vinner.

1. Ont eller känning: **vila**.
2. Trött, eller 15 till 20 min: **minipass**.
3. Ingen match eller hårt lagpass i morgon, inget tungt i går, inget planpass loggat i går, planen går att använda och 40 min eller mer: **planpass**.
4. Annars: **tunnelpass**, även när planen går att använda.

### 3. Inget tak
- Det finns inget tak för antal pass per vecka, varken totalt eller per passtyp. Visa ingen passbudget och varna aldrig för att passen är många.
- Perioden (jul och nyår, försäsong, säsong) styr bara veckomålet: 4, 3 och 2 solopass. Användaren byter period själv i inställningarna, inga datum.
- Minipass räknas mot veckomålet, var de än körs.
- En övning som körs ensam räknas inte som ett pass. Det gör inte heller ett pass där alla set hoppades över.
- Byts perioden gäller den nya från och med den veckan. Tidigare veckor behåller sitt mål, så att streaken inte ändras.

### 4. Vilket pass av rätt typ
- Är en plan aktiv: nästa pass i planen som har rätt typ och inte är gjort.
- Annars, eller om planen inte har ett sådant kvar den veckan: det pass av rätt typ som inte körts på längst tid. Pass som aldrig körts kommer först, och bland dem det med lägst svårighet.
- Dolda pass föreslås aldrig.
- Går planen inte att använda: bara minipass vid väggen.
- 25 min: kortversionen av tunnelpasset. 40 min eller mer: hela passet.
- **Ingen nickgräns.** Antalet nickar påverkar aldrig förslaget, och appen påminner inte vid 10 nickar. Det ersätter nickpåminnelsen i specen. Nickarna räknas fortfarande i loggen.
- Benchmarkpasset räknas som planpass, även i regeln om i går. Det föreslås efter fyra veckor enligt specen, inte för att det är länge sedan.
- Benchmarkförslaget visas som en extra rad på dagar med planpass och ersätter aldrig planens pass. Raden visas också om benchmarkpasset aldrig har körts.

### 5. Texter
Skäl mot planpass. Alla som stämmer visas, i den här ordningen: match eller hårt lagpass i morgon / tungt i går / du loggade ett planpass i går / ingen plan i dag / för lite tid för ett planpass / trött.

| Förslag | Text |
| --- | --- |
| Planpass | Ingen match i morgon, inget tungt i går och tid för ett helt pass. Det är en bra dag för det tunga. |
| Minipass | Planpass inte i dag: [skäl]. Trött eller kort om tid: ett kort pass med fokus på kvalitet räcker. |
| Tunnelpass | Planpass inte i dag: [skäl]. Ett lätt tunnelpass passar ändå. |
| Vila | Ont eller känning: ingen belastning i dag. |

Användaren kan alltid välja passtyp själv. Appen varnar men stoppar aldrig.

| Eget val | Varning |
| --- | --- |
| Planpass trots skäl emot | Jag avråder från planpass i dag: [skäl]. Ditt val, men kör i så fall färre långbollar och inga nickar. |
| Bollpass trots ont | Du har svarat att det gör ont. Jag avråder från bollpass i dag. |
| Andra egna val | Ingen varning. |

## Planer
- Varje vecka har `must` (2 pass) och `bonus` (1 till 2 pass) utan veckodagar.
- `test` görs före första passet och efter sista.
- En plan i taget är aktiv.
- **En ny planvecka börjar på en måndag,** men inte innan båda `must` är gjorda. Hinner han inte blir veckan kvar i stället för att hoppas över.
- Hur långt han har kommit räknas ur loggarna från att planen startades. Är ett pass dolt räknas det mest liknande passet i stället.

## Learn
Learn är namnet på videoavdelningen i specen. Den är för hela videor, inte korta klipp, och har ingen gräns för längd.
- Områden: game understanding, positioning, psychology och analysis (spelare, position, aktion eller fas).
- Innehållet ligger i `data/learn.json` och fylls på i omgångar. Bygg avdelningen i steg 8. Importen ska känna igen videor på `id`, precis som övningar.

| Fält | Innehåll |
| --- | --- |
| id | Fast id, till exempel LG1. Ändras aldrig. |
| title, by, platform, url | Videons titel, vem som gjort den och länken |
| startSec, endSec | Null när hela videon ska ses |
| minutes | Längd |
| area | game_understanding, positioning, psychology eller analysis |
| topics | Lista, till exempel "build-up" eller "defending the box" |
| player | Spelarens namn, annars null |
| level | 1 basic, 2 medium, 3 hard |
| rating, ratingReason | A, B eller C och varför |
| summary | Vad videon handlar om |
| watchFor | Vad han ska titta efter. Lista med `atSec` och `text`. Ett tryck på raden hoppar dit i videon. |
| questions | Frågor att svara på efteråt |
| tryThis | En sak att ta med till nästa träning eller match |
| caution | Något i videon som är osäkert, fel eller inte passar honom. Visas tydligt. Annars null. |

## Teknik
- **Loggar raderas aldrig.** Det som specen kallar "tas bort" i historiken betyder att loggen döljs, och den kan tas tillbaka. Samma sak gäller "ersätta allt" vid import.
- **Rekord räknas per övning, fot och mätsätt**, eftersom samma övning kan räknas både på tid och i rad.
- **Bibliotekets rader och egna ändringar sparas i skilda rader.** Importen skriver bara bibliotekets. Den jämför innehållet, så versionsnumret i filen behöver inte ändras.
- **Inloggning med mejladress och lösenord** i stället för en länk i mejlet. Länken öppnas ofta i Samsungs webbläsare och inte i den installerade appen. Kontot skapas i Supabase, och registrering av nya konton är avstängd.
- **Att bygga ett pass av förslagen** (cirka 15, 25 eller 40 minuter) görs i steg 7 tillsammans med passbyggaren, inte i steg 3.
- **Resultat efter ett set:** appen frågar bara i block med `score`. I andra block går det att lägga till ett resultat under vilan. Körs en övning ensam frågar den alltid, om övningen går att mäta.
- **Första resultatet är aldrig ett rekord,** eftersom det inte finns något att slå. Bara resultat av samma sort jämförs, till exempel av 15 med av 15.
- **Ett pass som pågår** sparas bara på den enhet det körs på. Loggen synkas när passet är sparat.
- **Ett pass som trycks igenom:** specen vill att det ger under 15 XP. Därför ger seten tillsammans högst 10 XP per bekräftad minut. Ett riktigt pass kommer inte i närheten av den gränsen.
- **Kvalitet utan mål** (flest i rad, tid, antal, steg, meter) räknas mot det bästa hittills, dagens pass inräknat. Första gången är alltså det bästa setet värt full kvalitet.
- **Rekord-XP** delas på färdigheterna som set-XP, men ger inget extra till Vänsterfoten. 50 XP för veckomålet går till passet som nådde målet och räknas bara i totalen.
- **Trender:** resultat av ett antal visas i procent för veckan, så att 8 av 10 går att jämföra med 14 av 20. Övriga visar veckans bästa. Rekord jämför fortfarande bara samma sorts resultat.
- **Vänster i kapp** kräver att alla block i passet där övningen körs med båda fötterna når 80 procent.
- **Att ändra en logg** gäller resultat, överhoppade set, tid, RPE, känsla, anteckning och känningar. Datum och vilket pass det var går inte att ändra.
- **Texterna om färdigheterna** (vad de täcker och vad som går dåligt ensam) ligger i `data/skills.json`, översatta från tabellen i specen. De ligger för sig, så att en ny `library.json` inte tar bort dem.
- **När vilan är slut** ska telefonen vibrera länge och spela ett kort ljud (steg 4). Testet på S26 visade att vibrationen är svag, och en webbapp kan inte göra den starkare.

## Steg 7: passbyggaren, planernas tester och benchmark
- **Egna pass** får koderna OWN1, OWN2 och så vidare. En kod återanvänds aldrig, inte heller när passet är dolt. Egna pass går att ändra, dölja och ta fram igen, men aldrig radera. De ligger skilda från biblioteket, så en ny `library.json` rör dem inte.
- **Känd brist:** byggs två nya pass utan nät på två olika enheter får de samma kod, och då vinner det som sparades sist. På en telefon kan det inte hända.
- **Bibliotekets pass ändras inte.** Man gör en egen version av dem.
- **Räknas fram ur övningarna:** tid, utrustning, svårighet och typ. Upp till 20 minuter är ett minipass, annars planpass eller tunnelpass efter platsen. Tiden per repetition kommer från bibliotekets egna pass och är en uppskattning.
- **Ett pass har en plats.** Byggaren visar bara övningar som går där, och passet kan inte sparas om någon övning inte passar platsen.
- **Ordningen ändras med pilar**, inte genom att dra. Det är säkrare med kalla fingrar och krockar inte med att skrolla.
- **Egna pass har ingen kort version.** Vid 25 minuter föreslås de på Idag bara om de är högst 30 minuter.
- **Bygg av förslagen** blir högst den valda tiden. Färdigheterna turas om, bäst betyg går först, och bland lika bra övningar går den som inte gjorts på längst tid före. Finns det för få övningar blir passet kortare.
- **Planernas tester** ligger i `test.blocks` i `library.json`, med samma fält som blocken i ett pass. De är översatta från `protocol`. Set, vila och antal försök som inte stod där är Claudes förslag. En ny `library.json` måste ha kvar fältet, annars går testet inte att starta.
- **Ett plantest är inget pass.** Det räknas inte i veckomålet. Undantaget är planen vars test är hela benchmarkpasset.
- **Progressionsregeln och målet är text.** Appen visar dem bredvid testets före och efter, men avgör inte själv om de är uppfyllda.
- **Benchmark:** avstånden sparas i loggen. Användaren kan ändra dem, och resultat från olika avstånd jämförs inte. Bara väggtesterna kan köras i tunneln, och de jämförs bara med varandra och räknas inte som planpass eller som hela benchmarkpasset.
