## Purpose

Definisce la pagina web che Lorella apre dal QR code sul telefono: ingresso, riproduzione del video, fine, accessibilità e privacy di base.

## ADDED Requirements

### Requirement: Schermata d'ingresso

La pagina SHALL aprirsi su una schermata in stile carta con un pacchetto regalo e il bottone «Tocca per aprire il tuo regalo», senza far partire nulla da sola. La schermata MUST comparire senza attendere il download del video.

#### Scenario: Apertura dal QR
- **WHEN** Lorella inquadra il QR e apre il link su Chrome per Android
- **THEN** vede subito la schermata d'ingresso, ferma, con il bottone

#### Scenario: Rete lenta
- **WHEN** la connessione è lenta
- **THEN** la schermata d'ingresso compare comunque prima che il video sia scaricato

### Requirement: Avvio del video

Al tocco del bottone la pagina SHALL far partire il video con l'audio, a tutto schermo verticale, dentro la pagina (`playsinline`).

#### Scenario: Tocco
- **WHEN** Lorella tocca il bottone
- **THEN** il pacchetto si apre e il video parte con l'audio, a tutto schermo nella pagina

#### Scenario: Video non ancora pronto
- **WHEN** il video non è ancora scaricabile al momento del tocco
- **THEN** la pagina mostra un'attesa in stile carta e il video parte appena possibile, senza un secondo tocco

#### Scenario: Errore di caricamento
- **WHEN** il video non si carica
- **THEN** la pagina mostra un messaggio in italiano con un bottone «Riprova»

### Requirement: Fine del video

A fine riproduzione la pagina SHALL lasciare visibile l'ultimo fotogramma, il biglietto, e mostrare il bottone «Riguarda» che riparte dall'inizio e il link «Scarica il video» che salva l'MP4 sul telefono.

#### Scenario: Riguarda
- **WHEN** il video finisce e Lorella tocca «Riguarda»
- **THEN** il video riparte dall'inizio con l'audio

#### Scenario: Scarica il video
- **WHEN** il video finisce e Lorella tocca «Scarica il video»
- **THEN** il telefono salva il file MP4 del video

### Requirement: Accessibilità

I bottoni della pagina SHALL essere raggiungibili da tastiera e avere un `aria-label` in italiano. Il video MUST avere un titolo accessibile. La pagina MUST dichiarare la lingua italiana.

#### Scenario: Lettore di schermo
- **WHEN** si naviga la pagina con un lettore di schermo
- **THEN** il bottone viene annunciato come «Tocca per aprire il tuo regalo» e il video con il suo titolo

### Requirement: Privacy di base

La pagina SHALL chiedere ai motori di ricerca di non indicizzarla e stare in un percorso non ovvio. La radice del sito MUST non rimandare alla pagina.

#### Scenario: Motori di ricerca
- **WHEN** un motore di ricerca legge la pagina
- **THEN** trova la direttiva `noindex`

#### Scenario: Radice del sito
- **WHEN** qualcuno apre la radice del sito GitHub Pages
- **THEN** non trova link né riferimenti alla pagina del regalo

### Requirement: QR code

SHALL esistere un QR code in SVG che apre l'indirizzo pubblico della pagina.

#### Scenario: Scansione
- **WHEN** si inquadra il QR stampato con la fotocamera di un Android
- **THEN** si apre l'indirizzo della pagina del regalo

### Requirement: Pubblicazione a tempo

La pagina SHALL essere online dall'11/12/2026 e restarlo fino alla rimozione decisa da Roberto, che MUST togliere sia la pagina sia il repo.

#### Scenario: Rimozione
- **WHEN** Roberto chiede la rimozione dopo il compleanno
- **THEN** il repo viene eliminato e l'indirizzo della pagina non risponde più con il video
