// Ordine e durate delle scene. Una scena disegnata sostituisce il suo cartello.
import { cartello } from './cartello.js';
import { apertura } from './01-apertura.js';
import { volo } from './03-volo.js';
import { londraPopup } from './04-londra-popup.js';
import { londraScorre } from './05-londra-scorre.js';
import { festa } from './06-festa.js';
import { biglietto } from './07-biglietto.js';

export const scenes = [
  apertura,
  cartello('valigia', 12, 'Valigia', '#f6e7d7'),
  volo,
  londraPopup,
  londraScorre,
  festa,
  biglietto,
];

export const LONDRA = ['londra-popup', 'londra-scorre'];
