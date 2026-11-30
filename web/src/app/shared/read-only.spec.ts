import { describe, expect, it } from 'vitest';
import { allowsArrange, allowsPlacing, eventImagePath, friendImagePath, imageUrlPath } from './read-only';

describe('read-only mode', () => {
  it('never allows arranging when read-only, whatever the page asks for', () => {
    expect(allowsArrange(true, true)).toBe(false);
    expect(allowsArrange(false, true)).toBe(false);
  });

  it('keeps arranging for the own room', () => {
    expect(allowsArrange(true, false)).toBe(true);
    expect(allowsArrange(false, false)).toBe(false);
  });

  it('does not start placing a bottle when read-only', () => {
    expect(allowsPlacing(true)).toBe(false);
    expect(allowsPlacing(false)).toBe(true);
  });
});

describe('image paths', () => {
  it('addresses own images by id and friends images by path', () => {
    expect(imageUrlPath('3f2b')).toBe('/api/images/3f2b');
    expect(imageUrlPath(friendImagePath('u1', 'w1', 'label'))).toBe('/api/friends/u1/wines/w1/images/label');
  });

  it('builds the paths for wine images and feed images', () => {
    expect(friendImagePath('u 1', 'w1', 'back')).toBe('/api/friends/u%201/wines/w1/images/back');
    expect(eventImagePath('u1', 'e1')).toBe('/api/friends/u1/events/e1/image');
  });
});
