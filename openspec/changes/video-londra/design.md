## Context

Motivazione in `proposal.md`. Requisiti in `specs/`. Vincoli: consegna il 12/12/2026, circa 9 giorni di lavoro; stack JavaScript Vanilla, HTML e CSS, senza framework; account GitHub `jager83` con piano gratuito, quindi repo pubblico per usare Pages; Lorella apre la pagina su un Motorola Android con Chrome.

## Goals / Non-Goals

**Goals**
- Una sola fonte di verità per l'animazione, che serve sia per l'anteprima sia per la generazione dell'MP4.
- Ogni fotogramma riproducibile al pixel.
- Rigenerazione rapida dopo ogni ritocco: una scena sola, il provino.

**Non-Goals**
- Animazione eseguita dal vivo nella pagina pubblicata: la pagina mostra solo l'MP4.
- Riuso dopo il 12/12, versioni per altri formati, sottotitoli, altre lingue.
- Sincronia automatica con i battiti del brano: i tempi delle scene si scrivono a mano dopo l'ascolto.

## Decisions

### D1. SVG con `render(t)` puro, non animazioni CSS o Web Animations

Una funzione `render(t)` imposta gli attributi degli elementi SVG per l'istante `t` e non ha altro stato. La timeline (`src/lib/timeline.js`) è un elenco `{ id, start, duration, render }`: trova la scena e le passa il tempo locale.
- **Perché**: la generazione fotogramma per fotogramma richiede di poter mostrare un istante qualsiasi, in qualsiasi ordine. Le animazioni CSS dipendono dall'orologio del browser.
- **Alternative**: Web Animations API con `currentTime` (si può fissare, ma lo stato si sparge tra molti oggetti `Animation`); canvas 2D (ombre e grana della carta più laboriose, testo meno nitido).

### D2. Passo uno: tempo arrotondato e tremolio con seme fisso

`src/lib/stopmotion.js` espone:
- `step(t, fps = 12)`: arrotonda `t` al passo di posa;
- `jitter(seed, tStep, ampiezza)`: rumore pseudo-casuale deterministico (mulberry32 con il seme derivato da elemento e passo).

Ogni scena calcola le pose su `step(t)`, quindi due fotogrammi a 30 fps nello stesso passo sono identici.
- **Alternative**: `Math.random()` (non riproducibile).

### D3. Sagoma snodata come gruppo SVG gerarchico

