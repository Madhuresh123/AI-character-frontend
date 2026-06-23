'use client';

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  useId,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';
import { validateMessageContent } from '@/utils/validation';

export interface MessageInputProps {
  /** Callback when user sends a message. Receives trimmed content. */
  onSend: (content: string) => void;
  /** Whether the input is disabled externally (e.g. credits exhausted, loading). */
  disabled: boolean;
  /** Maximum character limit for message content. */
  maxLength: number; // 2000
  /** Placeholder text for the textarea. */
  placeholder?: string;
}

/** Imperative handle exposed to parent components via ref. */
export interface MessageInputHandle {
  /** Call when message send completes (success or error). Re-enables input. */
  handleSendComplete: () => void;
  /** Call when a 429 rate limit is received. Disables for 10 seconds with countdown. */
  handleRateLimit: () => void;
}

/**
 * MessageInput — Chat textarea with validation, character count, rate-limit handling.
 *
 * Features:
 * - Auto-growing textarea
 * - Character count display (current/max)
 * - Send button disabled when invalid or disabled prop
 * - Disables input during message flight; re-enables on response/timeout
 * - Handles 429 rate limit: disables for 10 seconds with countdown
 * - Keyboard: Enter to send, Shift+Enter for new line
 * - Accessible: label, aria-describedby for character count
 */
export const MessageInput = forwardRef<MessageInputHandle, MessageInputProps>(
  function MessageInput(
    { onSend, disabled, maxLength = 2000, placeholder = 'Type a message...' },
    ref
  ) {
    const [content, setContent] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [rateLimitCountdown, setRateLimitCountdown] = useState(0);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const inputId = useId();
    const charCountId = useId();
    const validationId = useId();

    // Validation
    const trimmedLength = content.trim().length;
    const validation = validateMessageContent(content);
    const isOverLimit = trimmedLength > maxLength;
    const isEmpty = trimmedLength === 0;

    // Combined disabled state
    const isRateLimited = rateLimitCountdown > 0;
    const isDisabled = disabled || isSending || isRateLimited;
    const canSend = validation.valid && !isDisabled;

    // Auto-grow textarea
    const adjustHeight = useCallback(() => {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
      }
    }, []);

    useEffect(() => {
      adjustHeight();
    }, [content, adjustHeight]);

    // Cleanup countdown on unmount
    useEffect(() => {
      return () => {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
        }
      };
    }, []);

    /**
     * Start the 10-second rate limit countdown.
     */
    const startRateLimitCountdown = useCallback(() => {
      setRateLimitCountdown(10);
      setIsSending(false);

      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }

      countdownTimerRef.current = setInterval(() => {
        setRateLimitCountdown((prev) => {
          if (prev <= 1) {
            if (countdownTimerRef.current) {
              clearInterval(countdownTimerRef.current);
              countdownTimerRef.current = null;
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }, []);

    /**
     * Handle form submission — validate, send, manage flight state.
     */
    const handleSend = useCallback(() => {
      if (!canSend) return;

      const trimmed = content.trim();
      if (trimmed.length === 0 || trimmed.length > maxLength) return;

      setIsSending(true);
      setContent('');
      onSend(trimmed);
    }, [canSend, content, maxLength, onSend]);

    /**
     * Notify component that sending is complete (success or error).
     * Re-enables the input.
     */
    const handleSendComplete = useCallback(() => {
      setIsSending(false);
    }, []);

    /**
     * Handle rate limit (429) response.
     */
    const handleRateLimit = useCallback(() => {
      startRateLimitCountdown();
    }, [startRateLimitCountdown]);

    // Expose imperative methods to parent via ref
    useImperativeHandle(ref, () => ({
      handleSendComplete,
      handleRateLimit,
    }), [handleSendComplete, handleRateLimit]);

    /**
     * Keyboard handler: Enter to send, Shift+Enter for new line.
     */
    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSend();
        }
      },
      [handleSend]
    );

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setContent(e.target.value);
      },
      []
    );

    // Character count color
    const charCountColor = isOverLimit
      ? 'text-destructive'
      : trimmedLength > maxLength * 0.9
        ? 'text-yellow-500'
        : 'text-muted-foreground';

    return (
      <div className="flex flex-col gap-2 w-full">
        <label htmlFor={inputId} className="sr-only">
          Message input
        </label>

        <div className="relative flex items-end gap-2">
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            id={inputId}
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={isRateLimited ? `Rate limited (${rateLimitCountdown}s)` : placeholder}
            disabled={isDisabled}
            rows={1}
            aria-describedby={`${charCountId} ${!validation.valid && !isEmpty ? validationId : ''}`.trim()}
            aria-invalid={!validation.valid && !isEmpty ? true : undefined}
            className={cn(
              'flex-1 resize-none rounded-lg border bg-background px-4 py-3 text-sm',
              'placeholder:text-muted-foreground',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
              'disabled:cursor-not-allowed disabled:opacity-50',
              'min-h-[44px] max-h-[200px] overflow-y-auto',
              isOverLimit && 'border-destructive focus-visible:ring-destructive',
              isRateLimited && 'border-yellow-500/50'
            )}
          />

          {/* Send button */}
          <Button
            type="button"
            size="icon"
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send message"
            className="shrink-0 h-[44px] w-[44px]"
          >
            <Send className="size-4" />
          </Button>
        </div>

        {/* Footer: validation message, character count, rate limit notice */}
        <div className="flex items-center justify-between px-1">
          <div className="flex-1">
            {/* Validation error */}
            {!validation.valid && !isEmpty && (
              <p
                id={validationId}
                className="text-xs text-destructive"
                role="alert"
              >
                {validation.errors.content}
              </p>
            )}

            {/* Rate limit countdown */}
            {isRateLimited && (
              <p className="text-xs text-yellow-500" role="status" aria-live="polite">
                Too many requests. Retry in {rateLimitCountdown}s
              </p>
            )}
          </div>

          {/* Character count */}
          <span
            id={charCountId}
            className={cn('text-xs tabular-nums', charCountColor)}
            aria-label={`${trimmedLength} of ${maxLength} characters`}
          >
            {trimmedLength}/{maxLength}
          </span>
        </div>
      </div>
    );
  }
);

export default MessageInput;
