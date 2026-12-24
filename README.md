# Young's Portfolio

我的个人作品集网站。<br>
My personal portfolio website.

[文档与创作经验](docs/README.md) · [网站架构](docs/development/architecture.md) · [新增作品](docs/development/project-management.md) · [协作约定](AGENTS.md)

## 学习与复用 / Learning & reuse

欢迎阅读、Fork、在本地拆解和改写。学会原理后独立创作，无需署名。若在自己的非商业原创项目中复用少量代码，请在作品的页脚、关于页或致谢页清楚署名并链接回本仓库；发布源码时也请在 README 中注明来源。

**即使署名，也请先取得书面许可再发布整站、单件作品或其换皮版本，或将代码用于商业项目。** 原创视觉素材、客户作品和第三方内容不在代码复用许可内。

You’re welcome to read, fork and experiment locally. No credit is required for an independent implementation of an idea. If you reuse small code excerpts in an original noncommercial project, credit Young and link back in the footer, About page or credits, and in the README if you share the source.

**Credit alone does not permit publishing a copy or reskin of the site or any individual study, or using the code commercially.** Ask first for written permission. The code grant excludes artwork, client work and third-party materials.

> 署名示例 / Example credit: Based on work by [Young (Qitm2333)](https://github.com/Qitm2333/Young-Portfolio).

[完整授权条款 / License](LICENSE.md) · [第三方资料 / Third-party notices](THIRD_PARTY_NOTICES.md) · [授权联系 / Permissions](mailto:1445531071@qq.com)

## 技术栈 / Tech Stack

- React + TypeScript
- Tailwind CSS
- Vite

## 开发 / Development

```bash
npm install
npm run dev
```

开发服务默认使用 `http://localhost:3000/`，以终端实际输出为准。可选的 Ask AI 接口及本地配置见[网站架构](docs/development/architecture.md)。静态构建不包含服务端接口，密钥只放服务端环境。

## 验证与构建 / Checks & build

[分项目测试说明](tests/README.md) · [素材与字体脚本](scripts/README.md)

```bash
npm test
npx tsc --noEmit
npm run build
```

构建产物在 `dist/`。用 `npm run preview` 检查 `/Young-Portfolio/` 基础路径。推送到 `main` 会触发 [GitHub Pages 部署](.github/workflows/deploy.yml)。

## 作品入口

- [Little Ice](projects/torras-little-ice/README.md)：六边形、括号互动、[Motion Edition](projects/torras-little-ice/motion-edition/README.md) 和 [Christmas Edition](projects/torras-little-ice/christmas-edition/README.md)。
- [Loose Connections](projects/loose-connections/README.md)：悬挂、自由构成和符号长串。
- [Sheep Line](projects/sheep-line/README.md)：重新开始中；上一轮试样已归档至 `projects/sheep-line/Test00/`。
- [Young 25](projects/young-25/README.md)：字体实验、视觉样张与 Vibe Design。

作品记录在 `src/data/projects/`，独立研究在 `projects/`，[文章和制作原图](content/README.md)在 `content/`，网页展示素材在 `public/`。维护案例、历史版本与展示边界见[案例与归档](docs/development/cases.md)。
