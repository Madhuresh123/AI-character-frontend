import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CharacterCard,
  truncateDescription,
} from "@/components/characters/CharacterCard";
import { CharacterSkeleton, CharacterSkeletonGrid } from "@/components/characters/CharacterSkeleton";
import { CharacterGrid } from "@/components/characters/CharacterGrid";
import type { Character } from "@/types/character.types";
import type { PaginationMeta } from "@/types/credit.types";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock next/image
vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    onError,
    ...props
  }: {
    src: string;
    alt: string;
    onError?: () => void;
    [key: string]: unknown;
  }) => (
    <img
      src={src}
      alt={alt}
      onError={onError}
      data-testid="next-image"
      {...props}
    />
  ),
}));

const mockCharacter: Character = {
  id: "char-1",
  name: "Luna",
  description:
    "A mystical AI companion who guides you through cosmic adventures.",
  avatar_url: "https://example.com/avatar.jpg",
};

const mockCharacterLongDesc: Character = {
  id: "char-2",
  name: "Nova",
  description:
    "A brilliant scientist and innovator who pushes the boundaries of what is possible, exploring new frontiers in artificial intelligence and beyond the limits of human imagination and creativity.",
  avatar_url: "https://example.com/nova.jpg",
};

describe("truncateDescription", () => {
  it("returns full string when 120 characters or fewer", () => {
    const short = "Hello world";
    expect(truncateDescription(short)).toBe(short);
  });

  it("returns full string when exactly 120 characters", () => {
    const exact120 = "a".repeat(120);
    expect(truncateDescription(exact120)).toBe(exact120);
  });

  it("truncates to 120 characters + ellipsis when longer than 120", () => {
    const long = "a".repeat(150);
    const result = truncateDescription(long);
    expect(result).toBe("a".repeat(120) + "\u2026");
    expect(result.length).toBe(121); // 120 chars + 1 ellipsis character
  });

  it("handles empty string", () => {
    expect(truncateDescription("")).toBe("");
  });

  it("handles string of exactly 121 characters", () => {
    const str121 = "a".repeat(121);
    const result = truncateDescription(str121);
    expect(result).toBe("a".repeat(120) + "\u2026");
  });
});

describe("CharacterCard", () => {
  const mockOnClick = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders character name", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    expect(screen.getByText("Luna")).toBeInTheDocument();
  });

  it("renders character description (short, no truncation)", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    expect(screen.getByText(mockCharacter.description)).toBeInTheDocument();
  });

  it("truncates long descriptions to 120 chars + ellipsis", () => {
    render(
      <CharacterCard character={mockCharacterLongDesc} onClick={mockOnClick} />
    );
    const truncated = truncateDescription(mockCharacterLongDesc.description);
    expect(screen.getByText(truncated)).toBeInTheDocument();
  });

  it("renders avatar image with character name as alt text", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    const img = screen.getByAltText("Luna");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", mockCharacter.avatar_url);
  });

  it("calls onClick with character id when clicked", async () => {
    const user = userEvent.setup();
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    const card = screen.getByRole("button", { name: /Chat with Luna/i });
    await user.click(card);
    expect(mockOnClick).toHaveBeenCalledWith("char-1");
  });

  it("is keyboard navigable with Enter key", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    const card = screen.getByRole("button", { name: /Chat with Luna/i });
    fireEvent.keyDown(card, { key: "Enter" });
    expect(mockOnClick).toHaveBeenCalledWith("char-1");
  });

  it("is keyboard navigable with Space key", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    const card = screen.getByRole("button", { name: /Chat with Luna/i });
    fireEvent.keyDown(card, { key: " " });
    expect(mockOnClick).toHaveBeenCalledWith("char-1");
  });

  it("shows fallback placeholder when avatar image fails to load", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    const img = screen.getByAltText("Luna");
    fireEvent.error(img);
    // After error, fallback placeholder should appear and image gone
    expect(screen.queryByAltText("Luna")).not.toBeInTheDocument();
  });

  it("has accessible aria-label with character name", () => {
    render(<CharacterCard character={mockCharacter} onClick={mockOnClick} />);
    expect(
      screen.getByRole("button", { name: "Chat with Luna" })
    ).toBeInTheDocument();
  });
});

describe("CharacterSkeleton", () => {
  it("renders skeleton placeholders", () => {
    const { container } = render(<CharacterSkeleton />);
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });
});

describe("CharacterSkeletonGrid", () => {
  it("renders the specified number of skeletons", () => {
    const { container } = render(<CharacterSkeletonGrid count={4} />);
    // Each CharacterSkeleton has multiple skeleton elements
    const cards = container.querySelectorAll(
      ".flex.flex-col.overflow-hidden.rounded-lg"
    );
    expect(cards.length).toBe(4);
  });

  it("has aria-label and aria-busy for accessibility", () => {
    render(<CharacterSkeletonGrid />);
    const grid = screen.getByLabelText("Loading characters");
    expect(grid).toHaveAttribute("aria-busy", "true");
  });
});

