# Rafidain Training

En personlig träningsapp för en mittback som tränar ensam. Specen ligger i `docs/`, innehållet i `data/`.

## Så hänger det ihop

| Var | Vad |
| --- | --- |
| `src/` | Appen (React, TypeScript, Vite) |
| `src/i18n/en.ts` | Alla texter |
| `src/config.json` | Adress och publika nycklar. Aldrig hemliga nycklar. |
| `src/lib/db.ts`, `src/lib/sync.ts` | Det som sparas på telefonen, och synken |
| `supabase/` | SQL som körs en gång i Supabase |
| `scripts/daily.mjs` | Dagligt jobb: håller databasen vaken och skickar testnotisen |
| `.github/workflows/` | Publicerar appen och kör det dagliga jobbet |

Hemliga nycklar ligger bara i GitHub Actions secrets: `SUPABASE_SECRET_KEY` och `VAPID_PRIVATE_KEY`.

## Köra lokalt

    npm install
    npm run dev
    npm test
