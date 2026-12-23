# Rafidain Training

En personlig träningsapp för en mittback som tränar fotboll ensam. En användare, mobilen först.

## Läs i den här ordningen
1. `docs/changes.md`: allt som ändrats sedan specen skrevs. Gäller före specen.
2. `docs/spec.md`: hela specen, godkänd 22 december 2026.
3. `data/library.json`: 131 övningar, 43 pass och 20 planer. Det här är innehållet, hitta inte på eget.
4. `data/learn.json`: videorna till Learn, behövs först i steg 8.

## Så jobbar vi
- Svara på svenska, enkelt och utan tankstreck. Appens texter är på engelska och hämtas från en ordlista, så att svenska kan läggas till.
- Användaren är nybörjare på kod. När han ska göra något själv: skriv exakt vad han ska trycka på, ett steg i taget, och vänta på att han är klar.
- Bygg ett steg i byggordningen i taget. Avsluta varje steg med en pull request och en kort lista: vad är klart, vad ska testas på telefonen, vad är osäkert.
- Gå inte vidare från steg 1 innan alla sex testerna har provats på hans telefon. Fungerar inte synken eller notiserna: stanna och prata med honom.
- Kontrollpunkter där du stannar och väntar: efter steg 1, steg 4 och steg 9.
- Säg till när du är osäker eller inte har testat något. Säg emot när en idé är dålig.
- Allt ska vara gratis. Föreslå aldrig en betaltjänst.

## Regler som inte får brytas
- Repot är publikt. Lägg aldrig nycklar, mejladress, loggar eller annat personligt i det. Bara Supabase publishable key får ligga i koden, och bara när radnivåskydd (RLS) är på för alla tabeller. Hemliga nycklar ligger i GitHub Actions secrets.
- Övningar, pass, planer, färdigheter och videor är data, aldrig kod.
- XP, nivåer och streaks räknas fram ur loggarna och lagras inte.
- Inget som finns i en logg raderas. Det arkiveras eller döljs.
- Övningskoder (M1, P14 och så vidare) ändras aldrig och återanvänds aldrig.
- Videor bäddas in eller länkas. De laddas aldrig ner.
- Loggar får id på telefonen, så att samma pass aldrig sparas två gånger.
