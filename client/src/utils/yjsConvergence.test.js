import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';

describe('Yjs isolated document convergence', () => {
  it('converges two independent documents after concurrent edits', () => {
    // Arrange
    const docA = new Y.Doc();
    const docB = new Y.Doc();
    const textA = docA.getText('monaco');
    const textB = docB.getText('monaco');

    textA.insert(0, 'Hello World');
    Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));

    // Act: concurrent edits before syncing
    textA.insert(6, 'CodeSync ');
    textB.insert(11, '!');

    const deltaForA = Y.encodeStateAsUpdate(docB, Y.encodeStateVector(docA));
    const deltaForB = Y.encodeStateAsUpdate(docA, Y.encodeStateVector(docB));
    Y.applyUpdate(docA, deltaForA);
    Y.applyUpdate(docB, deltaForB);

    // Assert
    expect(textA.toString()).toBe('Hello CodeSync World!');
    expect(textB.toString()).toBe('Hello CodeSync World!');
  });
});
