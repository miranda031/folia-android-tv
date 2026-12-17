// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { handleSpotifyRequest as request } from '../../../src/nativeBridge/api/spotify.js';
import { spotifyLoginFailure } from '../../../src/services/onlineMusic/spotify/spotifyLoginFailure';

// Exercise the Android login bridge without credentials or network requests.
afterEach(() => vi.unstubAllGlobals());

it('reopens the active browser page and ignores late cancellations', async () => {
    let finish!: (value: { signedIn: boolean }) => void;
    const native = {
        spotifyLoginStatus: vi.fn(),
        spotifyStartLogin: vi.fn(() => new Promise(resolve => { finish = resolve; })),
        spotifyReopenLogin: vi.fn(),
        spotifyCancelLogin: vi.fn(),
    };
    vi.stubGlobal('Capacitor', { Plugins: { FoliaNative: native } });
    const first = await request('login_start');
    expect(first.expiresInMs).toBe(600_000);
    await request('login_open', first);
    await request('login_cancel', first);
    const next = await request('login_start');
    await request('login_open', next);
    await request('login_cancel', first);
    await request('login_open', next);
    expect(native.spotifyStartLogin).toHaveBeenCalledTimes(2);
    expect(native.spotifyReopenLogin).toHaveBeenCalledWith({ key: next.key });
    expect(native.spotifyCancelLogin).toHaveBeenCalledExactlyOnceWith({ key: first.key });
    finish({ signedIn: true });
    await Promise.resolve();
    expect(await request('login_check', next)).toEqual({ state: 'confirmed' });
});

it('reports a missing browser as a retryable login failure', async () => {
    const native = {
        spotifyLoginStatus: vi.fn(),
        spotifyStartLogin: vi.fn().mockResolvedValue({ signedIn: false, reason: 'no-browser' }),
    };
    vi.stubGlobal('Capacitor', { Plugins: { FoliaNative: native } });
    const session = await request('login_start');
    await request('login_open', session);
    expect(await request('login_check', session)).toEqual({ state: 'error', message: 'no-browser' });
    expect(spotifyLoginFailure('no-browser')?.case).toBe('no-browser');
});

it('discards a profile that returns after logout', async () => {
    const native = {
        spotifyLoginStatus: async () => ({ signedIn: true }),
        spotifyAccessToken: async () => ({ token: 'mock' }),
        spotifyLogout: vi.fn(),
    };
    vi.stubGlobal('Capacitor', { Plugins: { FoliaNative: native } });
    let finish!: (response: Response) => void;
    const fetchProfile = vi.fn()
        .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
        .mockResolvedValueOnce(Response.json({ id: 'new' }));
    vi.stubGlobal('fetch', fetchProfile);
    const previous = request('login_status');
    await vi.waitFor(() => expect(fetchProfile).toHaveBeenCalledOnce());
    await request('logout');
    finish(Response.json({ id: 'old' }));
    expect(await previous).toBeNull();
    expect(await request('login_status')).toMatchObject({ id: 'new' });
});

it('distinguishes temporary native refresh failure from revoked access', async () => {
    const native = {
        spotifyLoginStatus: async () => ({ signedIn: true }),
        spotifyAccessToken: vi.fn()
            .mockRejectedValueOnce(new Error('Spotify token refresh unavailable'))
            .mockResolvedValueOnce({ token: '' }),
    };
    vi.stubGlobal('Capacitor', { Plugins: { FoliaNative: native } });
    const params = { uri: 'spotify:track:0123456789012345678901', saved: true };
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
        await expect(request('library', params)).rejects.toMatchObject({ code: 'network' });
        await expect(request('library', params)).rejects.toMatchObject({ code: 'auth-required' });
    } finally {
        warning.mockRestore();
    }
});
