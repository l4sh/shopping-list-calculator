import type { Lang } from './types';

const en = {
  appName: 'Shopping list calculator',
  startShopping: 'Start shopping',
  noSessions: 'No shopping sessions yet.',
  noStore: 'No store',
  sessions: 'Sessions',
  language: 'Language',
  back: 'Back',
  sessionSettings: 'Session settings',
  estimate: 'Estimate',
  estimateReturn: 'Estimate return',
  itemName: 'Item',
  price: 'Price',
  quantity: 'Quantity',
  items: 'Items',
  invalidQuantity: 'Not a valid quantity',
  invalidValue: 'Check the quantity and price',
  newItemName: 'New item',
  addItem: 'Add item',
  unnamedItem: 'Unnamed item',
  invalidPrice: 'Not a valid price',
  unconfirmed: 'Unconfirmed',
  itemActions: 'Actions for {name}',
  markUnconfirmed: 'Mark unconfirmed',
  markConfirmed: 'Mark confirmed',
  returnItem: 'Return',
  undoReturn: 'Undo return',
  delete: 'Delete',
  cancel: 'Cancel',
  done: 'Done',
  ok: 'OK',
  returned: 'Returned',
  confirmDeleteItemTitle: 'Delete this item?',
  confirmDeleteItemBody: '“{name}” will be removed from this session.',
  confirmReturnTitle: 'Return this item?',
  confirmReturnBody: '“{name}” moves to the returned list and leaves the estimate.',
  confirmUndoReturnTitle: 'Undo this return?',
  confirmUndoReturnBody: '“{name}” moves back to the cart and counts in the estimate again.',
  store: 'Store',
  searchStores: 'Search or type a new store',
  createStore: 'Create',
  noMatchingStores: 'No matching stores.',
  date: 'Date',
  description: 'Description',
  optional: 'optional',
  deleteSession: 'Delete session',
  confirmDeleteSessionTitle: 'Delete this session?',
  confirmDeleteSessionBody: 'The session and its {count} items will be removed.',
  cartAfterReturn: 'Cart after return',
  toReturn: 'To return',
  applyReturn: 'Apply return',
  selectToReturn: 'Select the items to return.',
  nothingInCart: 'The cart is empty.',
  exportData: 'Export',
  importData: 'Import',
  backupNote: 'Data stays on this device. Export a copy to keep a backup.',
  importInvalid: 'This file is not a shopping sessions export.',
  importNewer: 'This file comes from a newer version of the app. Update the app and try again.',
  importNothing: 'This file has no sessions or stores.',
  importTitle: 'Import this file?',
  importAdd: 'Add {sessions} sessions and {stores} stores.',
  importReplace: 'Replace {sessions} sessions and {stores} stores that are already here.',
  importButton: 'Import',
  importDone: 'Import complete.',
  loadNewer:
    'The saved data comes from a newer version of the app. Nothing was changed. Close and reopen the app to update.',
  loadCorrupt: 'The saved data could not be read. A copy was kept and the app started empty.',
  loadLocked:
    'The saved data could not be read, and there is no room to keep a copy. Nothing was changed. Free up browser storage for this site and reopen the app.',
  storageUnavailable:
    'This browser does not allow the app to save data. You can use it, but nothing will be kept after closing.',
  saveFailed: 'The last change could not be saved. Browser storage may be full. Export a copy to keep your data.',
  importChanged: 'The data changed while the import was waiting. Nothing was imported. Try again.',
  unconfirmedCount: '{n} unconfirmed',
  withoutPriceCount: '{n} without price',
  itemCount: '{n} items',
  itemCountOne: '1 item',
};

export type Key = keyof typeof en;

