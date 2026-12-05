const registrations = import.meta.glob('./exhibits/*.js', { eager: true, import: 'default' });
const adapters = new Map(Object.values(registrations).map(adapter => [adapter.id, adapter]));

export const exhibitAdapter = id => adapters.get(id);