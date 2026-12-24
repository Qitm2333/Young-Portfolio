import React from 'react';

export function SheepLineMark({ size = 1 }: { size?: number }) {
  return <g transform={`scale(${size})`} fill="none" stroke="currentColor" strokeWidth="calc(5px * var(--line-weight, 1))" strokeLinecap="round" strokeLinejoin="round">
    <path d="M-42 4 C-43-12-32-27-12-29 C1-46 28-40 33-24 C48-23 55-9 49 4 C43 17 27 22 12 18 C-1 29-28 27-39 17 C-42 13-43 9-42 4Z" />
    <path d="M-42 2 C-58-2-64-12-60-25 M-57-23 L-66-28 M-57-23 L-62-13" />
    <path d="M-8 19 L-10 42 M25 18 L30 41 M-30 20 L-35 39 M-1-29 C-7-40-1-51 8-52 C18-53 22-43 17-35" />
    <circle cx="34" cy="-7" r="2.5" fill="currentColor" stroke="none" />
    <path d="M-48 7 C-66 12-68 26-57 31" />
  </g>;
}
