# Änderungsprotokoll

## 0.5.0 – Lebendiges Katzenzimmer

- Möbelstücke sind jetzt direkt anklickbar und lösen jeweils eine passende Katzeninteraktion aus.
- Das Katzenkörbchen und der Sonnenweber-Teppich laden zu einem Nickerchen ein.
- Am Kratzbaum zeigt die Katze eine Krallenpflege-Animation mit kleinen Kratzspuren.
- Mit dem Wollknäuel spielt die Katze und der Ball wackelt sichtbar.
- An der Fensterliege beobachtet die Katze vorbeifliegende Vögel.
- An der Katzenminze schnuppert die Katze und wird verspielt.
- Die Katze sucht sich in regelmäßigen Abständen selbst eine Beschäftigung. Sind Möbel aufgestellt, besucht sie gelegentlich eines davon; andernfalls putzt oder ruht sie sich aus.
- Während einer Interaktion läuft die Katze zum Möbelstück und kehrt danach an ihren Ruheplatz zurück.
- Der Berater meldet die Aktivität der Katze.
- Das neue RoomActivitySystem hält Möbel-Verhalten datengetrieben und leicht erweiterbar.
- Automatische Aktivitäten laufen nur in der aktiven Zimmerszene; beim Szenenwechsel werden Timer und Bewegungen sauber beendet.
- Neue Tests für die Zuordnung und Auswahl von Zimmeraktivitäten.

## 0.4.0 – Zimmerwerkstatt

- Zimmerwerkstatt mit sechs Möbelstücken, Herstellungsrezepten und Einlagern.
- Möbel lassen sich im Raum platzieren und verschieben.
- Versioniertes Speichern mit Inventar und Möbelpositionen.