const es: Record<Key, string> = {
  appName: 'Calculadora de compras',
  startShopping: 'Empezar a comprar',
  noSessions: 'Aún no hay sesiones de compra.',
  noStore: 'Sin tienda',
  sessions: 'Sesiones',
  language: 'Idioma',
  back: 'Volver',
  sessionSettings: 'Ajustes de la sesión',
  estimate: 'Estimado',
  estimateReturn: 'Estimar devolución',
  itemName: 'Artículo',
  price: 'Precio',
  quantity: 'Cantidad',
  items: 'Artículos',
  invalidQuantity: 'Cantidad no válida',
  invalidValue: 'Revisa la cantidad y el precio',
  newItemName: 'Nuevo artículo',
  addItem: 'Agregar artículo',
  unnamedItem: 'Artículo sin nombre',
  invalidPrice: 'Precio no válido',
  unconfirmed: 'Por confirmar',
  itemActions: 'Acciones para {name}',
  markUnconfirmed: 'Marcar por confirmar',
  markConfirmed: 'Marcar confirmado',
  returnItem: 'Devolver',
  undoReturn: 'Deshacer devolución',
  delete: 'Eliminar',
  cancel: 'Cancelar',
  done: 'Listo',
  ok: 'Aceptar',
  returned: 'Devueltos',
  confirmDeleteItemTitle: '¿Eliminar este artículo?',
  confirmDeleteItemBody: '«{name}» se quitará de esta sesión.',
  confirmReturnTitle: '¿Devolver este artículo?',
  confirmReturnBody: '«{name}» pasa a la lista de devueltos y sale del estimado.',
  confirmUndoReturnTitle: '¿Deshacer esta devolución?',
  confirmUndoReturnBody: '«{name}» vuelve al carrito y cuenta otra vez en el estimado.',
  store: 'Tienda',
  searchStores: 'Busca o escribe una tienda nueva',
  createStore: 'Crear',
  noMatchingStores: 'Ninguna tienda coincide.',
  date: 'Fecha',
  description: 'Descripción',
  optional: 'opcional',
  deleteSession: 'Eliminar sesión',
  confirmDeleteSessionTitle: '¿Eliminar esta sesión?',
  confirmDeleteSessionBody: 'Se quitarán la sesión y sus {count} artículos.',
  cartAfterReturn: 'Carrito tras devolver',
  toReturn: 'A devolver',
  applyReturn: 'Aplicar devolución',
  selectToReturn: 'Elige los artículos a devolver.',
  nothingInCart: 'El carrito está vacío.',
  exportData: 'Exportar',
  importData: 'Importar',
  backupNote: 'Los datos se quedan en este dispositivo. Exporta una copia como respaldo.',
  importInvalid: 'Este archivo no es una exportación de sesiones de compra.',
  importNewer:
    'Este archivo viene de una versión más nueva de la app. Actualiza la app e inténtalo de nuevo.',
  importNothing: 'Este archivo no tiene sesiones ni tiendas.',
  importTitle: '¿Importar este archivo?',
  importAdd: 'Agregar {sessions} sesiones y {stores} tiendas.',
  importReplace: 'Reemplazar {sessions} sesiones y {stores} tiendas que ya están aquí.',
  importButton: 'Importar',
  importDone: 'Importación completa.',
  loadNewer:
    'Los datos guardados vienen de una versión más nueva de la app. No se cambió nada. Cierra y vuelve a abrir la app para actualizarla.',
  loadCorrupt: 'No se pudieron leer los datos guardados. Se guardó una copia y la app empezó vacía.',
  loadLocked:
    'No se pudieron leer los datos guardados y no hay espacio para guardar una copia. No se cambió nada. Libera espacio del navegador para este sitio y vuelve a abrir la app.',
  storageUnavailable:
    'Este navegador no permite que la app guarde datos. Puedes usarla, pero nada se conservará al cerrarla.',
  saveFailed:
    'No se pudo guardar el último cambio. El almacenamiento del navegador puede estar lleno. Exporta una copia para conservar tus datos.',
  importChanged: 'Los datos cambiaron mientras la importación esperaba. No se importó nada. Inténtalo de nuevo.',
  unconfirmedCount: '{n} por confirmar',
  withoutPriceCount: '{n} sin precio',
  itemCount: '{n} artículos',
  itemCountOne: '1 artículo',
};

const dicts: Record<Lang, Record<Key, string>> = { en, es };

export function translate(lang: Lang, key: Key, params: Record<string, string | number> = {}): string {
  return dicts[lang][key].replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`));
}

const dateFormatters = new Map<Lang, Intl.DateTimeFormat>();

/** Format a YYYY-MM-DD calendar date without shifting it through UTC. */
export function formatDate(date: string, lang: Lang): string {
  let f = dateFormatters.get(lang);
  if (!f) {
    f = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    dateFormatters.set(lang, f);
  }
  const [y, m, d] = date.split('-').map(Number);
  return f.format(new Date(y, m - 1, d));
}
