// Stellingen voor de stemtest: [dossier, stelling, toelichting].
// Elke stelling is op 24/12/2026 vergeleken met de tekst waarover de plenaire vergadering stemde.
// Een nieuwe stelling? Lees de aangenomen tekst (niet alleen de samenvatting), formuleer wat er verandert zonder oordeel,
// en kies een stemming waarbij de fracties verdeeld waren. Een dossier zonder stemming met namen valt vanzelf weg.
const statements={
 1:[
  ['K1590','Winkels mogen openblijven tot 21 uur en hoeven niet langer één dag per week te sluiten.','Dat geldt voor de meeste winkels. Voor onder meer nachtwinkels blijven aparte regels bestaan.'],
  ['K1789','Een ziekteattest voor langdurig zieken geldt hoogstens één jaar, en ze worden minstens om de vier jaar op gesprek gevraagd.','Voor zeer ernstige aandoeningen is zo’n gesprek niet nodig. De premie voor werkgevers bij wie een langdurig zieke opnieuw begint te werken, stijgt.'],
  ['K1538','Jaren met werkloosheid, brugpensioen of een landingsbaan tellen maar tot een maximum mee voor het pensioen van werknemers.','Het maximum daalt van 40 % van de loopbaan (geboren tussen 1961 en 1964) tot 20 % (geboren vanaf 1968). Ziekte en zorgverlof vallen er niet onder.'],
  ['K1721','Wie een leefloon krijgt, moet een begeleidingstraject van het OCMW volgen.','Er zijn uitzonderingen om gezondheids- of billijkheidsredenen. Een verslaving geldt niet als reden om het traject te weigeren.'],
  ['K1591','De politie mag een woning binnengaan om iemand zonder verblijfsrecht op te halen, als een onderzoeksrechter dat toestaat.','Dat kan alleen bij iemand die niet meewerkt aan een uitwijzing en die een gevaar vormt voor de openbare orde of de nationale veiligheid. Bij minderjarigen kan het niet.'],
  ['K1640','Een minderjarige die alleen in België aankomt, krijgt binnen vijftien werkdagen een voogd.','Het gaat om jongeren uit het buitenland die hier geen ouders of voogd hebben. Bij uitzonderlijk veel aanvragen kunnen er tien werkdagen bij komen. Voogden krijgen beroepsgeheim.'],
  ['K1613','Bepaalde veroordeelden krijgen automatisch een enkelband, om overvolle gevangenissen te ontlasten.','Het gaat om een tijdelijke regeling voor wie hoogstens nog achttien maanden moet uitzitten. Onder meer veroordeelden voor drugsfeiten zijn uitgesloten.'],
  ['K0042','Abortus kan tot achttien weken na de bevruchting, zonder verplichte wachttijd van zes dagen.','Nu ligt de grens op twaalf weken. Het voorstel haalt abortus ook volledig uit het strafrecht.'],
  ['K1698','Bij overheidsbedrijven zoals de NMBS en bpost moet minstens een derde van de directie van een ander geslacht zijn dan de rest.','Ook voor het Rekenhof komt er een quotum. Het ontwerp zet daarnaast een Europese richtlijn over beursgenoteerde bedrijven om.'],
  ['K1596','Bedrijven met hoogstens duizend werknemers of 450 miljoen euro omzet moeten geen duurzaamheidsverslag meer publiceren.','Een Europese richtlijn laat lidstaten toe om die bedrijven nu al vrij te stellen.'],
  ['K1611','Zelfstandigen mogen elk jaar meer opzijzetten voor hun aanvullend pensioen.','De maximale bijdrage stijgt van 8,17 naar 8,50 % van het inkomen. Ook sommige zelfstandigen in bijberoep mogen voortaan meedoen.'],
  ['K1295','Ook wie ouder is dan 75, moet de identiteitskaart om de tien jaar vernieuwen.','Voor 75-plussers was een kaart dertig jaar geldig. Kaarten van dertig jaar die al uitgereikt waren, blijven geldig.']
 ],
 2:[
  ['D1850232','In de kinderopvang gaan gezinnen voor die minstens vier vijfde werken of een opleiding naar werk volgen.','Ook broertjes, zusjes en pleegkinderen krijgen voorrang. De tekst zette die regel terug in het decreet, nadat hij er door een fout uit verdwenen was.'],
  ['D2013803','Studenten vanaf 30 jaar krijgen geen studietoelage meer, en je moet minstens 54 studiepunten opnemen om er een te krijgen.','Er zijn uitzonderingen, bijvoorbeeld voor werkstudenten, bij een functiebeperking en in het diplomajaar. Het decreet bespaart ook op kinderdagverblijven en voor- en nabewaking in Brussel.'],
  ['D2085204','De aparte centra voor deeltijds onderwijs verdwijnen en gaan op in gewone secundaire scholen.','Het decreet voert ook een minimumaantal leerlingen in per studierichting. Blijft een richting er ook na een gedoogjaar onder, dan wordt ze in principe afgebouwd.'],
  ['D2020965','Steinerscholen mogen in het basisonderwijs met eigen minimumdoelen werken in plaats van de algemene.','De doelen worden als gelijkwaardig erkend. Een commissie van deskundigen gaf vooraf advies.'],
  ['D2045200','Sociale huurders die kunnen werken, moeten meewerken met de VDAB. Doen ze dat niet, dan stijgt hun huur.','Er zijn uitzonderingen voor onder meer ziekte, een ernstige handicap en mantelzorg. Het decreet vraagt van sociale huurders ook een hoger niveau Nederlands.'],
  ['D1978989','Tegen eind 2042 komen er 50.000 sociale huurwoningen bij, verdeeld over de gemeenten.','Een gemeente die duidelijk te weinig doet, moet een deel van de onbebouwde gronden van de overheid daarvoor gebruiken.'],
  ['D1998393','Vlaanderen voert de Europese CO₂-prijs in op brandstof voor het wegverkeer en voor de verwarming van gebouwen.','De verplichting komt van Europa. Het decreet legt de basis; de regering werkt de regels verder uit.'],
  ['D1998423','Vrachtwagens die meer CO₂ uitstoten, betalen een hogere kilometerheffing.','Tot nu hield het tarief rekening met luchtvervuiling en geluid, maar niet met CO₂.'],
  ['D2016885','Producenten van producten die vaak als zwerfvuil eindigen, betalen mee voor het opruimen.','Hun bijdrage gaat via een nieuw Vlaams fonds naar onder meer gemeenten.'],
  ['D2031157','De regels voor de uitvoer van wapens worden eenvoudiger en sluiten nauwer aan bij de Europese regels.','Op sommige punten was Vlaanderen strenger dan Europa. Uitvoer blijft in principe afhangen van een vergunning.'],
  ['D2013807','Loopbaancheques maken plaats voor een digitaal krediet van zes uur loopbaanbegeleiding.','Wie werkt, kan daarmee rechtstreeks naar een geregistreerde loopbaanbegeleider. Het kan zolang er budget is.'],
  ['D2026559','Wie voor de Vlaamse overheid, een gemeente of een school werkt, mag opvragen wat mannen en vrouwen er gemiddeld verdienen voor gelijkwaardig werk.','De werkgever moet ook de loonkloof in de organisatie meedelen en mag kandidaten niet vragen wat ze nu verdienen.']
 ]
};
