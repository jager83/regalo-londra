// Ordine e durate delle scene. Una scena disegnata sostituisce il suo cartello.
import { cartello } from './cartello.js';
import { londraPopup } from './04-londra-popup.js';
import { festa } from './06-festa.js';
import { biglietto } from './07-biglietto.js';

export const scenes = [
  cartello('apertura', 12, 'Apertura', '#bfe3f0'),
  cartello('valigia', 12, 'Valigia', '#f6e7d7'),
  cartello('volo', 10, 'Volo', '#8ecae6'),
  londraPopup,
  cartello('londra-scorre', 25, 'Londra che scorre', '#cfe1f2'),
  festa,
  biglietto,
];

export const LONDRA = ['londra-popup', 'londra-scorre'];
