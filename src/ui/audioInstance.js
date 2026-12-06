// Instance audio tunggal, dipisah dari main.js supaya tidak ada circular import.
import AudioManager from './AudioManager.js';

export const audio = new AudioManager();
export default audio;
