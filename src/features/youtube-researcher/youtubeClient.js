const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export async function fetchChannelStats(handle) {
  const normalizedHandle = handle.startsWith('@') ? handle : `@${handle}`;

  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'snippet,statistics');
  url.searchParams.set('forHandle', normalizedHandle);
  url.searchParams.set('key', API_KEY);

  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error?.message ?? `YouTube API error (${res.status})`);
  }
  if (!data.items || data.items.length === 0) {
    throw new Error(`No channel found for handle "${normalizedHandle}".`);
  }

  const { snippet, statistics } = data.items[0];
  return { ...statistics, title: snippet.title };
}
