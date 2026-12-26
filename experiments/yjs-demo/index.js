import * as Y from 'yjs';

// 1. Create two independent Y.Doc instances (simulating User A and User B).
const docA = new Y.Doc();
const docB = new Y.Doc();

// 2. Get the shared Y.Text named 'code' from each document.
const textA = docA.getText('code');
const textB = docB.getText('code');

// 3. User A writes the initial text and syncs it to User B.
textA.insert(0, 'Hello World');
const initialUpdate = Y.encodeStateAsUpdate(docA);
Y.applyUpdate(docB, initialUpdate);

console.log('--- Initial Sync ---');
console.log('User A:', textA.toString());
console.log('User B:', textB.toString());

// 4. Concurrent offline/parallel edits BEFORE syncing:
// User A inserts "CodeSync " after "Hello " (index 6)
// User B appends "!" at the end (index 11)
textA.insert(6, 'CodeSync ');
textB.insert(11, '!');

console.log('\n--- After Concurrent Edits (Before Sync) ---');
console.log('User A:', textA.toString());
console.log('User B:', textB.toString());

// 5. Exchange only missing updates using State Vectors (delta sync):
const vectorA = Y.encodeStateVector(docA);
const vectorB = Y.encodeStateVector(docB);

// What B has that A is missing, and what A has that B is missing:
const deltaForA = Y.encodeStateAsUpdate(docB, vectorA);
const deltaForB = Y.encodeStateAsUpdate(docA, vectorB);

console.log('\n--- Encoded Delta Sizes (bytes) ---');
console.log('Delta A -> B:', deltaForB.byteLength, 'bytes');
console.log('Delta B -> A:', deltaForA.byteLength, 'bytes');

// 6. Apply each other's updates:
Y.applyUpdate(docA, deltaForA);
Y.applyUpdate(docB, deltaForB);

console.log('\n--- After Sync (Converged!) ---');
console.log('User A:', textA.toString());
console.log('User B:', textB.toString());
console.log('Equal?:', textA.toString() === textB.toString());

// 7. Apply the same update again to prove idempotency (safe duplicates):
Y.applyUpdate(docA, deltaForA);
console.log('\n--- After Applying Duplicate Update to User A ---');
console.log('User A:', textA.toString());
