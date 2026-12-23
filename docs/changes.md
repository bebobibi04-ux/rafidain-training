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

## Planer
- Varje vecka har `must` (2 pass) och `bonus` (1 till 2 pass) utan veckodagar.
- `test` görs före första passet och efter sista.
- En plan i taget är aktiv.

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
- **XP efter passet** visas först i steg 6, där formeln byggs.
- **När vilan är slut** ska telefonen vibrera länge och spela ett kort ljud (steg 4). Testet på S26 visade att vibrationen är svag, och en webbapp kan inte göra den starkare.