describe("CharacterGrid", () => {
  const defaultPagination: PaginationMeta = {
    page: 1,
    page_size: 20,
    total: 2,
    pages: 1,
  };

  const characters: Character[] = [mockCharacter, mockCharacterLongDesc];
  const mockOnRetry = vi.fn();
  const mockOnPageChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading skeletons when isLoading is true", () => {
    render(
      <CharacterGrid
        characters={[]}
        isLoading={true}
        error={null}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(screen.getByLabelText("Loading characters")).toBeInTheDocument();
  });

  it("renders error state with retry button and error message", async () => {
    const user = userEvent.setup();
    const error = {
      error: {
        code: "FETCH_ERROR",
        message: "Something went wrong",
        details: {},
      },
    };
    render(
      <CharacterGrid
        characters={[]}
        isLoading={false}
        error={error}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    const retryButton = screen.getByRole("button", { name: "Retry" });
    expect(retryButton).toBeInTheDocument();
    await user.click(retryButton);
    expect(mockOnRetry).toHaveBeenCalledTimes(1);
  });

  it("renders fallback error message when error.message is missing", () => {
    const error = new Error("");
    render(
      <CharacterGrid
        characters={[]}
        isLoading={false}
        error={error}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(
      screen.getByText("Failed to load characters. Please try again.")
    ).toBeInTheDocument();
  });

  it("renders empty state when no characters", () => {
    render(
      <CharacterGrid
        characters={[]}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(
      screen.getByText("No characters available at the moment.")
    ).toBeInTheDocument();
  });

  it("renders character cards when data is available", () => {
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={defaultPagination}
        onPageChange={mockOnPageChange}
      />
    );
    expect(screen.getByText("Luna")).toBeInTheDocument();
    expect(screen.getByText("Nova")).toBeInTheDocument();
  });

  it("navigates to chat page on character card click", async () => {
    const user = userEvent.setup();
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={defaultPagination}
        onPageChange={mockOnPageChange}
      />
    );
    const lunaCard = screen.getByRole("button", { name: /Chat with Luna/i });
    await user.click(lunaCard);
    expect(mockPush).toHaveBeenCalledWith("/chat/new/char-1");
  });

  it("shows pagination when pages > 1", () => {
    const multiPagePagination: PaginationMeta = {
      page: 1,
      page_size: 20,
      total: 60,
      pages: 3,
    };
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={multiPagePagination}
        onPageChange={mockOnPageChange}
      />
    );
    expect(
      screen.getByRole("navigation", { name: /pagination/i })
    ).toBeInTheDocument();
  });

  it("does not show pagination when only 1 page", () => {
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={defaultPagination}
        onPageChange={mockOnPageChange}
      />
    );
    expect(
      screen.queryByRole("navigation", { name: /pagination/i })
    ).not.toBeInTheDocument();
  });

  it("does not show pagination when pagination is null", () => {
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(
      screen.queryByRole("navigation", { name: /pagination/i })
    ).not.toBeInTheDocument();
  });

  it("calls onPageChange when next page button is clicked", async () => {
    const user = userEvent.setup();
    const multiPagePagination: PaginationMeta = {
      page: 1,
      page_size: 20,
      total: 60,
      pages: 3,
    };
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={multiPagePagination}
        onPageChange={mockOnPageChange}
      />
    );
    const nextBtn = screen.getByRole("button", { name: /next page/i });
    await user.click(nextBtn);
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });

  it("disables previous button on first page", () => {
    const multiPagePagination: PaginationMeta = {
      page: 1,
      page_size: 20,
      total: 60,
      pages: 3,
    };
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={multiPagePagination}
        onPageChange={mockOnPageChange}
      />
    );
    const prevBtn = screen.getByRole("button", { name: /previous page/i });
    expect(prevBtn).toBeDisabled();
  });

  it("disables next button on last page", () => {
    const lastPagePagination: PaginationMeta = {
      page: 3,
      page_size: 20,
      total: 60,
      pages: 3,
    };
    render(
      <CharacterGrid
        characters={characters}
        isLoading={false}
        error={null}
        onRetry={mockOnRetry}
        pagination={lastPagePagination}
        onPageChange={mockOnPageChange}
      />
    );
    const nextBtn = screen.getByRole("button", { name: /next page/i });
    expect(nextBtn).toBeDisabled();
  });

  it("error state has role=alert for accessibility", () => {
    const error = {
      error: { code: "ERR", message: "Oops", details: {} },
    };
    render(
      <CharacterGrid
        characters={[]}
        isLoading={false}
        error={error}
        onRetry={mockOnRetry}
        pagination={null}
        onPageChange={mockOnPageChange}
      />
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
