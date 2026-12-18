# 新媒体中心 · 花卉风格前端

新媒体中心选题与协作平台的独立前端，使用 Vue 3、TypeScript 和 Vite。包含随时段切换的花卉首页、IDEA 工作台、灵感广场、投稿与审核、项目协作和成员管理界面。

## 本地启动

推荐使用 Node.js 22 或更新的 LTS 版本，以及随附的 npm。

```sh
npm ci
npm run dev
```

启动后自动打开花卉首页，默认地址为 `http://127.0.0.1:5173/preview.html`。端口被占用时，以终端输出为准。

首页的花卉展示和主题切换可以直接浏览。登录、征集、投稿、广场数据及管理操作需要配套平台后端。开发服务器默认将 `/api` 请求转发至 `http://127.0.0.1:8000`。

如需更换后端地址，复制 `.env.example` 为 `.env.local`，修改 `API_PROXY_TARGET`，再重启开发服务器。接口使用同源 Cookie 和 CSRF Token。

## 页面入口

| 地址 | 内容 |
| --- | --- |
| `/preview.html` | 花卉首页，包含时段主题、登录和工作台入口 |
| `/idea.html` | IDEA 工作台与征集页面 |
| `/idea.html?view=square` | 灵感广场 |
| `/idea.html?view=profile` | 个人中心 |
| `/index.html` | 原有业务与管理页面 |

首页支持 `?theme=blue`、`yellow`、`green`、`pink`、`purple`，默认按上海时间选择花卉主题。业务页面会根据登录状态及账号权限展示内容。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器并打开花卉首页 |
| `npm run dev:preview` | 使用原有 IPv6 联调配置启动，前端端口为 5174，默认后端为 `http://[::1]:18090` |
| `npm run typecheck` | 检查 TypeScript、Vue 和 Vite 配置 |
| `npm test` | 执行现有前端自动化测试 |
| `npm run build` | 完成类型检查并生成 `dist/` |
| `npm run preview` | 本地预览构建结果，默认端口为 4173 |

`API_PROXY_TARGET` 同时适用于两种开发配置。`npm run preview` 用于检查构建后的页面，业务联调使用开发服务器或下方的 Nginx 部署方式。

## 目录

```text
src/                       Vue 页面、组件、样式和业务逻辑
  HomePreview.vue          花卉首页
  IdeaWorkbench.vue        IDEA 工作台与导航
  InspirationSquare.vue    灵感广场
  App.vue                  业务与管理界面
  platform.ts              共享会话、类型与业务接口
  http.ts                  JSON 请求与 CSRF 处理
  floral-themes.ts          花卉主题与时段规则
public/
  preview/                 花卉插画、邮票装饰、主题和字体
  editorial/               编辑素材
tests/                     自动化测试与合成数据组件夹具
index.html                 业务页面入口
preview.html               花卉首页入口
idea.html                  工作台入口
vite.config.ts             多页面构建与开发代理
vite.preview.config.ts     原有本地 IPv6 联调配置
Dockerfile                 前端多阶段镜像构建
nginx.conf                 静态资源与 API 反向代理
```

开发服务器还提供 `/tests/contact-card.html` 和 `/tests/project-board.html`，可用合成数据检查联系人卡片和项目合集交互。这两个夹具通过开发服务器访问。

## 构建与部署

```sh
npm ci
npm test
npm run build
```

将 `dist/` 的内容部署在站点根路径。现有图片、字体和 API 请求使用根路径地址。入口包含 `preview.html`、`idea.html` 和 `index.html`，默认首页应指向 `preview.html`。

仓库保留原有 Dockerfile 和 Nginx 配置。镜像可通过 `docker build -t flower-style-html .` 构建。运行时，将前端容器与配套后端连接到同一 Docker 网络，并让后端服务以 `api` 为网络名称监听 8000 端口。Nginx 在 `/` 返回花卉首页，并将 `/api/` 转发至 `http://api:8000`。HTTPS 和域名配置由部署环境提供。

完整运行所需的后端、数据库和成员初始化方式见平台主项目。该仓库提供前端源代码、静态素材、依赖锁文件、测试和前端构建配置。
