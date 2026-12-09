export type Brand = 'roku' | 'samsung' | 'lg';

export type Tv = { brand: Brand; ip: string };

export type Key =
  | 'power' | 'volUp' | 'volDown' | 'mute'
  | 'up' | 'down' | 'left' | 'right' | 'ok'
  | 'back' | 'home';

export type Remote = {
  send(key: Key): Promise<void>;
  close(): void;
};
