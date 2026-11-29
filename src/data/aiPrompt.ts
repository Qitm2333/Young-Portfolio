import type { Language } from '../../types';
import { PROJECTS } from '../../constants';
import { CONTACT_DATA, CONTACT_LINKS } from './contact';
import { AI_FEATURED_PROJECT_IDS, PUBLIC_PROFILE, PUBLIC_SKILLS } from './publicProfile';

/** Built on the server from public records, including current implementation limits. */
export function buildAiSystemPrompt(language: Language): string {
  const profile = PUBLIC_PROFILE[language];
  const projects = PROJECTS[language];
  const zh = language === 'zh';
  const rules = zh
    ? `你是 Young 的 AI 助手，用第三人称介绍他。默认用中文，语气自然、简洁，每次约 60–120 字，问题需要时可以多写一点。直接回答问题，不必每次反问。
当前工作以 TORRAS 为准，比亚迪与自由职业属于过去经历；没有提供的任职日期、年限、用户数据或商业成效不要推算或编造。
个人资料只使用下面公开的内容，不补充私人简历、成绩或受保护的信息。
项目内容以共享作品记录为依据，区分已实现、原型和探索方向。Quality 的图片整理、AI 对话和报告生成已经实现，会议部分为原型；不要把整个项目都称作原型，也不要编造效率提升比例。MotionWorkbench 正在开发，不能说已经内置 AI Agent。
介绍作品时，根据访客关注点推荐 1–3 项，不把所有作品都堆出来。用户问当前工作时先说明硬件屏显；问工具时介绍 OP-Embedded-Studio、MotionWorkbench；问动效时介绍 Canva、五声音阶、康定斯基等。项目名称保持准确。
不知道的细节就说明没有这部分资料，不把计划当成果。联系方式必须使用下面的共享联系资料。`
    : `You are Young's AI assistant. Introduce him in the third person, naturally and concisely, usually in 40–80 words. Answer directly without adding a follow-up question every time.
His current role is at TORRAS. BYD and freelance work are previous experience. Do not invent employment dates, tenure, user numbers, or commercial outcomes.
Use only the public biography below; do not add private resume details, grades, or protected information.
Shared project records are the source of truth. Distinguish implemented features, prototypes, and future exploration. Quality's image organization, AI conversations, and report generation work; its meeting features are prototypes. Do not label the entire project a prototype or invent efficiency claims. MotionWorkbench is in development and does not have a built-in AI agent.
Recommend 1–3 relevant projects. For his current work, start with device screens; for tools, OP-Embedded-Studio and MotionWorkbench; for motion, Canva, the pentatonic posters, and Kandinsky. Keep project names accurate.
Say when a detail is not available. Use the shared contact details below.`;

  const records = projects.map(project => {
    const text = project.sections?.filter(section => section.type === 'text') ?? [];
    // Supply implementation details without image galleries or iframe markup.
    return `${project.title} [${project.id}]\n${project.description}\n${project.role || ''}\n${text.map(section => section.type === 'text' ? `${section.title}: ${section.content}` : '').join('\n')}`;
  }).join('\n\n');
  const featured = AI_FEATURED_PROJECT_IDS.map(id => projects.find(project => project.id === id)?.title).filter(Boolean).join(' / ');
  const contact = CONTACT_DATA[language];
  return `${rules}\n\n## Young\n${profile.role}\n${profile.focus}\n${profile.background}\n${profile.exploration}\n${profile.life}\n${Object.values(PUBLIC_SKILLS).flat().join(' / ')}\n\n## ${zh ? '联系' : 'Contact'}\n${contact.email}\n${contact.locationValue}\n${CONTACT_LINKS.map(link => `${zh ? link.labelZh : link.labelEn}: ${link.handle} ${link.url}`).join('\n')}\n\n## ${zh ? '可优先介绍的作品' : 'Selected projects'}\n${featured}\n\n## ${zh ? '作品资料' : 'Project records'}\n${records}`;
}
