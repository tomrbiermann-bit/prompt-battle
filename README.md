# Beirats-Ranking (Adventskalender, Türchen 6)

Kleine Web-App mit zwei Links:

- **Mitglieder-Spiel** unter `/`: Mitglieder tippen, zu wem sie mit welchem Thema gehen würden, und sehen danach die Empfehlung des Beirats.
- **Beirats-Voting** unter `/beirat/<Schlüssel>`: Jeder Beirat wählt pro Situation bis zu zwei andere Beiräte. Daraus entsteht das Ranking. Hier wird auch das Türchen für die Mitglieder geöffnet oder geschlossen.

## Ablauf

1. App hosten (siehe unten). Der Beirats-Link steht nach dem Start im Log des Servers.
2. Beirats-Link an die Beiräte schicken, alle voten.
3. Über die Vorschau (Link steht auf der Beirats-Seite) das Spiel testen. In der Vorschau wird nichts gespeichert.
4. Auf der Beirats-Seite das Türchen öffnen und den Mitglieder-Link teilen.

## Regeln der Auswertung

- Pro Frage zählen die Stimmen der Beiräte. Sich selbst kann niemand wählen.
- Gezeigt werden Platz 1 und ein weiterer Platz, bei Gleichstand an dieser Grenze ein dritter. Gleiche Stimmenzahl bedeutet gleicher Platz.
- Wer mehr als eine Stimme hinter Platz 1 liegt, wird nicht gezeigt. Dann steht Platz 1 allein.
- Personen ohne Stimme werden nie gezeigt. Fragen ganz ohne Stimmen werden im Spiel ausgelassen.
- Von den Mitgliedern wird nur gespeichert, wen sie pro Frage getippt haben, unter einer zufälligen Kennung ohne Namen.

## Inhalte ändern

Alles steht in `data.js`: Türchennummer, Namen, Fotos und Fragen. Texte dürfen jederzeit geändert werden, die `id` einer Frage oder Person nach Beginn des Votings nicht mehr.

Fotos kommen nach `public/img/`: ein Hochformat (etwa 480 x 600) als `photo` und ein quadratischer Gesichtsausschnitt (etwa 192 x 192) als `face`.

## Hosten auf Render

Die Datei `render.yaml` legt einen kostenlosen Web Service und eine kostenlose Postgres-Datenbank in Frankfurt an (Render Dashboard, New, Blueprint, dieses Repository wählen).

Umgebungsvariablen:

- `DATABASE_URL`: Verbindung zur Postgres-Datenbank. Ohne diese Variable speichert die App in `data/store.json`, das ist nur zum lokalen Testen gedacht.
- `BEIRAT_KEY`: beliebiges Geheimnis. Daraus wird der Schlüssel im Beirats-Link berechnet.

Hinweise zum kostenlosen Tarif: Der Web Service schläft nach 15 Minuten ohne Besuch ein, der erste Aufruf danach dauert bis zu einer Minute. Die kostenlose Datenbank wird nach 30 Tagen gelöscht.

## Lokal starten

```
npm install
node server.js
```

Dann `http://localhost:3000/` öffnen. Der Beirats-Link steht in der Konsole.

## Wachhalter

Im kostenlosen Tarif ruft sich die App alle 10 Minuten selbst auf (`/ping`), damit sie nicht einschläft. Das verbraucht die 750 kostenlosen Instanzstunden pro Monat fast vollständig. Abschalten: Umgebungsvariable `KEEPALIVE=0` setzen.
