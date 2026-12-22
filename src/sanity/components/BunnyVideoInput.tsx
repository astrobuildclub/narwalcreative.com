// ./src/sanity/components/BunnyVideoInput.tsx
// Uploadveld voor Bunny Stream. Eigen veld in plaats van de plugin
// @cliff-studio/sanity-plugin-bunny-input: die stuurt het hele bestand via een
// eigen endpoint (te groot voor een Netlify function) en zonder inlogcontrole.
//
// 1. Studio vraagt /api/bunny/videos om een video + handtekening
// 2. Het bestand gaat via TUS rechtstreeks naar Bunny
// 3. We vragen de status op tot de video klaar is, ook na heropenen van het document
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  set,
  unset,
  useClient,
  useCurrentUser,
  type ObjectInputProps,
} from 'sanity';
import { Box, Button, Card, Flex, Stack, Text } from '@sanity/ui';
import { createPreviewSecret } from '@sanity/preview-url-secret/create-secret';
import { Upload } from 'tus-js-client';
import { BunnyVideoPicker, type PickerVideo } from './BunnyVideoPicker';
import {
  BUNNY_SECRET_HEADER,
  BUNNY_SECRET_SOURCE,
} from '../../lib/bunny-shared';

interface BunnyValue {
  _type?: string;
  videoId?: string;
  title?: string;
  status?: 'processing' | 'ready' | 'error';
  width?: number;
  height?: number;
  duration?: number;
  mp4Height?: number;
}

interface VideoStatus extends BunnyValue {
  progress?: number;
  thumbnailUrl?: string;
  mp4Url?: string;
}

const POLL_MS = 5000;
const SECRET_REFRESH_MS = 50 * 60 * 1000; // het secret zelf geldt een uur

// De gedeployde Studio (*.sanity.studio) heeft geen /api van de site.
const isHostedStudio = () => location.hostname.endsWith('.sanity.studio');

