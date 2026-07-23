const API_URL = import.meta.env.VITE_SCRIPTS_API_URL;

export async function fetchChannels() {
  const response = await fetch(`${API_URL}/channels.php`);
  if (!response.ok) throw new Error(`Failed to load channels (${response.status})`);
  return response.json();
}

export async function fetchChannelVideos(channelRef) {
  const response = await fetch(
    `${API_URL}/channel_videos.php?channel_ref=${encodeURIComponent(channelRef)}`
  );
  if (!response.ok) throw new Error(`Failed to load channel videos (${response.status})`);
  return response.json();
}
