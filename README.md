# Plenair.be

Wat gebeurt er in de Kamer, het Vlaams Parlement en het Europees Parlement? Plenair.be bundelt stemmingen, wetsvoorstellen, vragen, zittingen, leden en ministers. Elk dossier heeft een eigen pagina, van indiening over commissie tot plenaire vergadering, met links naar de officiële bronnen.

De site is één HTML-bestand, met een klein bestand per extra taal. Er is geen server of database nodig.

*Plenair.be is an independent overview of votes, bills and questions in the Belgian Chamber, the Flemish Parliament and, for the Belgian members, the European Parliament. The interface is available in Dutch, French, German and English.*

## Zelf bouwen

Je hebt alleen [Python](https://www.python.org/) 3.12 of nieuwer nodig. De gegevens zitten erbij.

```sh
python bron/build.py --html
```

Open daarna `uit/Plenair.html` in je browser.

## Testen

De tests draaien op Windows met [Node.js](https://nodejs.org/) en Microsoft Edge.

```sh
npm install
npm test
```

Alles samen duurt enkele minuten. Geef namen mee om er maar enkele te draaien: `node bron/test.js beelden week leden`.

## Gegevens bijwerken

De scripts die nieuwe gegevens ophalen, hebben extra pakketten nodig:

```sh
pip install -r requirements.txt
```

De ruwe bronbestanden zitten niet in deze map. Hoe je die ophaalt, hoe het automatisch verversen werkt en welk bestand wat doet, staat in [bron/README.md](bron/README.md). Haal ze beleefd op: de scripts wachten 5 seconden tussen twee aanvragen aan dekamer.be en 2 seconden bij het Europees Parlement.

De paden `parlement/site/bron` in die uitleg zijn hier gewoon `bron`. Geef `weekpost.js` een doelmap mee, anders komen de beelden naast deze map terecht:

```sh
node bron/weekpost.js 2026-w51 weekpost
```

## Vertalen

Alle vaste teksten staan in `bron/talen.txt`, in blokken van vier regels: Nederlands, Frans, Duits, Engels. Verbeteringen zijn welkom.

## Opmerkingen of een fout gezien?

Stuur ons gerust een privébericht (DM):

- [Instagram](https://www.instagram.com/plenair.be/)
- [Facebook](https://www.facebook.com/profile.php?id=61596847297787)
- [TikTok](https://www.tiktok.com/@plenair.be)

Zet er liefst een link bij naar de pagina, het officiële verslag of de dossierfiche.

*Comments or corrections? Send us a direct message on Instagram, Facebook or TikTok.*

## Met dank aan

- **Partijgedrag België** ([partijgedrag.be](https://partijgedrag.be/), [GitHub](https://github.com/partijgedrag)). De vragen in de Kamer komen uit hun open dataset [dekamer-data](https://github.com/partijgedragbe/dekamer-data), onder CC BY 4.0. We namen geen code over.
- De Kamer, het Vlaams Parlement, het Europees Parlement en Eurostat, voor hun open gegevens.

Alle bronnen en voorwaarden staan in [NOTICE.md](NOTICE.md).

## Licentie

De code valt onder de licentie in [LICENSE](LICENSE). Voor de gegevens, de naam en het logo gelden andere regels: zie [NOTICE.md](NOTICE.md).

Dit is een onafhankelijk project, niet van of goedgekeurd door de Kamer, het Vlaams Parlement of het Europees Parlement.