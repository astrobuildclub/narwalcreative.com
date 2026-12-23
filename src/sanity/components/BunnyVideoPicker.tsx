// Kiezen uit video's die al in Bunny staan. Handig als een video op meer plekken
// terugkomt: het bestand hoeft dan maar één keer geüpload te worden.
import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Dialog,
  Flex,
  Grid,
  Spinner,
  Stack,
  Text,
  TextInput,
} from '@sanity/ui';

export interface PickerVideo {
  videoId: string;
  title: string;
  status: 'processing' | 'ready' | 'error';
  width: number;
  height: number;
  duration: number;
  mp4Height?: number;
  thumbnailUrl?: string;
}

interface Props {
  api: <T>(path: string) => Promise<T>;
  currentId?: string;
  onClose: () => void;
  onSelect: (video: PickerVideo) => void;
}

const SEARCH_DELAY_MS = 300;

export function BunnyVideoPicker({ api, currentId, onClose, onSelect }: Props) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [videos, setVideos] = useState<PickerVideo[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pas zoeken als iemand even stopt met typen.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = search.trim();
      setQuery((current) =>
        current.search === next ? current : { search: next, page: 1 },
      );
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true; // een traag antwoord mag een nieuwere zoekopdracht niet overschrijven
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      search: query.search,
      page: String(query.page),
    });
    api<{ videos: PickerVideo[]; hasMore: boolean }>(`/videos?${params}`)
      .then((result) => {
        if (!active) return;
        setVideos((current) =>
          query.page === 1 ? result.videos : [...current, ...result.videos],
        );
        setHasMore(result.hasMore);
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [api, query]);

  return (
    <Dialog
      id="bunny-video-picker"
      header="Choose existing video"
      width={2}
      onClose={onClose}
    >
      <Box padding={4}>
        <Stack gap={4}>
          <TextInput
            aria-label="Search videos"
            placeholder="Search by file name"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />

          {error && (
            <Card padding={3} radius={2} tone="critical" role="alert">
              <Text size={1}>{error}</Text>
            </Card>
          )}

          <Grid gridTemplateColumns={[1, 2, 3]} gap={3}>
            {videos.map((video) => {
              const ready = video.status === 'ready';
              return (
                <Card
                  key={video.videoId}
                  as="button"
                  type="button"
                  padding={2}
                  radius={2}
                  border
                  disabled={!ready}
                  selected={video.videoId === currentId}
                  onClick={() => onSelect(video)}
                  style={{ cursor: ready ? 'pointer' : 'not-allowed' }}
                >
                  <Stack gap={3}>
                    {ready && video.thumbnailUrl ? (
                      <img
                        src={video.thumbnailUrl}
                        alt=""
                        loading="lazy"
                        style={{
                          display: 'block',
                          inlineSize: '100%',
                          aspectRatio: '16 / 9',
                          objectFit: 'contain',
                          background: '#000',
                        }}
                      />
                    ) : (
                      <Box style={{ aspectRatio: '16 / 9' }} />
                    )}
                    <Text size={1} weight="semibold" textOverflow="ellipsis">
                      {video.title}
                    </Text>
                    <Text size={1} muted>
                      {ready
                        ? `${video.width}×${video.height} • ${video.duration}s`
                        : video.status === 'error'
                          ? 'Failed'
                          : 'Processing…'}
                    </Text>
                  </Stack>
                </Card>
              );
            })}
          </Grid>

          {!loading && !error && videos.length === 0 && (
            <Text size={1} muted>
              No videos found.
            </Text>
          )}

          {(loading || hasMore) && (
            <Flex justify="center">
              {loading ? (
                <Spinner muted />
              ) : (
                <Button
                  text="Load more"
                  mode="ghost"
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                />
              )}
            </Flex>
          )}
        </Stack>
      </Box>
    </Dialog>
  );
}
