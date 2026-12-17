import React, { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import type { AudioBands, Theme } from '../../../types';
import { useTvPerformanceStore } from '../../../services/tvPerformanceProfile';
import { useFirstFrameDrawn } from '../styleTransition/firstFrame';

// src/components/visualizer/backgrounds/TvCompatAuroraBackground.tsx
// 针对老旧电视芯片（Mali-400/450/T-系列、低端晶晨/全志/瑞芯微、无 WebGL 2 支持）的轻量级硬件加速炫彩背景：
// 1. 完全不创建 WebGL / WebGL2 上下文，彻底杜绝 #version 300 es 编译失败、黑屏闪退或 GPU 耗尽。
// 2. 利用纯 CSS GPU 合成层（transform: translate3d + scale3d + opacity）绘制流动极光光斑。
// 3. 严格同步音乐节奏（Bass 与低中频能量脉冲），保留炫酷灵动的呼吸与色彩过渡。
// 4. 第一帧立即通知 useFirstFrameDrawn()，确保首帧零延迟渲染。

interface TvCompatAuroraBackgroundProps {
    theme: Theme;
    colors: string[];
    audioPower?: MotionValue<number>;
    audioBands?: AudioBands;
    paused: boolean;
}

export const TvCompatAuroraBackground: React.FC<TvCompatAuroraBackgroundProps> = ({
    theme,
    colors,
    audioBands,
    paused,
}) => {
    const firstFrame = useFirstFrameDrawn();
    const orb1Ref = useRef<HTMLDivElement | null>(null);
    const orb2Ref = useRef<HTMLDivElement | null>(null);
    const tier = useTvPerformanceStore(state => state.effectiveTier);
    const animate = !paused && !!audioBands && tier !== 'compat' && tier !== 'lite';

    useEffect(() => {
        firstFrame();
    }, [firstFrame]);

    // 监听音乐能量，在 GPU 硬件加速层上驱动平滑形变
    useEffect(() => {
        if (!animate || !audioBands) return;
        let last = -Infinity;
        let smoothedBass = 0;
        let written = 0;

        // 跟随已有频谱更新，静音和后台不另跑帧循环。
        const update = (bass: number) => {
            const now = performance.now();
            if (now - last < 1000 / 30 - 1 || document.hidden) return;
            last = now;
            smoothedBass += ((bass || 0) / 255 - smoothedBass) * 0.28;
            if (Math.abs(smoothedBass - written) < 0.004) return;
            written = smoothedBass;
            const scale1 = 1 + smoothedBass * 0.22;
            const scale2 = 1 + smoothedBass * 0.16;

            if (orb1Ref.current) {
                orb1Ref.current.style.transform = `scale3d(${scale1}, ${scale1}, 1)`;
            }
            if (orb2Ref.current) {
                orb2Ref.current.style.transform = `scale3d(${scale2}, ${scale2}, 1)`;
            }
        };

        update(audioBands.bass.get());
        return audioBands.bass.on('change', update);
    }, [audioBands, animate]);

    const c1 = colors[0] || theme.primaryColor || '#38bdf8';
    const c2 = colors[1] || theme.secondaryColor || '#818cf8';
    const c3 = colors[2] || theme.accentColor || '#c084fc';
    const bg = theme.backgroundColor || '#09090b';

    return (
        <div
            className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
            style={{
                backgroundColor: bg,
                contain: 'strict',
                // Cache the static gradients separately from the changing TV lyric layer.
                transform: tier === 'lite' ? 'translateZ(0)' : undefined,
            }}
        >
            {/* 顶层柔和渐变底板 */}
            <div
                className="absolute inset-0 opacity-80"
                style={{
                    background: `radial-gradient(circle at 50% 40%, ${c1}33 0%, ${bg} 75%)`,
                }}
            />

            {/* 光斑 1：主色呼吸光斑 */}
            <div
                ref={orb1Ref}
                className="absolute rounded-full opacity-60"
                style={{
                    top: '-15%',
                    left: '-10%',
                    width: '75vw',
                    height: '75vw',
                    maxWidth: '850px',
                    maxHeight: '850px',
                    background: `radial-gradient(circle, ${c1} 0%, transparent 68%)`,
                    transform: animate ? 'translateZ(0)' : 'none',
                    willChange: animate ? 'transform' : 'auto',
                }}
            />

            {/* 光斑 2：次色光斑 */}
            <div
                ref={orb2Ref}
                className="absolute rounded-full opacity-55"
                style={{
                    bottom: '-20%',
                    right: '-10%',
                    width: '80vw',
                    height: '80vw',
                    maxWidth: '900px',
                    maxHeight: '900px',
                    background: `radial-gradient(circle, ${c2} 0%, transparent 70%)`,
                    transform: animate ? 'translateZ(0)' : 'none',
                    willChange: animate ? 'transform' : 'auto',
                }}
            />

            {/* 光斑 3：强调色侧峰 */}
            <div
                className="absolute rounded-full opacity-45"
                style={{
                    top: '25%',
                    right: '15%',
                    width: '50vw',
                    height: '50vw',
                    maxWidth: '600px',
                    maxHeight: '600px',
                    background: `radial-gradient(circle, ${c3} 0%, transparent 65%)`,
                }}
            />

            {/* 暗角收敛层：保持四周纯净，确保歌词清晰易读 */}
            <div
                className="absolute inset-0"
                style={{
                    background: `radial-gradient(ellipse at center, transparent 35%, ${bg}cc 85%, ${bg} 100%)`,
                }}
            />
        </div>
    );
};
