// Inhalte der App. Hier Namen, Fotos und Fragen ändern.
// WICHTIG: Die "id" einer Frage oder Person nach dem Start des Votings nicht mehr ändern,
// sonst passen gespeicherte Stimmen nicht mehr dazu. Texte ("label", "text", "name") dürfen jederzeit geändert werden.
module.exports = {
  door: 6, // Türchennummer im Adventskalender

  // photo = Hochformat 3:4 oder 4:5 für die Auswahlkachel, face = quadratischer Ausschnitt fürs runde Bild.
  // Ohne Foto erscheint ein Platzhalter mit Initiale.
  people: [
    { id: "cora", name: "Cora", photo: "/img/cora.jpg?v=2", face: "/img/cora-face.jpg?v=2" },
    { id: "annalena", name: "Annalena", photo: "/img/annalena.jpg", face: "/img/annalena-face.jpg" },
    { id: "jakob", name: "Jakob", photo: "/img/jakob.jpg", face: "/img/jakob-face.jpg" },
    { id: "leon", name: "Leon", photo: "/img/leon.jpg", face: "/img/leon-face.jpg" },
    { id: "tom", name: "Tom", photo: "/img/tom.jpg", face: "/img/tom-face.jpg" }
  ],

  // Diese Fragen erscheinen im Mitglieder-Spiel, in genau dieser Reihenfolge. Alle anderen bleiben mit ihren
  // Stimmen gespeichert, werden aber nicht gespielt. Zum Wiederaufnehmen einfach die id hier eintragen.
  game: ["technik", "sparring", "team", "feedback", "marathon", "fuehrung", "komplize", "historie", "influencer", "job", "ueberlastung", "motivation", "studium"],

  // label = Kurzname im Spickzettel, text = die Situation aus Sicht des Mitglieds, fun = Kategorie mit Augenzwinkern.
  questions: [
    { id: "sparring", label: "Sparring für Angebot und Struktur", text: "Wenn ich einen Sparringspartner fürs Angebot / die Struktur brauche" },
    { id: "technik", label: "Technik, Tools und Daten", text: "Wenn ich Technik-, Tool- oder Daten-Fragen habe" },
    { id: "team", label: "Wenn es im Team menschlich hakt", text: "Wenn es im Team gerade menschlich nicht läuft" },
    { id: "fuehrung", label: "Zum ersten Mal ein Team führen", text: "Wenn ich zum ersten Mal ein Team führe" },
    { id: "idee", label: "Vereinsidee umsetzen", text: "Wenn ich eine Idee für den Verein habe, aber nicht weiß, wie ich sie umsetze" },
    { id: "neuorientierung", label: "Neuorientierung im Verein", text: "Wenn ich mich im Verein neu orientieren will" },
    { id: "karriere", label: "Karriere und Praktikum", text: "Wenn ich ehrlichen Karriere- & Praktikums-Advice brauche" },
    { id: "ueberlastung", label: "Wenn alles über den Kopf wächst", text: "Wenn mir gerade alles über den Kopf wächst" },
    { id: "feedback", label: "Ungeschöntes Feedback", text: "Wenn ich einfach mal ungeschöntes Feedback oder einen Reality-Check brauche" },
    { id: "delegieren", label: "Delegieren lernen", text: "Wenn ich das Gefühl habe, ich mache alles selbst, statt zu delegieren" },
    { id: "komplize", label: "Komplize für verrückte Ideen", text: "Wenn ich eine verrückte Idee für den Verein habe und einen Komplizen suche" },
    { id: "historie", label: "Vereinsgedächtnis", text: "Wenn ich wissen will, wie der Verein vor fünf Jahren genau dieses Problem gelöst hat" },
    { id: "job", label: "Will ich diesen Job wirklich?", text: "Wenn ich mich frage, ob ich diesen einen Job überhaupt wirklich will" },
    { id: "staerken", label: "Stärken und blinde Flecken", text: "Wenn ich eine ehrliche Einschätzung zu meinen Stärken und blinden Flecken suche" },
    { id: "balance", label: "Uni, Verein und Privatleben", text: "Wenn ich kurz davor bin, mich zwischen Uni, Verein und Privatleben komplett zu zerreißen" },
    { id: "dampf", label: "Dampf ablassen", text: "Wenn ich einfach mal Dampf ablassen muss, ohne dass es gleich die Runde macht" },
    { id: "motivation", label: "Motivations-Kick", text: "Wenn ich einen Motivations-Kick brauche, weil gerade gar nichts vorangeht" },
    { id: "marathon", label: "Marathon laufen", text: "Wenn ich einen Marathon laufen möchte", fun: true },
    { id: "studium", label: "Studium verlängern", text: "Wenn ich mein Studium verlängern möchte", fun: true },
    { id: "influencer", label: "Influencer werden", text: "Wenn ich Influencer werden möchte", fun: true },
    { id: "abschlussarbeit", label: "Abschlussarbeiten schreiben", text: "Wenn ich Abschlussarbeiten schreibe", fun: true }
  ]
};
