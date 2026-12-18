<div align="center">

# Folia Android TV · 电视大屏客户端

**Lyrics Reimagined for the Living Room // 辞曲新境 · 客厅大屏重构版**

[![tv.29 预发布版](https://img.shields.io/badge/Pre--release-v0.7.25--tv.29-0ea5e9?style=for-the-badge)](https://github.com/miranda031/folia-android-tv/releases/tag/v0.7.25-tv.29)
[![Platform](https://img.shields.io/badge/Platform-Android%20TV%20%7C%20Google%20TV%20%7C%20Projector-10b981?style=for-the-badge&logo=android)](docs/TV_INSTALL_GUIDE.md)
[![License](https://img.shields.io/badge/License-AGPL--3.0-f59e0b?style=for-the-badge)](LICENSE)

## tv.29 预发布版

修复歌单和电台页“全部”按钮遮挡封面的问题，遥控器焦点框也有了独立的显示空间。

[**下载 tv.29 APK（29.5 MB）**](https://github.com/miranda031/folia-android-tv/releases/download/v0.7.25-tv.29/Folia-Android-TV-0.7.25-tv.29.apk) · [更新说明与校验文件](https://github.com/miranda031/folia-android-tv/releases/tag/v0.7.25-tv.29) · [电视安装与升级指南](docs/TV_INSTALL_GUIDE.md)

[下载稳定版](https://github.com/miranda031/folia-android-tv/releases/latest) · [所有版本](https://github.com/miranda031/folia-android-tv/releases) · [上游桌面版仓库](https://github.com/chthollyphile/folia-major)

</div>

---

## 项目简介

**Folia Android TV** 是基于开源沉浸式歌词音乐播放器 [Folia (`chthollyphile/folia-major`)](https://github.com/chthollyphile/folia-major) 与安卓移植底座 [`whycfawa/folia-android`](https://github.com/whycfawa/folia-android) 深度重构的**原生智能电视 / 投影仪 / 电视盒子大屏客户端**。

针对客厅 **3 米视距（10-foot UI）**、**纯遥控器五向键（D-Pad）盲操**以及**智能电视差异巨大的芯片与内存配置**，本项目从底层 Android 原生 Activity 到前端空间焦点引擎、主题工作台与着色器渲染管线进行了全方位电视化改造，让你在家中电视或整面投影墙上享受如同音乐艺术展般的沉浸式逐字歌词与音频可视化体验。

> [!TIP]
> tv.29 需要手动下载安装，应用内更新仅推送稳定版。若提示签名冲突，请先保留原应用并查看[升级说明](docs/TV_INSTALL_GUIDE.md)。
>
> Spotify 需要电视上有可用的浏览器，并且网络能访问 Spotify 和所选登录服务。第三方登录的可用性因设备与网络而异。

---

## 电视端专属重构特性

| 核心模块 | 电视大屏重构亮点 |
| :--- | :--- |
| **原生 Android TV 宿主层** | 内置 `LEANBACK_LAUNCHER` 电视桌面高清横幅图标、横屏全屏沉浸模式、屏幕常亮防休眠保护，以及搜狗等电视输入法关闭后自动夺回 WebView 遥控焦点的防丢焦补丁。 |
| **9 层级遥控器空间焦点引擎** | 全新设计 `tvNavigationEngine` 2D 几何空间寻路与 **LIFO 返回键层级栈**：无论是弹窗、快捷下拉菜单、设置分页、侧边抽屉还是主页封面墙，遥控器上下左右键指哪打哪，绝无焦点死胡同，高对比发光焦点框一目了然。 |
| **Bravais 无限书库墙电视适配** | 支持遥控器在无限封面墙与顶部控制胶囊间切换焦点；菜单最小化后提供常驻发光**边缘唤醒胶囊（Edge Handle）**；支持左侧 `⌘` 按钮或遥控器菜单键一键呼出**全局命令面板与快捷菜单**（快速搜歌而不会误弹全屏软键盘遮挡画面）。 |
| **8 款一键大屏主题 + 遥控调色** | 内置 **8 款电视精选高对比主题预设**（极夜流光、琥珀暖金、深海霓虹、樱霞微醺等），并将 HSV 调色盘改造为遥控器左右方向键步进调节。 |
| **电视硬件识别与自适应降载** | 原生 `TvHardwareBridge` 自动探测电视 CPU 核心数、运行内存（RAM）、GPU 型号与刷新率，智能匹配 **旗舰高刷 / 均衡标准 / 流畅优先 / 省电长稳** 四档渲染策略，内置 30 秒内存与掉帧守护看门狗。实际表现取决于机型、系统 WebView 版本和所选效果。 |
| **在线音源 + 本地音乐 + 硬件媒体键** | 完整保留网易云、QQ 音乐、酷狗音乐、Navidrome 与本地音乐库支持；原生打通电视遥控器实体 **播放/暂停、上一首、下一首、快进/快退与菜单键**。 |

---

## 电视实机运行截图

<table>
  <tr>
    <td width="50%">
      <img src="./docs/images/tv_home_60fps.png" alt="电视端 3D 专辑网格首页" />
    </td>
    <td width="50%">
      <img src="./docs/images/tv_lyrics_visualizer.png" alt="全屏沉浸式动态歌词与着色器舞台" />
    </td>
  </tr>
  <tr>
    <td align="center"><strong>客厅 1080p/4K 专辑网格与高对比遥控器光标</strong></td>
    <td align="center"><strong>全屏沉浸式逐字歌词与实时音频可视化舞台</strong></td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/images/tv_bravais_quick_menu.png" alt="Bravais 无限书库墙与遥控器快捷菜单" />
    </td>
    <td width="50%">
      <img src="./docs/images/tv_command_palette.png" alt="全局命令面板与快速搜歌" />
    </td>
  </tr>
  <tr>
    <td align="center"><strong>Bravais 无限书库墙 & 遥控器高对比快捷菜单</strong></td>
    <td align="center"><strong>一键呼出全局命令面板（不误弹输入法遮挡视野）</strong></td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/images/tv_theme_presets.png" alt="电视专属一键主题预设与遥控调色" />
    </td>
    <td width="50%">
      <img src="./docs/images/tv_hardware_adaptive.png" alt="电视芯片与内存自动识别四档优化" />
    </td>
  </tr>
  <tr>
    <td align="center"><strong>8 款大屏精选一键主题预设 & 遥控器调色滑块</strong></td>
    <td align="center"><strong>自动识别电视硬件配置 · 四档画质帧率自适应</strong></td>
  </tr>
</table>

---

## 电视遥控器按键速查

| 遥控器按键 | 功能说明 |
| :--- | :--- |
| **方向键** | 首页左右移动焦点，确认或向下打开页签。播放栏左右选择按钮，向下进入进度条，左右调整进度，向上返回播放按钮。 |
| **确定键 `OK / Enter`** | 激活当前高亮按钮、播放选中歌曲、展开下拉快捷菜单；全屏歌词隐藏控制栏时按一下唤醒控制栏 |
| **返回键** | 关闭当前弹窗或返回上层。如果出现退出提示，可选择取消、后台听歌或退出。 |
| **菜单键** | 播放页开关右侧面板，首页打开设置或恢复书库墙菜单。 |
| **实体媒体键 `⏯` `⏮` `⏭`** | 全局直接控制播放/暂停、上一曲、下一曲 |

---

## 电视安装与升级

请先阅读[安装与升级指南](docs/TV_INSTALL_GUIDE.md)，尤其是覆盖安装和签名不一致时的注意事项。

可通过 U 盘或 Android 调试桥（ADB）安装。不同电视的系统设置和安装限制不同，请参阅对应机型的说明。

![电视安装流程示意图，版本以 Releases 页面为准](./docs/images/tutorial_overview.jpg)

---

## 本地开发与自行构建 APK

### 环境要求
- **Node.js** `>= 22`（推荐 Node 24 LTS）
- **JDK** `21`（将 `JAVA_HOME` 指向本机 JDK 21）
- **Android SDK**（`compileSdk 36`，`minSdk 21`）

### 构建步骤

```bash
# 1. 克隆仓库并安装前端依赖
git clone https://github.com/miranda031/folia-android-tv.git
cd folia-android-tv
npm ci

# 2. 构建前端资源并同步到 Capacitor Android 工程
npm run cap:sync:android

# 3. 编译 Android TV 安装包（Windows 下使用 gradlew.bat）
cd android
./gradlew assembleDebug
```

---

调试包输出到 `android/app/build/outputs/apk/debug/`。如需自行签名，请按 `android/keystore.properties.example` 配置本机的 `android/keystore.properties`，再执行 `./gradlew assembleRelease`。请勿提交密钥或口令。自行签名的应用不能直接覆盖签名不同的公开版。

## 致谢与上游项目

本项目站在优秀的开源社区肩膀之上，特此向以下上游作者与贡献者致谢：

- **[chthollyphile/folia-major](https://github.com/chthollyphile/folia-major)** —— Folia 官方桌面与 Web 核心仓库（提供惊艳的歌词排版动画引擎、着色器视觉系统与多音源架构）。
- **[whycfawa/folia-android](https://github.com/whycfawa/folia-android)** —— Folia Android Capacitor 社区移植底座。
- **[amll-dev/amll-ttml-db](https://github.com/amll-dev/amll-ttml-db)**、**[chenmozhijin/LDDC](https://github.com/chenmozhijin/LDDC)**、**[chenglou/pretext](https://github.com/chenglou/pretext)** 等开源项目与社区贡献者。

## 法律与免责声明

本项目仓库及其源代码遵循 `AGPL-3.0` 开源许可证，仅供个人学习、大屏交互工程研究与非营利测试使用，请勿用于任何商业盈利用途。应用中涉及的在线音乐流媒体、歌词、专辑封面及其他内容版权均归对应权利人所有，请支持正版数字音乐。
