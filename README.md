# 网址导航（Sun Panel 风格 · 纯静态版）

一个仿 [Sun Panel](https://github.com/hslr-s/sun-panel) 布局与交互的个人网址导航页，**纯静态实现，零服务器、零数据库**，托管在 Cloudflare Pages 上免费运行。

- 壁纸全屏 + 深色毛玻璃卡片，LOGO | 时钟 一行头，搜索框打字实时筛选图标、回车才联网搜索
- 右键卡片弹菜单（新窗口打开 / 打开内网地址 / 小窗打开 / 编辑 / 删除），中键新标签打开
- 内外网三态：外网 / 内网 / **自动**（点图标时先探测内网地址，通了自动走内网）
- 分组标题悬停出「+」添加、拖拽排序；每组可单独选「详情卡片 / 极简图标」样式
- 个性化设置：LOGO 文字、壁纸（静态图 / 渐变 / **动态壁纸**：星空、极光、流光、雨夜、视频壁纸）、模糊、遮罩、时钟秒数
- 自带密码登录页，所有改动在页面上完成，一键保存回 GitHub 仓库

## 部署（约 5 分钟）

### 1. 拿到代码

点本仓库右上角 **Use this template → Create a new repository**（或直接 Fork），生成你自己的仓库。

### 2. 在 Cloudflare Pages 建项目

1. 打开 [Cloudflare 控制台](https://dash.cloudflare.com) → Workers & Pages → 创建 → Pages → 连接到 Git，选择你刚生成的仓库
2. 构建设置**什么都不用填**（无构建命令，输出目录留空或填 `/`），点部署
3. ⚠️ 如果推送后不自动部署：到 GitHub → Settings → Applications → Cloudflare Workers and Pages，把这个仓库加进 **selected repositories**，再推一次

### 3. 设置登录密码

在 Pages 项目 → 设置 → 环境变量 里添加两个变量，然后**重新部署一次**才生效：

| 变量名 | 说明 |
|---|---|
| `NAV_USER` | 登录用户名（自己定） |
| `NAV_PASS` | 登录密码（自己定，同时也是登录 cookie 的签名密钥，改密码后旧登录失效） |

### 4. 填仓库地址（让「保存到网站」能用）

改仓库根目录的 `config.js`，把 `window.NAV_REPO = '';` 改成你的仓库，格式 `用户名/仓库名`，提交后等部署完成。

### 5. 换成你自己的链接

两种办法任选：

- **改文件**：直接编辑仓库里的 `links.json`（格式见下），推送即生效
- **页面上改**（推荐）：登录进你的导航页，第一次点「保存到网站」时需要粘贴一个 GitHub 令牌（只存在你自己的浏览器里）：
  1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token
  2. Repository access 只选你这个导航仓库；Permissions → Repository permissions → **Contents 选 Read and write**
  3. 生成后把令牌粘进页面下方的输入框，保存一次即可，之后所有改动点「保存到网站」直接生效

之后：分组标题旁悬停点「+」加链接、右键卡片编辑/删除、右下角九宫格打开「个性化设置」换壁纸改样式，都和演示一致。

### 6.（可选）绑定自己的域名

Pages 项目 → 自定义域，按提示给域名加一条 CNAME 即可。

## links.json 数据格式

```jsonc
{
  "wallpaper": "",            // 壁纸：图片链接 | "css:渐变" | "anim:stars/aurora/flow/rain" | "video:视频链接"
  "panel": {                  // 个性化设置（也可以在页面里改）
    "logoText": "网址导航", "blur": 0, "mask": 18,
    "view": "info",           // 默认样式 info=详情卡片 icon=极简图标
    "showSecond": true, "showSearch": true, "netAuto": false
  },
  "categories": [
    {
      "name": "分组名",
      "style": "icon",        // 可选，本组样式，覆盖默认
      "links": [
        {
          "name": "标题", "url": "默认(外网)地址",
          "lan": "内网地址（可选）",
          "desc": "描述（可选）",
          "open": "window",   // 可选：window=小窗打开 self=当前窗口，默认新窗口
          "size": "1x2",      // 可选：1x1(默认) / 1x2 / 2x2
          "iconType": "iconify", "icon": "mdi:home",  // 可选：图标来源 image=图片地址 iconify=Iconify 名称；不填自动抓网站图标
          "color": "#e8762d", "mark": "字"            // 抓不到图标时的文字底色与备用字
        }
      ]
    }
  ]
}
```

## 升级（作者更新了新功能，你想跟上）

放心：**你的数据（links.json）和代码是完全分开的，升级只换代码文件，永远不会动你的链接和设置。**

- **用模板生成的仓库**：到模板仓库下载新版的 `index.html`（如果更新日志说 functions 有改动，连 `functions` 里的文件一起），在你自己的仓库里上传覆盖同名文件，Cloudflare Pages 会自动重新部署，完事。**不要覆盖** `links.json` 和 `config.js`，那两个是你的数据和配置。
- **用 Fork 的仓库**：打开你 fork 的仓库主页，点 **Sync fork → Update branch** 一键同步，然后同样确认别让示例 `links.json` 盖掉你的（有冲突时保留你自己的）。
- 想第一时间知道有更新：在模板仓库点 **Watch**，作者发新 Release 时你会收到通知。

## 更新日志

### v1.0.8（2026-12-08）
- 图标背景全部改为透明：两种卡片样式（详情卡片 / 极简图标）的图标底色、文字图标底色、编辑弹窗预览底色都不再填充颜色，图标直接落在玻璃卡片上。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.7（2026-12-08）
- 图标自愈保存：老链接只要图标成功显示出来，页面就把实际生效的图标地址自动存回数据（保存条会提示，点「保存到网站」即固化）；图标接口取不到、靠浏览器直连兜底显示的图标，也会把可直达的地址存下来，刷新不再丢。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.6（2026-12-08）
- 修复：已保存的图标如果加载失败（例如图标接口解析不到的站点），现在会自动改用浏览器直连该站的 favicon.ico / apple-touch-icon.png，和未保存时的兜底行为一致，图标不再丢。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.5（2026-12-08）
- 修复：添加/编辑项目时，预览里自动获取到的图标没有存进数据的问题。现在保存项目时会自动把获取到的图标一并保存；以后改网址时图标也会自动跟着更新。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.4（2026-12-08）
- 右下角悬浮条往里挪：右边距 12px → 28px、下边距 12px → 24px，不再贴着屏幕边缘。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.3（2026-12-08）
- 修复 v1.0.2 换图标后分组「添加 / 排序」按钮点击无反应的问题（点击事件改走按钮本身，图标不再拦截）。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.2（2026-12-08）
- 分组按钮改用 Sun Panel 原版图标：添加 = typcn:plus、排序 = ri:drag-drop-line，白色无边框（和 Sun Panel 一致）。
- 升级方法：只换 `index.html` 一个文件。

### v1.0.1（2026-12-08）
- 分组标题旁的按钮换成圆角方形样式：加号方框图标 + 虚线框拖拽图标（原为圆形按钮）。
- 升级方法：只换 `index.html` 一个文件。

### v1.0（2026-12-08）
- 首个模板版本：Sun Panel 风格布局与交互（右键菜单、拖拽排序、内外网自动识别、个性化设置、静态/动态/视频壁纸、密码登录、页面在线编辑保存）。
- 升级方法：全新部署，无需升级。

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 整个页面（样式+交互都在里面） |
| `links.json` | 链接数据 + 个性化配置 |
| `config.js` | 只填一行：你的仓库名 |
| `functions/login.js` | 登录页与登录接口 |
| `functions/_middleware.js` | 未登录拦截，跳登录页 |
| `functions/icon.js` | 图标抓取（解析目标站声明的图标，带一周缓存） |
| `wallpaper.jpg` | 默认壁纸 |

## 说明与致谢

- 布局与交互灵感来自 [Sun Panel](https://github.com/hslr-s/sun-panel)（MIT），默认壁纸为该项目自带图片；本项目是独立的纯静态实现，与 Sun Panel 官方无关，不含其后端功能（系统监控、多账号等）。
- 登录密码只存在 Cloudflare 环境变量里，仓库里没有任何密码；页面编辑用的 GitHub 令牌只存在你自己的浏览器本地。
