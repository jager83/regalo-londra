// Ordine e durate delle scene. Una scena disegnata sostituisce il suo cartello.
import { cartello } from './cartello.js';
import { festa } from './06-festa.js';
import { biglietto } from './07-biglietto.js';

export const scenes = [
  cartello('apertura', 12, 'Apertura', '#bfe3f0'),
  cartello('valigia', 12, 'Valigia', '#f6e7d7'),
  cartello('volo', 10, 'Volo', '#8ecae6'),
  cartello('londra-popup', 18, 'Londra pop-up', '#d8e2dc'),
  cartello('londra-scorre', 25, 'Londra che scorre', '#cfe1f2'),
  festa,
  biglietto,
];

export const LONDRA = ['londra-popup', 'londra-scorre'];
