import { save } from './storage.js';

/**
 * Browser data to forget when a user signs out on this device.
 * The saved shipping address is personal; the cart and wishlist stay so a
 * shopper doesn't lose them (as on most stores).
 */
export function clearLocalUserData() {
  save('shipping', {});
}
