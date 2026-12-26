# Plenair.be

De site is één bestand, `../uit/Plenair.html`, met daarnaast een klein bestand per extra taal. Dubbelklikken volstaat om ze te bekijken, zonder server. Alleen de links naar de bronnen en de video’s hebben internet nodig.

## Welke pagina staat waar?

| Pagina | Bestand |
|---|---|
| Startpagina en zoeken over alles | `home.js`, `home.css` |
| Wie vormt de regering, en de uitslag van een stemming per fractie | `stemhal.js`, `stemhal.css` |
| Menu, kruimelpad, tekstgrootte en “Over Plenair” | `wegwijs.js`, `wegwijs.css` |
| Weekoverzicht en weekposts | `week.js`, `week.css` |
| Vragen, vraagstellers en cijfers | `app.js` |
| Stemmingen | `parliament.js`, `dossier.js` |
| Eigen pagina van een dossier, stemming of vraag | `fiche.js`, `fiche.css` |
| Wie stemt met wie, afwijkende stemmen en de ranglijst | `gedrag.js` |
| Stemtest | `stemtest.js`, met de stellingen in `stellingen.js` |
| Wetsvoorstellen, ontwerpen en commissies | `wetgeving.js` |
| Zittingen, thema’s en leden | `explore.js`, met de zetels in `zetels.js` |
| Ministers | `ministers.js` |
| Europa | `eu.js`, `europa.js`, `europa.css` |
| Begroting | `begroting.js`, met de geldkaart in `geldkaart.js` en de opmaak in `geld.css` |
| Jouw begroting | `eigen.js`, met de domeinen in `eigenPosten` |
| Taalkeuze | `talen.js` |
| Winterdecor | `winter.js`, `winter.css` |
| Opmaak | `site.css`, `explore.css` en `schoon.css` als algemene lagen |
| Icoon in het tabblad | `icoon.svg`, `favicon.ico`, `apple-touch-icon.png` |
| Beeld bij gedeelde links | `deel.png` |

`index.html` is het sjabloon met het menu en de tekst van “Over Plenair”. De links naar de sociale media staan er twee keer in: `herofollow` (startpagina) en `followband` (onderaan elke pagina). “Een fout melden” neemt de kanalen uit `followband` over, zonder YouTube: daar bestaan geen privéberichten.

Het winterdecor verschijnt vanzelf van december tot en met februari. De lezer kan de sneeuw uitzetten met de knop op de startpagina. Wil je het decor weg, haal dan de regel met `classList.add('winter')` uit `index.html`.

## Bouwen en testen

- `python build.py --html` bouwt de site opnieuw met de gegevens die er al zijn. Dat duurt enkele seconden.
- `node parlement/site/bron/test.js` (vanuit de projectmap) controleert de gebouwde site in Edge. Geef een map mee voor schermbeelden en namen van tests om er maar enkele te draaien: `test.js beelden stemtest fiche`. Verdeel de tests zo over meerdere opdrachten, want alles samen duurt lang.
- De tests rekenen onder meer de percentages bij “Wie stemt met wie?”, de uitslag van de stemtest, de afwijkende stemmen en de ranglijst na, los van de code van de site. `gekozen` opent elke pagina uit `gekozen.txt`. `talen`, `talenbreed`, `taalcijfers` en `taalzoeken` doen hetzelfde in het Frans, Duits en Engels. Enkele inhoudstests verwijzen naar week 51 van 2026.
- Bouw niet terwijl `ververs.lock` in gebruik is. Pas je de opmaak aan, dan wacht het automatisch verversen tot je zelf gebouwd hebt, hoogstens drie uur.

## Wat je zelf bijwerkt

Alles hieronder gaat niet vanzelf. `python koppen.py` toont welke koppen, vertalingen en Europese titels nog ontbreken.

