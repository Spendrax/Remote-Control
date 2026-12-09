export type Brand = 'roku' | 'samsung' | 'lg' | 'androidtv' | 'firetv' | 'vizio' | 'sony';

export type Tv = { brand: Brand; ip: string };

export type Key =
  | 'power' | 'volUp' | 'volDown' | 'mute'
  | 'up' | 'down' | 'left' | 'right' | 'ok'
  | 'back' | 'home';

export type Remote = {
  send(key: Key): Promise<void>;
  close(): void;
};

/** Shows a question to the user (a PIN on the TV, a pre-shared key…) and resolves with their answer. */
export type Ask = (question: string) => Promise<string>;