export function BunnyVideoInput(props: ObjectInputProps) {
  const { onChange, readOnly } = props;
  const value = props.value as BunnyValue | undefined;
  const videoId = value?.videoId;
  const status = value?.status;

  const client = useClient({ apiVersion: '2025-01-28' });
  const user = useCurrentUser();
  const secretRef = useRef<{ value: string; until: number } | null>(null);
  const uploadRef = useRef<Upload | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<VideoStatus | null>(null);

  const api = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      if (!secretRef.current || secretRef.current.until < Date.now()) {
        const { secret } = await createPreviewSecret(
          client,
          BUNNY_SECRET_SOURCE,
          location.href,
          user?.id,
        );
        secretRef.current = {
          value: secret,
          until: Date.now() + SECRET_REFRESH_MS,
        };
      }
      const response = await fetch(`/api/bunny${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          [BUNNY_SECRET_HEADER]: secretRef.current.value,
        },
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(body?.error ?? 'Something went wrong. Try again.');
      }
      return body;
    },
    [client, user?.id],
  );

  // Status ophalen: één keer bij openen, en blijven vragen zolang Bunny bezig is.
  useEffect(() => {
    if (!videoId || isHostedStudio()) return;
    let timer: number | undefined;
    let active = true;

    const check = async () => {
      try {
        const video = await api<VideoStatus>(`/videos/${videoId}`);
        if (!active) return;
        setDetails(video);
        setError(null);
        if (video.status === 'processing') {
          timer = window.setTimeout(check, POLL_MS);
        } else if (video.status !== status && !readOnly) {
          onChange([
            set(video.status, ['status']),
            ...(video.status === 'ready'
              ? [
                  set(video.width, ['width']),
                  set(video.height, ['height']),
                  set(video.duration, ['duration']),
                  video.mp4Height
                    ? set(video.mp4Height, ['mp4Height'])
                    : unset(['mp4Height']),
                ]
              : []),
          ]);
        }
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    };

    check();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [api, onChange, readOnly, status, videoId]);

  // Veld gesloten tijdens het uploaden: stoppen.
  useEffect(() => () => void uploadRef.current?.abort(), []);

  const upload = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      setError('Choose a video file.');
      return;
    }
    setError(null);
    setDetails(null);
    setProgress(0);
    const title = file.name.replace(/\.[^.]+$/, '');

    try {
      const signed = await api<{
        videoId: string;
        libraryId: string;
        expires: number;
        signature: string;
      }>('/videos', { method: 'POST', body: JSON.stringify({ title }) });

      await new Promise<void>((resolve, reject) => {
        uploadRef.current = new Upload(file, {
          endpoint: 'https://video.bunnycdn.com/tusupload',
          retryDelays: [0, 3000, 5000, 10000, 20000],
          // Elke upload is een nieuwe video; niets bewaren om te hervatten.
          storeFingerprintForResuming: false,
          headers: {
            AuthorizationSignature: signed.signature,
            AuthorizationExpire: String(signed.expires),
            LibraryId: signed.libraryId,
            VideoId: signed.videoId,
          },
          metadata: { filetype: file.type, title },
          onProgress: (sent, total) =>
            setProgress(Math.round((sent / total) * 100)),
          onSuccess: () => resolve(),
          onError: () => reject(new Error('Upload failed. Try again.')),
        });
        uploadRef.current.start();
      });

      // Pas na de upload opslaan: een afgebroken upload laat het veld zoals het was.
      onChange(
        set({
          _type: 'bunnyVideo',
          videoId: signed.videoId,
          title,
          status: 'processing',
        }),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      uploadRef.current = null;
      setProgress(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Bestaande video: alleen verwijzen, er wordt niets gekopieerd.
  const choose = (video: PickerVideo) => {
    setPicking(false);
    setError(null);
    setDetails(null);
    onChange(
      set({
        _type: 'bunnyVideo',
        videoId: video.videoId,
        title: video.title,
        status: 'ready',
        width: video.width,
        height: video.height,
        duration: video.duration,
        ...(video.mp4Height ? { mp4Height: video.mp4Height } : {}),
      }),
    );
  };

  const cancel = () => {
    uploadRef.current?.abort();
    uploadRef.current = null;
    setProgress(null);
    // Anders gebeurt er niets als je daarna hetzelfde bestand kiest.
    if (fileRef.current) fileRef.current.value = '';
  };

  if (isHostedStudio()) {
    return (
      <Card padding={3} radius={2} tone="caution" border>
        <Text size={1}>
          {videoId ? `${value?.title ?? 'Video'} is linked. ` : ''}
          Uploading videos only works in the Studio on the website (/admin).
        </Text>
      </Card>
    );
  }

  const uploading = progress !== null;

  return (
    <Stack space={3}>
      {videoId && !uploading && (
        <Card padding={3} radius={2} border>
          <Flex gap={3} align="center">
            {status === 'ready' && details?.thumbnailUrl && (
              <img
                src={details.thumbnailUrl}
                alt=""
                style={{
                  inlineSize: 120,
                  aspectRatio: '16 / 9',
                  objectFit: 'contain',
                  background: '#000',
                }}
              />
            )}
            <Stack space={3} flex={1}>
              <Text size={1} weight="semibold">
                {value?.title ?? 'Video'}
              </Text>
              <Text size={1} muted>
                {status === 'ready' &&
                  `Ready • ${value?.width}×${value?.height} • ${value?.duration}s`}
                {status === 'processing' &&
                  'Bunny is processing this video. You can keep working; publish once it says Ready.'}
                {status === 'error' &&
                  'Bunny could not process this video. Upload it again.'}
              </Text>
              {details?.mp4Url && (
                <Text size={1} muted style={{ overflowWrap: 'anywhere' }}>
                  Direct link: {details.mp4Url}
                </Text>
              )}
            </Stack>
          </Flex>
        </Card>
      )}

      {uploading && (
        <Card padding={3} radius={2} border>
          <Stack space={3}>
            <Text size={1}>Uploading… {progress}%. Keep this page open.</Text>
            <progress
              value={progress}
              max={100}
              aria-label="Upload"
              style={{ inlineSize: '100%' }}
            />
            <Box>
              <Button text="Cancel" mode="ghost" onClick={cancel} />
            </Box>
          </Stack>
        </Card>
      )}

      {error && (
        <Card padding={3} radius={2} tone="critical" role="alert">
          <Text size={1}>{error}</Text>
        </Card>
      )}

      {!uploading && !readOnly && (
        <Card
          padding={4}
          radius={2}
          border
          tone={dragging ? 'primary' : 'default'}
          style={{ borderStyle: 'dashed' }}
          onDragOver={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            // Ook bij slepen over de tekst of knop: pas uit als je echt weg bent.
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setDragging(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) void upload(file);
          }}
        >
          <Flex gap={3} align="center" wrap="wrap">
            <Box flex={1}>
              <Text size={1} muted>
                Drag a video here, or choose a file
              </Text>
            </Box>
            <Button
              text={videoId ? 'Replace video' : 'Upload video'}
              mode="ghost"
              onClick={() => fileRef.current?.click()}
            />
            <Button
              text="Choose existing"
              mode="ghost"
              onClick={() => setPicking(true)}
            />
            {videoId && (
              <Button
                text="Remove"
                tone="critical"
                mode="bleed"
                onClick={() => {
                  setDetails(null);
                  setError(null);
                  onChange(unset());
                }}
              />
            )}
            <input
              ref={fileRef}
              type="file"
              accept="video/*"
              hidden
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void upload(file);
              }}
            />
          </Flex>
        </Card>
      )}

      {picking && (
        <BunnyVideoPicker
          api={api}
          currentId={videoId}
          onClose={() => setPicking(false)}
          onSelect={choose}
        />
      )}
    </Stack>
  );
}
