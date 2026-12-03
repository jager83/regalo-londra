## Purpose

Definisce come si produce l'MP4 del regalo dall'animazione e dall'audio: file risultante, taglio del brano, riproducibilità, anteprima e protezione del materiale privato.

## ADDED Requirements

### Requirement: File video prodotto

Il comando di generazione SHALL produrre un MP4 H.264 (`yuv420p`) con audio AAC, 1080×1920, 30 fps, ottimizzato per partire prima del download completo (`faststart`), di dimensione inferiore a 50 MB.

#### Scenario: Generazione completa
- **WHEN** si lancia la generazione con foto, MP3 e configurazione presenti
- **THEN** nella cartella pubblicata compare `video.mp4` con quelle caratteristiche e durata pari a quella dell'animazione, con tolleranza di un fotogramma

#### Scenario: Riproducibile su Android
- **WHEN** si apre il file su Chrome per Android
- **THEN** video e audio partono e restano sincronizzati fino alla fine

### Requirement: Taglio dell'audio

L'audio SHALL essere l'estratto del brano tra un istante di inizio e uno di fine scritti nella configurazione, con dissolvenza in entrata e in uscita. Cambiare i due istanti MUST bastare a cambiare il taglio, senza toccare il codice.

#### Scenario: Taglio da configurazione
- **WHEN** si modificano inizio e fine del taglio nella configurazione e si rigenera
- **THEN** il video usa il nuovo estratto, con le dissolvenze

#### Scenario: Taglio non valido
- **WHEN** la fine è prima dell'inizio, oppure oltre la durata dell'MP3
- **THEN** la generazione si ferma con un messaggio che indica il valore sbagliato, senza produrre il video

### Requirement: File mancanti

La generazione SHALL verificare prima di iniziare che esistano l'MP3 e la prima foto di ogni persona, e che `ffmpeg` sia installato.

#### Scenario: Foto mancante
- **WHEN** manca la prima foto di una persona
- **THEN** la generazione si ferma subito con un messaggio che nomina la persona e il file atteso

#### Scenario: ffmpeg assente
- **WHEN** `ffmpeg` non è installato
- **THEN** la generazione si ferma subito indicando come installarlo

### Requirement: Generazione parziale

SHALL essere possibile generare una sola scena, per rivedere un ritocco senza rigenerare tutto il video.

#### Scenario: Una scena
- **WHEN** si lancia la generazione indicando una scena
- **THEN** si ottiene un video con solo quella scena e il relativo tratto di audio, senza sovrascrivere il video completo

### Requirement: Provino

SHALL essere possibile ottenere un'immagine unica con un fotogramma per ogni secondo dell'animazione, per controllarla tutta a colpo d'occhio.

#### Scenario: Provino
- **WHEN** si chiede il provino
- **THEN** si ottiene un'immagine con i fotogrammi in griglia, in ordine di tempo, ciascuno con il suo secondo indicato

### Requirement: Anteprima nel browser

SHALL esistere un'anteprima nel browser che riproduce l'animazione in tempo reale con l'audio tagliato e permette di spostarsi a un istante qualsiasi.

#### Scenario: Scorrere il tempo
- **WHEN** nell'anteprima si sposta la barra del tempo
- **THEN** compaiono il fotogramma e l'audio di quell'istante

### Requirement: Materiale privato fuori dal repo

Foto originali e MP3 completo MUST restare fuori dal repository. Nella cartella pubblicata MUST finire solo la pagina e il video finito.

#### Scenario: Commit
- **WHEN** si aggiungono al repo tutti i file del progetto
- **THEN** non risultano tracciati né le foto originali né l'MP3
