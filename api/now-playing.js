export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  try {
    const params = new URLSearchParams();
    params.append("grant_type", "refresh_token");
    params.append("refresh_token", process.env.SPOTIFY_REFRESH_TOKEN);

    const tokenResponse = await fetch(
      "https://accounts.spotify.com/api/token",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(
              process.env.SPOTIFY_CLIENT_ID + ":" +
              process.env.SPOTIFY_CLIENT_SECRET
            ).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: params
      }
    );

    console.log("Spotify token status:", tokenResponse.status);

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      return res.status(502).json({
        label: "LISTENING NOW:",
        track: "Spotify authorization error",
        spotifyStatus: tokenResponse.status
      });
    }

    const response = await fetch(
      "https://api.spotify.com/v1/me/player/currently-playing",
      {
        headers: {
          Authorization: "Bearer " + tokenData.access_token
        }
      }
    );

    console.log("Spotify playback status:", response.status);

    if (response.status === 204) {
      return res.json({
        label: "LISTENING NOW:",
        track: "nothing right now"
      });
    }

    if (!response.ok) {
      return res.status(502).json({
        label: "LISTENING NOW:",
        track: "Spotify API error",
        spotifyStatus: response.status
      });
    }

    const data = await response.json();

    if (!data.item) {
      return res.json({
        label: "LISTENING NOW:",
        track: "nothing right now"
      });
    }

    const title = data.item.name;
    const artist = data.item.artists.map(a => a.name).join(", ");

    return res.json({
      label: "LISTENING NOW:",
      track: `${title} – ${artist}`
    });

  } catch (error) {
    console.error("Spotify request failed");

    return res.status(500).json({
      label: "LISTENING NOW:",
      track: "Connection error"
    });
  }
}