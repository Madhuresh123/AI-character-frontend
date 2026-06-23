import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { createRef } from 'react';
import { MessageInput, MessageInputHandle } from '@/components/chat/MessageInput';

describe('MessageInput', () => {
  const defaultProps = {
    onSend: vi.fn(),
    disabled: false,
    maxLength: 2000,
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders textarea, send button, and character count', () => {
    render(<MessageInput {...defaultProps} />);

    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
    expect(screen.getByText('0/2000')).toBeInTheDocument();
  });

  it('has an accessible label for the textarea', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    // The label is sr-only but associated via htmlFor
    expect(textarea).toHaveAccessibleName('Message input');
  });

  it('shows placeholder text', () => {
    render(<MessageInput {...defaultProps} placeholder="Say something..." />);

    expect(screen.getByPlaceholderText('Say something...')).toBeInTheDocument();
  });

  it('updates character count as user types', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });

    expect(screen.getByText('5/2000')).toBeInTheDocument();
  });

  it('disables send button when content is empty', () => {
    render(<MessageInput {...defaultProps} />);

    const sendBtn = screen.getByRole('button', { name: /send message/i });
    expect(sendBtn).toBeDisabled();
  });

  it('disables send button when content is whitespace only', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: '   \n\t  ' } });

    const sendBtn = screen.getByRole('button', { name: /send message/i });
    expect(sendBtn).toBeDisabled();
  });

  it('disables send button when content exceeds maxLength', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'a'.repeat(2001) } });

    const sendBtn = screen.getByRole('button', { name: /send message/i });
    expect(sendBtn).toBeDisabled();
  });

  it('shows validation error when content exceeds maxLength', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'a'.repeat(2001) } });

    expect(screen.getByRole('alert')).toHaveTextContent(/2000 characters or less/i);
  });

  it('enables send button with valid content', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello world' } });

    const sendBtn = screen.getByRole('button', { name: /send message/i });
    expect(sendBtn).not.toBeDisabled();
  });

  it('calls onSend with trimmed content when send button is clicked', () => {
    const onSend = vi.fn();
    render(<MessageInput {...defaultProps} onSend={onSend} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: '  Hello world  ' } });

    const sendBtn = screen.getByRole('button', { name: /send message/i });
    fireEvent.click(sendBtn);

    expect(onSend).toHaveBeenCalledWith('Hello world');
  });

  it('clears input after sending', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(textarea).toHaveValue('');
  });

  it('sends message on Enter key (without shift)', () => {
    const onSend = vi.fn();
    render(<MessageInput {...defaultProps} onSend={onSend} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    expect(onSend).toHaveBeenCalledWith('Hello');
  });

  it('does not send on Shift+Enter (allows new line)', () => {
    const onSend = vi.fn();
    render(<MessageInput {...defaultProps} onSend={onSend} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

    expect(onSend).not.toHaveBeenCalled();
  });

  it('disables textarea and send button when disabled prop is true', () => {
    render(<MessageInput {...defaultProps} disabled={true} />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();

    // Even with content, button should be disabled
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    const sendBtn = screen.getByRole('button', { name: /send message/i });
    expect(sendBtn).toBeDisabled();
  });

  it('disables input while message is in flight (isSending)', () => {
    const onSend = vi.fn();
    render(<MessageInput {...defaultProps} onSend={onSend} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    // After sending, textarea should be disabled (isSending = true)
    expect(textarea).toBeDisabled();
  });

  it('character count shows trimmed length', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: '  Hello  ' } });

    // Trimmed "Hello" = 5 chars
    expect(screen.getByText('5/2000')).toBeInTheDocument();
  });

  it('character count has aria-label for accessibility', () => {
    render(<MessageInput {...defaultProps} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hi' } });

    const charCount = screen.getByText('2/2000');
    expect(charCount).toHaveAttribute('aria-label', '2 of 2000 characters');
  });

  it('re-enables input when handleSendComplete is called via ref', () => {
    const ref = createRef<MessageInputHandle>();
    render(<MessageInput {...defaultProps} ref={ref} />);

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    // Now input should be disabled (sending)
    expect(textarea).toBeDisabled();

    // Simulate send complete
    act(() => {
      ref.current!.handleSendComplete();
    });

    expect(textarea).not.toBeDisabled();
  });

  it('disables for 10 seconds when handleRateLimit is called via ref', () => {
    const ref = createRef<MessageInputHandle>();
    render(<MessageInput {...defaultProps} ref={ref} />);

    act(() => {
      ref.current!.handleRateLimit();
    });

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
    expect(screen.getByText(/too many requests/i)).toBeInTheDocument();
    expect(screen.getByText(/retry in 10s/i)).toBeInTheDocument();
  });

  it('rate limit countdown decrements and re-enables after 10 seconds', () => {
    const ref = createRef<MessageInputHandle>();
    render(<MessageInput {...defaultProps} ref={ref} />);

    act(() => {
      ref.current!.handleRateLimit();
    });

    // Advance 5 seconds
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText(/retry in 5s/i)).toBeInTheDocument();

    // Advance remaining 5 seconds
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    const textarea = screen.getByRole('textbox');
    expect(textarea).not.toBeDisabled();
    expect(screen.queryByText(/too many requests/i)).not.toBeInTheDocument();
  });
});