- **Korte koppen** (`koppen.js`). Een nieuw dossier krijgt de officiële titel tot er een kop bij komt. Lees eerst de titel en de samenvatting: een kop zegt neutraal wat er verandert, zonder oordeel, in hoogstens 75 tekens.
- **Vertaalde koppen** (`titels.txt`). Vier regels per kop: Nederlands, Frans, Duits, Engels. De eerste regel is letterlijk de kop uit `koppen.js`. Ontbreekt de vertaling, dan toont de site de Franse titel van de Kamer of anders de Nederlandse.
- **Gekozen dossiers** (`gekozen.txt`). Dossiers die de gewone selectie niet haalt, maar die toch een eigen pagina krijgen, bijvoorbeeld voor een post: oudere voorstellen en resoluties. Zet het dossiernummer op een eigen regel, en het nummer van het plenaire verslag (`ip` en drie cijfers) als dat ouder is dan verslag 130. Draai daarna `sources.py gekozen`, `laws.py`, `samenvatting.py`, `indexdata.py`, `dossiers.py` en `build.py --html`. Schrijf ook een korte kop met vertaling. Deze dossiers tellen niet mee in het weekoverzicht, de ranglijst en “Wie stemt met wie?”.
- **Europese titels** (`europa-titels.json`), per stemnummer. Zonder korte titel gebruikt de site de officiële Nederlandse titel.
- **Stellingen van de stemtest** (`stellingen.js`). Lees de aangenomen tekst, niet alleen de samenvatting. Kies stemmingen waar de fracties verdeeld waren. Een stelling zonder stemming met namen valt vanzelf weg.
- **Ministers** (`ministers.js`). Pas de lijst en `governments` aan bij een wissel of een nieuwe regering.
- **Ledenlijst** (map `ref`, daarna `python indexdata.py`). Wijzig ook de datum in `index.html` en `explore.js`. De Belgische leden van het Europees Parlement komen vanzelf mee.
- **Vlaamse begroting** (`begroting.js`). De bedragen staan vast in `flemish` en in `budgetData`. De cijfers van Eurostat komen vanzelf mee, een keer per week.

## Talen

De site bestaat in het Nederlands, Frans, Duits en Engels. De lezer kiest bovenaan. Een link als `plenair.be/?taal=fr` opent meteen de Franse versie. Wie Nederlands leest, laadt niets extra.

| Bestand | Inhoud |
|---|---|
| `talen.txt` | alle vaste teksten, in blokken van vier regels |
| `titels.txt` | de korte koppen van de dossiers |
| `zoekwoorden.txt` | zoekwoorden, zodat wie “Rente” typt ook “pensioen” vindt |
| `eurovoc.txt` | trefwoorden bij de dossiers, uit EuroVoc |
| `vragen-fr.json`, `samenvattingen-fr.json` | officiële Franse titels en samenvattingen, gemaakt door `build.py` en `samenvatting.py` |

- Wijzig je een Nederlandse zin in de code, pas dan ook de eerste regel van dat blok in `talen.txt` aan. Anders blijft de zin in de andere talen Nederlands. De test `talen` meldt dat.
- `{n}` staat voor een getal, `{d}` voor een datum, `{x}` voor vrije tekst. Een stuk met een link of een vet woord staat tussen `<0>` en `</0>`. Gebruik die tekens in elke taal.
- Teksten uit de parlementen blijven in de taal van de bron. De Kamer publiceert veel in het Nederlands en het Frans, het Vlaams Parlement enkel in het Nederlands.

## Europa

- `ep.py` weet welke bestanden er nodig zijn en verkleint de antwoorden van het Europees Parlement. Ze staan in de map `ep`. `python ep.py --haal` vult die map aan.
- `europa.py` maakt er `europa.json` van: hoofdstemmingen met de stem van elke Belg, wijzigingen, dossiers met hun verloop, debatten, commissies en de kalender.
- We tonen de stemmingen vanaf januari 2026. Dat jaar staat als `START` in `ep.py`.

## Automatisch verversen

