import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  "id": "dev2",
  "common": {
    "tagIds": [
      "dev",
      "web",
      "tool"
    ],
    "image": "",
    "websiteUrl": "",
    "githubUrl": "https://github.com/Qitm2333/English-Speaking-Practice-Tool"
  },
  "zh": {
    "title": "English-Speaking-Practice-Tool",
    "subtitle": "",
    "description": "一个轻量简易的口语web应用",
    "role": "",
    "awards": [],
    "sections": [
      {
        "type": "text",
        "title": "介绍",
        "content": "English Speaking Practice Tool\n一个优雅的英语口语练习复盘工具，帮助你高效整理和复习口语练习内容。\n\n✨ 功能特点\n📝 智能标记系统\n背景颜色标记：5种颜色分类标记（错误/待改进/正确/重点/生词）\n文字颜色标记：5种颜色突出显示重要内容\n即点即用：选中文字后点击颜色立即应用，无需额外操作\n💬 内联批注功能\n行内批注气泡：批注显示在文字下方，不占用额外行空间\n回车应用：输入批注后按回车键即可添加，操作流畅\n点击编辑：点击批注气泡可快速编辑内容\n智能层级：批注重叠时点击自动置顶\n🔊 发音助手\n内置发音：选中单词或句子，点击发音按钮即可听到标准美式发音\n零配置：使用浏览器内置语音合成，无需API或网络\n即时反馈：点击即读，学习更高效\n📚 笔记管理\n多笔记支持：创建多个练习笔记，分类管理\n文件夹组织：支持创建嵌套文件夹，拖放笔记进行分类\n自动保存：编辑内容实时自动保存到本地\n复盘记录：标记复盘次数和时间，追踪学习进度\n自动恢复：下次打开自动恢复到上次退出的笔记\n✏️ 改进版本对照\n双编辑器：上方编辑原始文稿+标记，下方输入改进版本\n对比学习：方便查看原文和改进版，加深记忆\n独立编辑：两个编辑器独立工作，互不干扰\n🎨 优雅的用户体验\n左下角提示：所有提示信息以toast形式显示，不打断操作\n悬浮工具栏：选中文字即显示工具栏，功能一步到位\n保持选中：颜色应用后保持选中状态，可连续调整\n极简设计：淡雅配色，专注内容，减少视觉干扰\n🚀 快速开始\n打开工具\n\n双击 index.html 即可在浏览器中打开\n无需安装，纯前端应用\n基本使用\n\n在编辑器中输入或粘贴你的口语练习文稿\n选中需要标记的文字，点击背景颜色或文字颜色\n输入批注后按回车键添加\n点击🔊发音按钮听单词读音\n数据存储\n\n所有数据保存在浏览器本地存储（localStorage）\n数据不会上传到任何服务器\n支持导出/导入：可将数据导出为JSON文件备份\n定期导出数据到 data 文件夹，防止数据丢失\n💡 使用技巧\n颜色标记建议\n🔴 红色：错误的表达\n🟠 橙色：需要改进的地方\n🟢 绿色：正确的表达\n🟣 紫色：重点表达或高级词汇\n🔵 蓝色：生词或短语\n批注技巧\n记录正确的表达方式\n标注语法要点\n记录同义词替换\n注明发音难点\n文件夹管理技巧\n点击 + 创建文件夹 按钮创建根文件夹\n悬停在文件夹上点击 + 可创建子文件夹\n直接拖动笔记到文件夹上进行分类\n点击文件夹名称或 ▸ 图标展开/折叠\n数据备份建议\n定期点击 💾 导出 按钮备份数据\n将导出的JSON文件保存到 data 文件夹\n需要恢复时点击 📂 导入 按钮\n建议每周或完成重要笔记后导出一次\n工作流程建议\n粘贴原始练习文稿到上方编辑器\n用不同颜色标记错误、重点等\n添加批注说明问题和改进方向\n在下方编辑器输入改进后的版本\n对比学习，加深印象\n定期复盘，巩固知识\n使用文件夹整理笔记，定期导出备份"
      }
    ]
  },
  "en": {
    "title": "English-Speaking-Practice-Tool",
    "subtitle": "",
    "description": "A lightweight and simple speaking practice web app",
    "role": "",
    "awards": [],
    "sections": [
      {
        "type": "text",
        "title": "Introduction",
        "content": "English Speaking Practice Tool\nAn elegant English speaking practice review tool to help you efficiently organize and review your speaking practice content.\n\n✨ Features\n📝 Smart Marking System\nBackground color marking: 5 colors for categorization (Error/Needs Improvement/Correct/Key Point/New Word)\nText color marking: 5 colors to highlight important content\nClick to apply: Select text and click color to apply instantly\n\n💬 Inline Annotation\nInline annotation bubbles: Annotations appear below text without taking extra lines\nEnter to apply: Press Enter after typing to add annotation\nClick to edit: Click annotation bubble to quickly edit\nSmart layering: Overlapping annotations auto-bring to front on click\n\n🔊 Pronunciation Assistant\nBuilt-in pronunciation: Select word or sentence, click speak button for standard American pronunciation\nZero config: Uses browser's built-in speech synthesis, no API needed\nInstant feedback: Click to hear, learn more efficiently\n\n📚 Note Management\nMulti-note support: Create multiple practice notes, manage by category\nFolder organization: Support nested folders, drag-drop notes to organize\nAuto-save: Content auto-saves to local storage in real-time\nReview tracking: Mark review count and time, track learning progress\nAuto-restore: Automatically restore to last note on next open\n\n✏️ Improved Version Comparison\nDual editors: Top editor for original + marking, bottom for improved version\nComparative learning: Easy to view original and improved versions\nIndependent editing: Two editors work independently\n\n🎨 Elegant UX\nBottom-left toasts: All notifications shown as toasts, non-intrusive\nFloating toolbar: Toolbar appears on text selection\nKeep selection: Selection maintained after applying color\nMinimalist design: Soft colors, focus on content"
      }
    ]
  }
};

export default project;
