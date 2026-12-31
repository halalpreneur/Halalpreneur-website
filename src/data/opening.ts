// The first weeks: how Home speaks to founders before there are many businesses.

/** With fewer live businesses than this, Home speaks to founders first. From here on it is the normal Home, by itself. */
export const enoughShops = 10;
/** The first businesses get "One of the first 50" on their page and their pictures. */
export const firstPlaces = 50;

/** "For investors" comes into the main menu when this many founders are open to an introduction. Before that it is in the footer and in Me. */
export const enoughOpenFounders = 10;

export const isEarly = (placeNo: number) => placeNo > 0 && placeNo <= firstPlaces;
