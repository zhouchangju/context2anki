import { describe, expect, it } from 'vitest';
import { actionPosition } from '../src/entrypoints/content/position';

describe('AI trigger position', () => {
  it('anchors around the pointer-up coordinate instead of the selection visual edge', () => {
    expect(actionPosition({ x: 188, y: 220 }, { width: 1800, height: 900 })).toEqual({ left: 167, top: 226 });
  });

  it('keeps the trigger inside the viewport near an edge', () => {
    expect(actionPosition({ x: 1, y: 258 }, { width: 320, height: 260 })).toEqual({ left: 8, top: 210 });
  });
});
