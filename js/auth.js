/**
 * Discord OAuth2 Static-Site Auth (Implicit Grant — GitHub Pages compatible)
 * -------------------------------------------------------------------------
 * 1. Create an app at https://discord.com/developers/applications
 * 2. Under OAuth2 -> Redirects, add your GitHub Pages URL (e.g. https://thederpymit.github.io/dorps-wrapped/)
 * 3. Paste your Client ID into CONFIG.discordClientId in data/members.js
 *
 * When discordClientId is empty, the site runs seamlessly in Demo / Member-Picker mode.
 */

import { CONFIG, MEMBERS } from "../data/members.js?v=36";

const STORAGE_KEY = "dorps_wrapped_26_user";

export function isDiscordConfigured() {
  return Boolean(CONFIG.discordClientId && CONFIG.discordClientId.trim().length > 0);
}

export function isAdminUser(discordUser) {
  if (!discordUser) return false;
  const uid = String(discordUser.id);
  if (Array.isArray(CONFIG.adminDiscordIds) && CONFIG.adminDiscordIds.length > 0) {
    return CONFIG.adminDiscordIds.map(String).includes(uid);
  }
  return Boolean(CONFIG.adminDiscordId && uid === String(CONFIG.adminDiscordId));
}

export function startDiscordLogin() {
  if (!isDiscordConfigured()) {
    return { configured: false };
  }

  const params = new URLSearchParams({
    client_id: CONFIG.discordClientId.trim(),
    redirect_uri: CONFIG.discordRedirectUri,
    response_type: "token",
    scope: "identify",
  });

  window.location.href = `https://discord.com/api/oauth2/authorize?${params.toString()}`;
  return { configured: true };
}

export async function handleOAuthCallbackIfPresent() {
  const hash = window.location.hash;
  if (!hash || !hash.includes("access_token=")) {
    return getSavedDiscordUser();
  }

  const params = new URLSearchParams(hash.slice(1));
  const accessToken = params.get("access_token");
  if (!accessToken) return getSavedDiscordUser();

  // Clean token from URL bar immediately
  window.history.replaceState(null, "", window.location.pathname + window.location.search);

  try {
    const res = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(`Discord API returned ${res.status}`);
    const user = await res.json();

    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`
      : "";

    const sessionUser = {
      id: user.id,
      username: user.username,
      globalName: user.global_name || user.username,
      avatarUrl,
    };

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  } catch (err) {
    console.error("Discord OAuth lookup failed:", err);
    return null;
  }
}

export function getSavedDiscordUser() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearDiscordUser() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function resolveMemberFromDiscordUser(discordUser) {
  if (!discordUser) return null;
  const record = MEMBERS[discordUser.id];
  if (!record) return null;

  // Prefer bundled local avatar PNGs (no CORS/expiry issues), fall back to Discord CDN
  return {
    ...record,
    avatarUrl: record.avatarUrl || discordUser.avatarUrl,
    handle: discordUser.username ? `@${discordUser.username}` : record.handle,
  };
}
