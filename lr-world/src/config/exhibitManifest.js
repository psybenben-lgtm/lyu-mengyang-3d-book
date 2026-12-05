const cards = import.meta.glob('./exhibits/*.js', { eager: true, import: 'default' });

export const exhibitCards = Object.values(cards).sort((a, b) => a.order - b.order);

const palettes = new Map(exhibitCards.map(({ stage, palette }) => [stage.kind, palette]));
export const exhibitPalette = kind => palettes.get(kind);