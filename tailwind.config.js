/** @type {import('tailwindcss').Config} */
// ============================================================
// Design Tokens — Young Portfolio (Swiss / International Style)
// 所有颜色、字号、动效都从这里取值，组件里不要再写死 hex / px。
// ============================================================
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}"
  ],
  // 深色模式已移除；保留 'class' 只是为了防止 Tailwind 默认跟随系统深色。
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Alibaba PuHuiTi', 'Microsoft YaHei', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        // 基础色
        primary: '#0a0a0a',   // 墨黑：文字、粗线、黑色块
        secondary: '#4a4a4a', // 次级文字
        cream: '#f8f7f4',     // 米白：页面底色
        bg: '#f8f7f4',
        line: '#0a0a0a',
        // 强调色
        accent: {
          DEFAULT: '#E63946', // 瑞士红：唯一的强调色
          dark: '#C20C0C',    // 按下 / 深一级
        },
        signal: '#07C160',    // 在线状态绿点（AI 助手）
      },
      fontSize: {
        // 小字层级（替代 text-[8px] / text-[9px] / text-[10px]）
        // 只设字号，不改行高，保证替换前后外观一致
        'nano': '8px',
        'tiny': '9px',
        'micro': '10px',
        // 大标题层级（替代 text-[9vw] / text-[12vw] / text-[18vw]）
        'display-sm': ['clamp(3rem, 9vw, 9rem)', { lineHeight: '0.85', letterSpacing: '-0.05em' }],
        'display': ['clamp(4rem, 12vw, 12rem)', { lineHeight: '0.85', letterSpacing: '-0.05em' }],
        'display-lg': ['clamp(4.5rem, 18vw, 16rem)', { lineHeight: '0.85', letterSpacing: '-0.05em' }],
      },
      borderWidth: {
        'rule': '2px', // 结构粗线
      },
      transitionTimingFunction: {
        'swiss': 'cubic-bezier(0.16, 1, 0.3, 1)', // 统一的出场曲线
      },
      transitionDuration: {
        'fast': '150ms',
        'base': '300ms',
        'slow': '600ms',
      },
      boxShadow: {
        'pill': '0 4px 20px rgba(0,0,0,0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'liquid': 'liquid 3s ease infinite',
        'hourglass-flip': 'hourglassFlip 4s cubic-bezier(0.6, 0.05, 0.1, 1) infinite',
        'message-pop': 'messagePop 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'message-pop-out': 'messagePopOut 0.3s ease-in forwards',
        'fade-out': 'fadeOut 0.3s ease-in forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        liquid: {
          '0%': { 'background-size': '200% 200%', 'background-position': '0% 50%' },
          '50%': { 'background-size': '200% 200%', 'background-position': '100% 50%' },
          '100%': { 'background-size': '200% 200%', 'background-position': '0% 50%' },
        },
        hourglassFlip: {
          '0%, 80%': { transform: 'rotate(0deg)' },
          '90%, 100%': { transform: 'rotate(180deg)' }
        },
        messagePop: {
          '0%': { opacity: '0', transform: 'translateY(-10px) rotateX(-16deg) scale(0.92)', filter: 'blur(32px) brightness(0.1)' },
          '100%': { opacity: '1', transform: 'translateY(0) rotateX(0deg) scale(1)', filter: 'blur(0px) brightness(1)' }
        },
        messagePopOut: {
          '0%': { opacity: '1', transform: 'translateY(0) rotateX(0deg) scale(1)', filter: 'blur(0px) brightness(1)' },
          '100%': { opacity: '0', transform: 'translateY(-10px) rotateX(-16deg) scale(0.92)', filter: 'blur(32px) brightness(0.1)' }
        }
      }
    }
  },
  plugins: [],
}
