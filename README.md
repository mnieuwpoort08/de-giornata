# De Giornata

Een privémuseum waarin je elke dag een klein beetje wijzer wordt. 100 korte lessen over macht, renaissance, filosofie, grote denkers, wereldrijken van Ramses tot de Berlijnse Muur, *De heerser* van Machiavelli en kunst, elk met een eigen schilderij. De lessen volgen één verhaallijn in 14 hoofdstukken, van Ramses tot nu. Je loopt in 3D door je museum en bij elk nieuw werk valt het doek.

Er zijn drie manieren om hem te gebruiken. Ze delen dezelfde lessen en schilderijen uit de map `docs`.

## 1. Op je eigen computer (localhost)

Je hebt alleen [Node.js](https://nodejs.org) 18 of nieuwer nodig. Er hoeft niets geïnstalleerd te worden.

```
npm start
```

Open daarna http://localhost:4321.

**Raadkamer aanzetten (mag, hoeft niet):** kopieer `localhost/.env.voorbeeld` naar `localhost/.env` en vul je eigen Anthropic API-sleutel in. Elke vraag kost dan een klein bedrag. De sleutel blijft op je computer en komt niet op GitHub.

## 2. In de browser op je telefoon

De map `docs` is een gewone website, klaar voor GitHub Pages:

1. Ga in deze repository naar **Settings > Pages**.
2. Kies bij Source **Deploy from a branch**, dan `main` en `/docs`, en klik op **Save**.
3. Na een paar minuten staat de app op `https://<jouw-naam>.github.io/de-giornata/`.

Let op: met een gratis GitHub-account moet de repository daarvoor openbaar zijn, en iedereen met de link kan de site openen. Je voortgang en notities staan alleen in je eigen browser.

Zet de app op je beginscherm via het deelmenu (iPhone) of het browsermenu (Android).

In deze versie antwoordt de raadkamer niet zelf. Je kopieert je vraag en plakt die in Claude.

## 3. Giornata Kort, voor onderweg

**https://mnieuwpoort08.github.io/de-giornata/kort/**

Een app voor je telefoon: een museum in het donker, waar bij elk verhaal dat je leest een lamp aangaat. Tik op Begin en je zit in het eerste verhaal: een korte scène, een gok, de ontknoping, het hele verhaal en één zin om te onthouden. Je loopt een pad langs 100 schilderijen, met een quiz en een lijst met je eigen citaten. Werkt na de eerste keer ook zonder internet. Open de link op je telefoon en zet hem op je beginscherm.

De schilderijen hebben diepte: je lamp maakt echte schaduwen. De dieptekaarten (`docs/img/diepte-*.jpg`) zijn berekend met [MiDaS](https://github.com/isl-org/MiDaS) (MIT-licentie). Alle geluid wordt live gemaakt in `docs/kort/klank.js`.

De korte teksten staan in `bron/kort.teksten.js`. Na een wijziging: `node bron/kort.bouw.js`.

## Goed om te weten

- Voortgang wordt per browser bewaard. Met de code onderaan de pagina Museum neem je hem mee naar een ander apparaat.
- Voorlezen gebruikt de stem van je apparaat. Een Nederlandse stem klinkt het best.
- De stemmen in de raadkamer zijn verzonnen, geen echte citaten.
- De wandeling gebruikt [three.js](https://threejs.org) (MIT-licentie). De bron staat in `bron/wandeling.src.js`; bouwen kan met `npx esbuild bron/wandeling.src.js --bundle --minify --format=iife --global-name=WANDELING --outfile=docs/wandeling.js` na `npm i three esbuild`.
