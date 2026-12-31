# RESAVO Legal

Rechtstexte und Support-Seite der App [RESAVO](https://apps.apple.com/at/app/resavo/id6816237729), veröffentlicht unter **[resavo.app](https://resavo.app)**.

RESAVO hilft dabei, ungenutzte Gegenstände zu erfassen, ihren Wiederverkaufswert zu schätzen und Anzeigentexte für Verkaufsplattformen zu erstellen.

## Seiten

| Seite | Deutsch | Englisch |
| --- | --- | --- |
| Datenschutzerklärung | [privacy.html](https://resavo.app/privacy.html) | [privacy-english.html](https://resavo.app/privacy-english.html) |
| Nutzungsbedingungen | [terms.html](https://resavo.app/terms.html) | [terms-english.html](https://resavo.app/terms-english.html) |
| Support | [support.html](https://resavo.app/support.html) | – |

Stand: Datenschutzerklärung 31.10.2026, Nutzungsbedingungen 31.12.2026

> [!IMPORTANT]
> Die App und die Store-Einträge verlinken direkt auf diese Adressen. Dateien deshalb nicht umbenennen oder verschieben.

## Aufbau

Statisches HTML ohne Build-Schritt und ohne JavaScript. Das CSS steht direkt in der jeweiligen Datei, die Schriften kommen von Google Fonts. Heller und dunkler Modus folgen der Systemeinstellung.

`index.html` ist die Startseite mit Links zu den deutschen Seiten, `CNAME` verbindet GitHub Pages mit der Domain `resavo.app`.

## Rechtstexte ändern

Die deutschen Texte werden als Markdown im privaten Repository `resavo-app` unter `docs/legal/` gepflegt. Die Übernahme hierher erfolgt von Hand:

1. Text in `resavo-app/docs/legal/` ändern.
2. Änderung in `privacy.html` oder `terms.html` übernehmen.
3. Englische Fassung in `privacy-english.html` oder `terms-english.html` nachziehen.
4. Datum in allen geänderten Fassungen und in diesem README aktualisieren.
5. Seiten lokal prüfen, dann auf `main` veröffentlichen.

Lokale Vorschau unter <http://localhost:8000>:

```bash
python3 -m http.server 8000
```

## Veröffentlichung

GitHub Pages liefert den Branch `main` aus dem Hauptverzeichnis aus. Jeder Push auf `main` geht automatisch live.

## Kontakt

Fragen zur App oder zum Datenschutz: [resavo.app/support.html](https://resavo.app/support.html)

© 2026 Maximilian Mayr. Alle Rechte vorbehalten.
