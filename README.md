# Young's Portfolio

我的个人作品集网站。  
My personal portfolio website.

## 技术栈 / Tech Stack

- React + TypeScript
- Tailwind CSS
- Vite

## 开发 / Development

```bash
npm install
npm run dev
```

## 构建 / Build

```bash
npm run build
```

## 双风格视觉实验

点击左上角 Young，在原风格和手写新风格之间切换。首次访问显示原风格，选择保存在本地；切换保留当前路由、作品或文章、分类及语言。Option / Alt + 点击 Young 切换原有编辑模式。

两套界面共用 `PROJECTS`、文章 Markdown 加载器、`HOME_DATA`、`EDUCATION_DATA`、`CONTACT_DATA`、导航配置和教育数据验证逻辑。新界面的展示组件位于 `components/handwritten/`，样式位于 `src/styles/handwritten.css`。

当前字体为本地设计实验素材，位于 Git 排除的 `.local-font-lab/`：英文标题用 JaaamForHeytea，中文标题用寒蝉手拙体，正文沿用喜茶字体。CSS 构建需要本机已有的字体文件；新界面页脚记录字体来源。字体尚未作为项目素材分发。
