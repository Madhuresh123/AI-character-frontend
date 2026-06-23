import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, QueryProvider } from '@/queries';

describe('queryKeys', () => {
  describe('characters', () => {
    it('should return base key for all characters', () => {
      expect(queryKeys.characters.all).toEqual(['characters']);
    });

    it('should return list key with pagination params', () => {
      expect(queryKeys.characters.list(1, 20)).toEqual([
        'characters',
        'list',
        { page: 1, pageSize: 20 },
      ]);
    });

    it('should return detail key with character id', () => {
      expect(queryKeys.characters.detail('abc-123')).toEqual([
        'characters',
        'detail',
        'abc-123',
      ]);
    });
  });

  describe('chats', () => {
    it('should return base key for all chats', () => {
      expect(queryKeys.chats.all).toEqual(['chats']);
    });

    it('should return list key with pagination params', () => {
      expect(queryKeys.chats.list(2, 10)).toEqual([
        'chats',
        'list',
        { page: 2, pageSize: 10 },
      ]);
    });

    it('should return messages key with session id and page', () => {
      expect(queryKeys.chats.messages('session-1', 3)).toEqual([
        'chats',
        'messages',
        'session-1',
        { page: 3 },
      ]);
    });
  });

  describe('credits', () => {
    it('should return base key for credits', () => {
      expect(queryKeys.credits.all).toEqual(['credits']);
    });
  });
});

describe('QueryProvider', () => {
  function TestConsumer() {
    const client = useQueryClient();
    const defaults = client.getDefaultOptions();
    return (
      <div>
        <span data-testid="stale-time">{String(defaults.queries?.staleTime)}</span>
        <span data-testid="gc-time">{String(defaults.queries?.gcTime)}</span>
        <span data-testid="retry">{String(defaults.queries?.retry)}</span>
      </div>
    );
  }

  it('should provide a QueryClient to children', () => {
    render(
      <QueryProvider>
        <TestConsumer />
      </QueryProvider>,
    );

    expect(screen.getByTestId('stale-time')).toHaveTextContent('60000');
    expect(screen.getByTestId('gc-time')).toHaveTextContent('600000');
    expect(screen.getByTestId('retry')).toHaveTextContent('3');
  });
});
