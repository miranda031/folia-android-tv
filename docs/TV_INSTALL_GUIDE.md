# Folia Android TV 安装与升级

适用于允许安装第三方 APK 的 Android 电视、投影仪和盒子。设备还需具备可用的 Android System WebView。电视品牌相同也可能使用不同的系统。

## 选择安装包

1. 打开 [tv.29 预发布版](https://github.com/miranda031/folia-android-tv/releases/tag/v0.7.25-tv.29) 或 [最新稳定版](https://github.com/miranda031/folia-android-tv/releases/latest)，展开 Assets，下载对应的 `Folia-Android-TV-版本号.apk`。预发布版需要手动安装。
2. 如果发布页列出了 SHA-256，可以在 Windows PowerShell 里运行 `Get-FileHash .\Folia-TV.apk -Algorithm SHA256` 核对内容。这里假设你已把下载的文件重命名为 `Folia-TV.apk`。
3. 从公开版升级时直接覆盖安装。出现签名不一致时，先确认是否装过自行打包的版本。**不要为了重试直接卸载或清除数据**，这可能删除本地设置、登录状态和播放记录。

## 用 U 盘安装

将 APK 复制到 U 盘，接入电视，用系统文件管理器从“全部文件”打开安装包。按系统提示给该文件管理器临时安装权限，确认应用名称后完成安装。安装后可关闭该权限。

## 用电脑安装

仅在设备允许调试时使用。电脑和电视连接同一可信局域网，安装 [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools)，在电视上打开开发者选项里的无线调试。使用电视显示的地址和端口，配对端口与连接端口可能不同。

```sh
# 仅在电视要求配对时执行，按提示输入配对码
adb pair 电视IP:配对端口
adb connect 电视IP:连接端口
adb -s 电视IP:连接端口 install -r Folia-TV.apk
adb disconnect 电视IP:连接端口
```

只批准自己的电脑。完成后关闭调试。若系统不允许安装第三方应用，请查阅设备厂商提供的安装方式。

## 首次使用

- 首页左右选择页签，按确认或向下进入。播放栏按下进入进度条，左右调整进度，按上回到播放按钮。
- 在设置的外观页选择电视性能模式。低配设备可先尝试轻量模式。
- Spotify 登录需要电视浏览器。若授权页打不开，检查浏览器及网络能否打开所选登录服务。授权请在服务商页面完成。
- 公开版本的包名为 `top.izuna.foliamajor`。若升级提示签名冲突，请保留原应用，先核实上次安装包的来源。
