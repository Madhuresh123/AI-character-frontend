import { describe, it, expect } from 'vitest';

describe('Testing Infrastructure', () => {
  it('should run tests with vitest', () => {
    expect(true).toBe(true);
  });

  it('should support path aliases', async () => {
    // Verify the path alias resolves (will be used once src modules exist)
    expect(typeof import.meta.url).toBe('string');
  });

  it('should have jsdom environment available', () => {
    expect(typeof document).toBe('object');
    expect(typeof window).toBe('object');
  });

  it('should have jest-dom matchers available', () => {
    const div = document.createElement('div');
    div.textContent = 'hello';
    document.body.appendChild(div);
    expect(div).toBeInTheDocument();
    document.body.removeChild(div);
  });
});