- `automatisch.ps1` zet een geplande taak in Windows aan (Plenair site verversen): elk half uur tussen 7 en 23 uur, en twee minuten na het aanmelden. De pc moet aanstaan. `-Minuten 60` wijzigt het ritme, `-Status` toont de laatste beurt, `-Uit` zet alles uit.
- Elke beurt draait `ververs.py --kort`: nieuwe Kamerverslagen, de lopende Vlaamse maand, nieuwe dossiernummers, nieuwe Europese stemmingen en de dossiers die aan de beurt zijn. Wat de laatste drie weken bewoog, komt elke 4 uur terug. Wat stilligt elke 12 uur, wat af is elke week. Ook oudere plenaire verslagen komen elke week terug: de Kamer vervangt de voorlopige versie na enkele maanden door de definitieve. `stand.json` onthoudt wanneer elk bestand laatst nagekeken is. `python ververs.py` zonder `--kort` doet alles wat nog loopt in één keer.
- `net.py` wacht tussen twee aanvragen: 5 seconden bij dekamer.be en 2 seconden bij het Europees Parlement. Het haalt alleen op wat veranderd is. Weigert een parlement, dan stopt het script daar zes uur. Nooit omzeilen.
- Alleen bij echte wijzigingen wordt de site herbouwd, met de dossierpagina’s en de drie extra talen erbij. Verdwijnen er te veel gegevens of mislukt de proef in de browser, dan blijft de vorige versie staan. Loopt er alleen bij Europa iets mis, dan gaan de Kamer en het Vlaams Parlement gewoon door. Alles staat in `ververs.log`.
- Wordt een beurt afgebroken (pc uit, afgemeld), dan blijft `bezig.json` staan. De volgende beurt zet de oude gegevens terug uit `vorige/` en maakt het werk af.
- `versie.js` staat naast de site. `live.js` leest dat om de vijf minuten in een geopende pagina en herlaadt als er een nieuwe versie is en de lezer niet bezig is. Anders verschijnt de knop Vernieuwen.

## Online zetten

`Plenair-web.zip` bevat alles voor de webruimte: `index.html`, `versie.js`, de drie taalbestanden en de drie beelden. Er is geen database nodig.

`upload-instellen.ps1` bewaart eenmalig de FTP-gegevens van de hosting, versleuteld en alleen leesbaar met dit Windows-account. Daarna zet elke beurt een nieuwe versie online via `upload.ps1`, altijd over een versleutelde verbinding (FTPS). Zonder `upload.xml` gaat er niets online. Controleer na de eerste keer het certificaat voor plenair.be en www.plenair.be, en een directe link zoals `/#K1590`.

## Weekposts

- `node parlement/site/bron/weekpost.js 2026-w51` (vanuit de projectmap) maakt de beelden en bijschriften in `parlement/week/2026-w51/post/`.
- `week/<week>/post.json` bepaalt per beeld wat in de gecombineerde carrousel komt (cover, punten, stemming, lijst, nieuw, commissie, vragen, slot), met kop en uitleg. De cijfers komen uit de gegevens. Het resultaat staat in `post/upload/`. Voorbeeld: 2026-w51.
- Een week loopt van maandag tot en met zondag en heeft een vast adres: `#week-2026-w51`.
- Bij een voorstel tot verwerping betekent ja: het wetsvoorstel verwerpen. Site en beelden zeggen dat er telkens bij. In de stemtest en op beelden van één stemming zijn de stemmen omgedraaid, met een regel uitleg.

## Waar de gegevens vandaan komen

| Bestand | Inhoud | Gemaakt door |
|---|---|---|
| `data.js` | vragen | `build.py`, `kamer_vragen.py` |
| `laws.js` | dossiers, stappen, uitslagen, documenten, trefwoorden, Staatsblad | `laws.py` |
| `dossiers.json` | verloop, commissies, amendementen, sprekers en verwante dossiers; `k` betekent: komt uit `gekozen.txt` | `dossiers.py` |
| `indexdata.js` | leden, naamstemmingen, vergaderingen, begroting | `indexdata.py` |
| `commissies.json` | naam van de commissie per Kamervergadering | `kamer_commissies.py` |
| `samenvattingen.json` | samenvatting uit het officiële document | `samenvatting.py` |
| `europa.json` | alles over het Europees Parlement | `europa.py` |

