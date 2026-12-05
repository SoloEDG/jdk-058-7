export const batchColor = (batch: number) => {
  const hues = [168, 204, 302, 36, 12, 268, 88, 326, 188, 226, 48, 140];
  return `hsl(${hues[(batch - 1) % hues.length]} 72% 66%)`;
};
export const INK = { bright: '#96eed4', amber: '#f1c589', muted: '#9bbbbf', edge: '#29434c', dim: '#5e848c', pale: '#def0ee' };
