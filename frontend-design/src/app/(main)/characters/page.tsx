import { Suspense } from 'react';
import { getCharactersServer } from '@/services/character.server';
import { CharactersClient } from './CharactersClient';
import { CharacterSkeletonGrid } from '@/components/characters/CharacterSkeleton';
import { FeaturedBanner } from '@/components/characters/FeaturedBanner';

export const revalidate = 300;

// Design tokens
const C = {
  headerColor: "#ffffff",
  paraColor: "#9ca3af",
  gradient: "linear-gradient(to right, #c084fc, #ec4899)",
};

export default async function CharactersPage() {
  const data = await getCharactersServer(1, 20);

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 lg:px-6 py-4 lg:py-6">
          {/* Featured banner matching Figma */}
          <FeaturedBanner />

          {/* Section header matching Figma */}
          <div className="flex items-center justify-between mb-4 lg:mb-5">
            <div>
              <h1
                className="text-lg lg:text-xl font-bold"
                style={{ fontFamily: "'DM Serif Display', serif" }}
              >
                <span style={{ color: C.headerColor }}>Featured </span>
                <span
                  style={{
                    background: C.gradient,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  Companions
                </span>
              </h1>
              <p className="text-xs mt-0.5" style={{ color: C.paraColor }}>
                {data?.total ?? 0} companions
              </p>
            </div>
          </div>

          {/* Character grid */}
          <Suspense fallback={<CharacterSkeletonGrid count={8} />}>
            <CharactersClient
              initialCharacters={data?.items ?? null}
              initialPagination={
                data
                  ? {
                      page: data.page,
                      pages: data.pages,
                      total: data.total,
                      page_size: data.page_size,
                    }
                  : null
              }
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