`laws.py` verbetert zelf twee soorten tikfouten in de Kamerfiches: een stemming op een dag zonder zitting (dan geldt de dag van het verslag) en een publicatie in de toekomst (dan geldt het jaar van de wet). Elke verbetering staat in de uitvoer. Telt een uitslag in het verslag niet op tot het vermelde totaal, dan tonen we geen cijfers.

- Belgische Kamer van volksvertegenwoordigers, https://www.dekamer.be/
- Vlaams Parlement, https://www.vlaamsparlement.be/nl/parlementair-werk/dossiers/dossiers/open-data. Behandelde vragen per journaallijn.
- Europees Parlement, Open Data Portal, https://data.europarl.europa.eu/, onder https://creativecommons.org/licenses/by/4.0/. Aangepast: een selectie, verkleind en samengevoegd.
- EuroVoc, de meertalige woordenlijst van de Europese Unie, Publicatiebureau van de Europese Unie, https://op.europa.eu/en/web/eu-vocabularies
- Partijgedrag België, *Belgian Chamber of Representatives Open Data: questions and speeches*, versie 2026-11, https://doi.org/10.5281/zenodo.23956627 en https://github.com/partijgedragbe/dekamer-data. De samenstelling valt onder https://creativecommons.org/licenses/by/4.0/. Alleen onderwerpen en namen, zonder transcripties of schriftelijk gemarkeerde vragen.
- Bij elke Europese stemming staat een link naar https://howtheyvote.eu/, een onafhankelijke site met dezelfde stemmingen.
- Van partijgedrag.be zijn alleen ideeën en data gebruikt. De code daar valt onder GPL-3.0: neem ze niet over. Van openkamer.be zijn alleen ideeën gebruikt, geen teksten, data of code.

De selectie van dossiers is niet volledig. De telling van stemuitslagen en de lijst met gekoppelde leden kunnen verschillen. De fractie is die van de ledenlijst op de peildatum, niet die op de dag van de stemming. Details staan op de pagina Over Plenair.

## Alles van nul opbouwen

Alleen nodig bij een nieuwe zittingsperiode of een beschadigde map. Maak eerst een reservekopie. Je hebt Python 3.12 of nieuwer nodig, met `duckdb`, `lxml` en `pymupdf` (staan ook in `libs`).

```sh
git clone https://github.com/partijgedragbe/dekamer-data.git kamer
git -C kamer checkout eb64ecb133e4027a544118ebab5c641b1041bd3d
python build.py --refresh
python sources.py fed
python sources.py dossiers results
python sources.py gekozen
python laws.py
python sources.py reports
python extract.py
python laws.py
python samenvatting.py
python indexdata.py
python kamer_commissies.py
python dossiers.py
python ep.py --haal
python europa.py
python build.py
```

De vastgezette versie van `kamer` hoort bij de vermelding in `index.html`: werk ze samen bij. Pas voor een nieuwe zittingsperiode de bereiken en datums in `sources.py`, `laws.py` en `ververs.py` aan. Vergelijk de aantallen daarna met de vorige versie.

Bestanden in `ref` voor `indexdata.py`:

- `kamer.html` van https://www.dekamer.be/kvvcr/showpage.cfm?section=/depute&language=nl&rightmenu=right_depute&cfm=/site/wwwcfm/depute/cvlist54.cfm
- `vl.json` in XML-formaat van https://ws.vlpar.be/e/opendata/vv/huidige
- `vlmembers` van https://www.vlaamsparlement.be/nl/vlaamse-volksvertegenwoordigers-in-het-Vlaams-Parlement
- `eu.json`, `expense.json`, `tax.json`, `debt.json`, `volk.json` en `bbp.json` van Eurostat: `python geld.py --haal`. De adressen staan in `geld.py`.
