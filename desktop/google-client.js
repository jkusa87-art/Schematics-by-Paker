// Przy budowaniu wydania: identyfikator programu w Google (sekrety repozytorium) trafia do paczki. Bez sekretów program poprosi o niego użytkownika.
const fs = require('fs'), path = require('path'), id = (process.env.GOOGLE_CLIENT_ID || '').trim(), secret = (process.env.GOOGLE_CLIENT_SECRET || '').trim(), out = path.join(__dirname, 'google-client.json');
if (id && secret) fs.writeFileSync(out, JSON.stringify({ id, secret })); else fs.rmSync(out, { force: true });
console.log(id && secret ? 'Identyfikator Google dodany.' : 'Bez identyfikatora Google.');
