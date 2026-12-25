import Module from 'node:module';
import assert from 'node:assert/strict';

const originalRequire = Module.prototype.require;
Module.prototype.require = function(id) {
  if (id === 'vscode') {
    return {
      window: { state: { focused: false }, createOutputChannel: () => ({ appendLine: () => {} }) },
      workspace: { getConfiguration: () => ({ get: (key, def) => def }) },
      ThemeIcon: class {},
    };
  }
  return originalRequire.apply(this, arguments);
};

const { RollingPromptBuffer, PROMPT_BUFFER_MAX_CHARS } = await import('../out/terminal.js');
const pattern = /allow this action\? \(y\/n\)/i;

// A prompt split across two chunks matches neither chunk alone, but
// matches the buffered text.
{
  const buffer = new RollingPromptBuffer();
  assert.equal(pattern.test(buffer.append('Allow this action? (y/')), false);
  assert.equal(pattern.test(buffer.append('n)')), true);
}

// A prompt contained in a single chunk still matches.
{
  const buffer = new RollingPromptBuffer();
  assert.equal(pattern.test(buffer.append('Allow this action? (y/n)')), true);
}

// Ordinary output never matches, even across chunks.
{
  const buffer = new RollingPromptBuffer();
  assert.equal(pattern.test(buffer.append('compiling module a')), false);
  assert.equal(pattern.test(buffer.append('compiling module b')), false);
}

// Clearing after a match stops the same prompt firing again on the
// next chunk.
{
  const buffer = new RollingPromptBuffer();
  assert.equal(pattern.test(buffer.append('Allow this action? (y/')), false);
  assert.equal(pattern.test(buffer.append('n)')), true);
  buffer.clear();
  assert.equal(pattern.test(buffer.append('done')), false);
}

// Separate executions keep separate buffers: text must not join
// across buffers.
{
  const a = new RollingPromptBuffer();
  const b = new RollingPromptBuffer();
  assert.equal(pattern.test(a.append('Allow this action? (y/')), false);
  assert.equal(pattern.test(b.append('n)')), false);
}

// Only the last PROMPT_BUFFER_MAX_CHARS characters are retained.
{
  const buffer = new RollingPromptBuffer();
  buffer.append('x'.repeat(PROMPT_BUFFER_MAX_CHARS + 50));
  const combined = buffer.append('y');
  assert.equal(combined.length, PROMPT_BUFFER_MAX_CHARS + 1);
}

console.log('testRollingPromptBuffer: PASSED');
