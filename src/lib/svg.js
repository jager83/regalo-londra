// Creazione di elementi SVG.

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const FONT = "'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";

export const set = (node, attrs) => {
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};

export const el = (tag, attrs = {}, parent = null) => {
  const node = set(document.createElementNS(SVG_NS, tag), attrs);
  parent?.append(node);
  return node;
};

export const text = (content, attrs, parent) => {
  const node = el('text', attrs, parent);
  node.textContent = content;
  return node;
};
