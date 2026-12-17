// @vitest-environment jsdom
// test/unit/services/tvAutoUpdateService.test.ts

import { describe, it, expect, beforeEach } from 'vitest';
import i18n from '../../../src/i18n/config';
import { updateErrorMessage, compareFoliaVersions, normalizeVersionTag, selectTvRelease, useTvUpdateStore } from '../../../src/services/tvAutoUpdateService';

describe('tvAutoUpdateService', () => {
    beforeEach(() => {
        localStorage.clear();
        useTvUpdateStore.setState({
            enableUpdateCheck: true,
            enableAutoUpdate: true,
            useMirrorAcceleration: true,
            ignoredVersion: null,
            status: 'idle',
            latestVersion: null,
            isUpdateModalOpen: false,
        });
    });

    it('normalizes version tags by stripping leading v/V', () => {
        expect(normalizeVersionTag('v0.7.25-tv.16')).toBe('0.7.25-tv.16');
        expect(normalizeVersionTag('V0.8.0')).toBe('0.8.0');
        expect(normalizeVersionTag('0.7.25-tv.15')).toBe('0.7.25-tv.15');
    });

    it('accurately compares semver and -tv.N suffix build numbers', () => {
        expect(compareFoliaVersions('v0.7.25-tv.16', '0.7.25-tv.15')).toBeGreaterThan(0);
        expect(compareFoliaVersions('0.7.25-tv.15', '0.7.25-tv.16')).toBeLessThan(0);
        expect(compareFoliaVersions('0.7.25-tv.16', '0.7.25-tv.16')).toBe(0);
        expect(compareFoliaVersions('v0.8.0', '0.7.25-tv.99')).toBeGreaterThan(0);
        expect(compareFoliaVersions('0.7.26-tv.1', '0.7.25-tv.20')).toBeGreaterThan(0);
    });

    it('selects the newest official APK even when test builds appear first', () => {
        const release = (n: number, suffix = '') => {
            const tag_name = `v0.7.25-tv.${n}`;
            const name = `Folia-Android-TV-0.7.25-tv.${n}${suffix}.apk`;
            return { tag_name, assets: [{ name, browser_download_url:
                `https://github.com/miranda031/folia-android-tv/releases/download/${tag_name}/${name}` }] };
        };
        const stable = release(29);
        stable.assets.unshift(...release(29, '-upgrade-main').assets);
        const releases = [
            { ...release(35), draft: true }, { ...release(34), prerelease: true },
            release(33, '-compat-test'), { ...release(32), assets: [] },
            { ...release(31), assets: [{ ...release(31).assets[0], browser_download_url: 'https://example.org/a.apk' }] },
            { ...release(30), tag_name: 'v0.7.25-tv.30-beta' }, stable, release(28),
        ];
        expect(selectTvRelease(releases, '0.7.25-tv.27')?.fileName).toBe('Folia-Android-TV-0.7.25-tv.29.apk');
        expect(selectTvRelease(releases, '0.7.25-tv.29')).toBeNull();
    });

    it('translates native package rejection by code or message', async () => {
        const original = i18n.language;
        try {
            await i18n.changeLanguage('zh-CN');
            expect(updateErrorMessage({ code: 'TV_UPDATE_INCOMPATIBLE' })).toContain('签名');
            expect(updateErrorMessage(new Error('TV_UPDATE_INCOMPATIBLE'))).toContain('保留当前应用');
            expect(updateErrorMessage(new Error('offline'))).toBe('offline');
        } finally {
            await i18n.changeLanguage(original);
        }
    });

    it('persists auto-update preferences to localStorage', () => {
        const store = useTvUpdateStore.getState();
        store.setEnableUpdateCheck(false);
        expect(useTvUpdateStore.getState().enableUpdateCheck).toBe(false);
        expect(localStorage.getItem('folia_tv_enable_update_check')).toBe('false');

        store.setEnableAutoUpdate(false);
        expect(useTvUpdateStore.getState().enableAutoUpdate).toBe(false);
        expect(localStorage.getItem('folia_tv_enable_auto_update')).toBe('false');

        store.setUseMirrorAcceleration(false);
        expect(useTvUpdateStore.getState().useMirrorAcceleration).toBe(false);
        expect(localStorage.getItem('folia_tv_update_mirror_accel')).toBe('false');
    });
});
