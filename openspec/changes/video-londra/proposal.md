## Why

Il 12/12/2026 è il compleanno di Lorella e il regalo è un viaggio a Londra nel 2027, non ancora prenotato. Serve un modo di annunciarlo che sia esso stesso un regalo: un video di circa 1:45 sulle note di London Calling (The Clash), in stile paper-cut a passo uno, con la famiglia come sagome di carta con i visi veri, aperto da Lorella con un QR code che porta a una pagina su GitHub Pages.

## What Changes

- Animazione paper-cut in SVG e JavaScript Vanilla: 7 scene (apertura, valigia, volo, Londra pop-up, Londra che scorre, festa e annuncio, biglietto), circa 1:45, formato verticale 9:16.
- Quattro sagome di carta snodate (Roberto, Lorella, Giulia 9 anni, Silvia 5 anni) con il viso preso da foto vere, due espressioni per persona.
- Movimento "a passo uno": pose tenute per più fotogrammi e un leggero tremolio, come cartoncini spostati a mano.
- Generazione di un MP4 1080×1920 sincronizzato con un estratto tagliato del brano.
- Pagina regalo pubblicata su GitHub Pages: schermata d'ingresso con "Tocca per aprire il tuo regalo", video a tutto schermo, biglietto finale e "Riguarda".
- QR code in SVG da stampare, che punta alla pagina.
- Pubblicazione a tempo: online l'11/12/2026, repo eliminato dopo il compleanno.

## Capabilities

### New Capabilities

- `animazione-video`: contenuto e resa dell'animazione: scene e loro ordine, sagome e visi, stile paper-cut a passo uno, durata e formato.
- `generazione-video`: produzione dell'MP4 a partire dall'animazione e dall'audio: riproducibilità, taglio audio, formato del file, cosa entra nel repo.
- `pagina-regalo`: la pagina web che Lorella apre dal QR: ingresso, riproduzione, fine, privacy di base.

### Modified Capabilities

Nessuna: progetto nuovo.

## Impact

- Nuovo repo `jager83/regalo-londra`, pubblico durante la finestra di pubblicazione.
- Dipendenze solo di sviluppo: `puppeteer` (npm) e `ffmpeg` (Homebrew). La pagina pubblicata non usa librerie.
- Materiale privato (foto originali, MP3 completo) fuori dal repo.
- Il video contiene i visi delle bambine e un brano protetto da copyright: esposizione limitata a pochi giorni, uso privato.
