/** Minutes and seconds, as they stand beside the slider of a film. Apart from the films' data, which no browser needs. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
