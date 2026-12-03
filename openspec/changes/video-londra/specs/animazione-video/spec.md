## Purpose

Definisce contenuto e resa dell'animazione paper-cut del regalo: scene, sagome della famiglia con i visi veri, stile a passo uno, durata e formato.

## ADDED Requirements

### Requirement: Formato e durata

L'animazione SHALL essere verticale 1080×1920 a 30 fotogrammi al secondo e durare tra 1:40 e 1:55.

#### Scenario: Formato del fotogramma
- **WHEN** si genera un qualsiasi fotogramma
- **THEN** l'immagine misura 1080×1920 pixel

#### Scenario: Durata totale
- **WHEN** si somma la durata di tutte le scene
- **THEN** il totale è compreso tra 100 e 115 secondi

### Requirement: Sequenza delle scene

L'animazione SHALL comporsi di 7 scene in quest'ordine: apertura, valigia, volo, Londra pop-up, Londra che scorre, festa e annuncio, biglietto. Le scene MUST susseguirsi senza buchi né sovrapposizioni, e le due scene di Londra insieme MUST durare almeno il 40% del totale.

#### Scenario: Ordine e continuità
- **WHEN** si legge l'elenco delle scene
- **THEN** ogni scena inizia esattamente dove finisce la precedente, nell'ordine indicato, e la prima inizia a 0

#### Scenario: Peso di Londra
- **WHEN** si sommano le durate di "Londra pop-up" e "Londra che scorre"
- **THEN** il risultato è almeno il 40% della durata totale

#### Scenario: Tempo fuori intervallo
- **WHEN** si chiede il fotogramma a un tempo negativo o oltre la fine
- **THEN** si ottiene rispettivamente il primo o l'ultimo fotogramma, senza errori

### Requirement: Contenuto delle scene

Ogni scena SHALL mostrare il contenuto concordato: nei primi 3 secondi il cartello «Alza il volume» con l'altoparlante, poi casa e titolo «Per Lorella»; valigia che si riempie di oggetti londinesi; aereo di carta con i visi ai finestrini; Londra che si apre come un libro pop-up (Big Ben, bus rosso, cabina telefonica, Tower Bridge); Londra che scorre in parallasse dietro la famiglia che cammina; festa con «Buon compleanno Lorella! Nel 2027 si va a Londra»; carta d'imbarco finale.

#### Scenario: Londra che scorre
- **WHEN** è in corso la scena "Londra che scorre"
- **THEN** almeno due piani di illustrazioni di carta di Londra scorrono a velocità diverse dietro le quattro sagome

#### Scenario: Annuncio
- **WHEN** è in corso la scena "festa e annuncio"
- **THEN** è leggibile il testo «Buon compleanno Lorella! Nel 2027 si va a Londra»

### Requirement: Biglietto finale

L'ultima scena SHALL mostrare una carta d'imbarco di carta con passeggeri Roberto, Lorella, Giulia e Silvia, destinazione London e data «quando vuoi tu», che resta visibile fino all'ultimo fotogramma.

#### Scenario: Ultimo fotogramma
- **WHEN** si guarda l'ultimo fotogramma del video
- **THEN** si vede il biglietto completo con i quattro nomi, «London» e «quando vuoi tu»

### Requirement: Sagome della famiglia

L'animazione SHALL raffigurare quattro sagome di carta snodate a bambola, con testa, busto, braccia e gambe uniti da fermacampioni e vestiti in tinta unita, in proporzione: Roberto 100%, Lorella 92%, Giulia 72%, Silvia 58%. I vestiti MUST essere blu navy per Roberto, rosso corallo per Lorella, azzurro per Giulia e rosa per Silvia.

#### Scenario: Proporzioni
- **WHEN** le quattro sagome stanno in piedi sulla stessa linea
- **THEN** le loro altezze rispettano le proporzioni indicate

### Requirement: Visi fotografici

Ogni sagoma SHALL avere come testa il viso di una foto vera, scontornato lungo i capelli e il viso e incollato come adesivo con bordo crema di carta. Ogni persona MAY avere una seconda espressione, usata nella scena "festa e annuncio". Senza seconda foto MUST restare la prima.

#### Scenario: Seconda espressione presente
- **WHEN** una persona ha la seconda foto ed è in corso la scena "festa e annuncio"
- **THEN** la sagoma mostra la seconda espressione

#### Scenario: Seconda espressione assente
- **WHEN** una persona non ha la seconda foto
- **THEN** la sagoma mostra la prima foto in tutte le scene, senza errori

#### Scenario: Viso scelto nella foto di gruppo
- **WHEN** si indica nella configurazione della famiglia la foto e quale viso prendere, contando da sinistra, e si esegue `npm run visi`
- **THEN** il viso scelto viene scontornato in locale, centrato, e la sagoma lo usa senza ritoccare la foto

#### Scenario: Viso non ancora scontornato
- **WHEN** si genera il video e manca il viso scontornato di una persona
- **THEN** la generazione si ferma e indica la persona e il comando `npm run visi`

### Requirement: Movimento a passo uno

Il movimento SHALL imitare l'animazione a passo uno: le pose MUST cambiare circa 12 volte al secondo restando ferme nei fotogrammi intermedi, e ogni posa MUST avere un leggero tremolio. Lo stesso istante MUST dare sempre la stessa immagine.

#### Scenario: Posa tenuta
- **WHEN** si generano due fotogrammi consecutivi che cadono nello stesso passo di posa
- **THEN** le due immagini sono identiche

#### Scenario: Riproducibilità
- **WHEN** si genera due volte il fotogramma dello stesso istante
- **THEN** le due immagini sono identiche, tremolio compreso

### Requirement: Stile paper-cut

Ogni elemento SHALL sembrare cartoncino ritagliato: colori pieni, bordi netti, ombra proiettata sullo strato sottostante e una leggera grana della carta. Le illustrazioni di Londra MUST essere disegnate nello stesso stile, senza foto.

#### Scenario: Sfondo di Londra
- **WHEN** compare un monumento di Londra
- **THEN** è un'illustrazione di carta con ombra, non una fotografia