`src/lib/puppet.js` crea per persona un gruppo `<g>` con i pezzi annidati (busto, testa, braccia, avambracci, gambe), ognuno con il suo perno. Una posa è un oggetto `{ x, y, scale, angoli: { testa, bracioSx, … }, viso: 1|2 }`. Le scene interpolano tra pose chiave dentro il passo uno.
- Il viso è un PNG trasparente già scontornato (`private/visi/<id>-<n>.png`) con il filtro adesivo: bordo crema e ombra. Lo produce `npm run visi` (`tools/visi.mjs` più `tools/scontorna.swift`). Apple Vision trova i visi, la maschera della persona viene intersecata con un ovale morbido attorno alla testa, il risultato è un quadrato centrato sul viso. Tutto in locale, le foto non escono dal Mac.
- Pezzi in tinta unita uniti da fermacampioni dorati, ciascuno con un bordo crema sottile: la bambola di carta. Niente dettagli sui vestiti.
- **Alternative**: sagome intere ruotate in blocco (meno espressive, si perde l'effetto fermacampioni).

### D4. Stile carta come filtri SVG condivisi

`src/lib/paper.js` definisce una volta sola in `<defs>`:
- la palette pastello `P`;
- l'ombra del cartoncino per i piani a strati (`feDropShadow`);
- il bordo adesivo e il bordo dei pezzi (`feMorphology` sulla sagoma);
- lo strappo per le lettere ritagliate e i nastri (`feTurbulence` più `feDisplacementMap`);
- la grana (canvas statico in `multiply`).

I titoli sono lettere ritagliate da riviste (`ritagli()`). Ogni scena è composta da piani di carta sovrapposti (`src/lib/paesaggio.js`: colline, nuvole, sole a cerchi, onde, skyline).

Gli elementi li usano con `filter="url(#…)"`. Grana e ombra sono statiche, quindi non tremolano tra un fotogramma e l'altro.

### D5. Generazione con Puppeteer e ffmpeg

`render.mjs`:
1. Controlla che esistano l'MP3, le prime foto e `ffmpeg`, e che il taglio sia valido. In caso contrario esce con un codice diverso da zero e un messaggio.
2. Avvia un server statico minimo su `127.0.0.1` con il modulo `http` di Node.
3. Apre `src/anteprima.html?cattura` con un viewport 1080×1920 e `deviceScaleFactor` 1.
4. Attende il caricamento delle immagini, poi per ogni fotogramma `i` chiama `window.render(i / 30)` e salva lo screenshot PNG in una cartella temporanea.
5. Con ffmpeg compone i PNG e l'estratto dell'MP3 (`-ss`, `-t`, `afade` in entrata e in uscita), con `libx264`, `-pix_fmt yuv420p`, `-crf` regolabile, `aac`, `-movflags +faststart`.

Le opzioni sono `--scena <id>` (output separato `out/scena-<id>.mp4`) e `--provino` (un fotogramma al secondo, poi `ffmpeg tile` in `out/provino.png` con il secondo scritto sopra ogni riquadro).
- **Alternative**: `MediaRecorder` in tempo reale (perde fotogrammi, l'audio va fuori sincrono); registrazione dello schermo (qualità e dimensioni non controllabili).

### D6. Configurazione separata dal codice

- `config.json`: `audio.file`, `audio.inizio`, `audio.fine`, `audio.fadeIn`, `audio.fadeOut`, `fps`, `larghezza`, `altezza`, `slug`.
- `src/famiglia.json`: per persona `nome`, `foto1` con `viso1`, `foto2` facoltativa con `viso2` (indice del viso da sinistra nella foto), `colore`, `gambe`, `abito`, `altezza`.
- Le durate delle scene stanno nella timeline, accanto al codice delle scene, perché cambiano insieme al loro contenuto.

### D7. Struttura del repo e cosa si pubblica

```
src/lib/          timeline, stopmotion, puppet, paper
src/scene/        01-apertura.js … 07-biglietto.js
src/anteprima.html
src/famiglia.json
config.json
render.mjs
test/             node --test
docs/index.html   radice vuota e neutra
docs/<slug>/      index.html + video.mp4: unica cosa servita
private/          foto e MP3, in .gitignore
out/              PNG temporanei, scene, provino, in .gitignore
```

- Pages viene servito da `main` nella cartella `/docs`.
- `src/famiglia.json` punta a `private/…`, quindi i percorsi delle foto sono nel repo ma le foto no.
- `slug` è una stringa casuale generata una volta sola.

### D8. Pagina regalo senza librerie

`docs/<slug>/index.html` contiene CSS e JS in linea. Il `<video>` ha `playsinline`, `preload="metadata"` e un `poster` estratto dal primo fotogramma.
- Al tocco: aggiunge la classe che fa strappare il pacchetto, poi `video.play()`. Se il video non è pronto mostra un'attesa e riprova su `canplay`. Su `error` mostra «Riprova».
- Su `ended`: il video resta sull'ultimo fotogramma e compare «Riguarda».
- Il QR in SVG si genera una volta con `npx qrcode -t svg` e viene salvato in `out/qr.svg`, fuori dal repo.

### D9. Test

`node --test`, senza browser:
- timeline continua, ordine delle scene, durata totale tra 100 e 115 s, Londra ad almeno il 40%;
- `step` e `jitter` deterministici e tenuti dentro il passo;
- validazione del taglio audio e dei file mancanti (funzioni pure estratte da `render.mjs`).

Il controllo visivo avviene con il provino e l'anteprima. La prova finale si fa su un Android vero, con `docs/` servita in rete locale e poi con il QR su Pages.

## Risks / Trade-offs

- [Mancano 9 giorni e ci sono 7 scene] → Ordine di lavoro: base tecnica e generazione, poi le scene in ordine di importanza (biglietto, festa, Londra, apertura, volo, valigia). Ogni scena deve funzionare anche in versione semplice, poi si arricchisce.
- [Foto non ancora disponibili] → Visi segnaposto in SVG finché non arrivano. Quale viso prendere si indica in `famiglia.json`, poi `npm run visi`.
- [Punti di taglio e "secondo ritornello" ignoti finché manca l'MP3] → Tempi in `config.json` e nella timeline, regolabili dopo l'ascolto. Se il ritornello cade tardi si sposta l'inizio del taglio.
- [MP4 oltre i 50 MB] → Si alza `-crf`. Le superfici di carta a colori pieni si comprimono bene; la grana invece pesa, e se serve si riduce.
- [Repo pubblico con i visi delle bambine e un brano protetto] → Online solo dall'11/12, `noindex`, percorso casuale, rimozione con `gh repo delete` dopo il compleanno. Rischio accettato da Roberto.
- [Lentezza degli screenshot di Puppeteer] → Circa 3150 fotogrammi, stimati in alcuni minuti. Per i ritocchi si usano `--scena` e `--provino`.
- [Filtri SVG pesanti in cattura] → La grana si calcola una volta sola come immagine di sfondo, non per ogni elemento.

## Migration Plan

1. Entro il 10/12: video definitivo, prova su Android in rete locale.
2. 11/12: `gh repo create jager83/regalo-londra --public`, push, Pages attivo su `main:/docs`. Prova dell'indirizzo pubblico e del QR da un telefono fuori dalla rete di casa.
3. 12/12: consegna.
4. Dopo il compleanno, su indicazione di Roberto: `gh repo delete jager83/regalo-londra`. La cartella locale resta.

## Open Questions

- Deciso con Roberto: taglio da 0:00 a 1:55 con sfumata finale di 6 s, il secondo ritornello parte a 1:05 e lì comincia `londra-scorre` (apertura 14, valigia 14, volo 12, pop-up 25, scorre 25, festa 12, biglietto 13).
